// Acesso ao banco de dados SQLite.
//
// Usamos o SQLite "de verdade" (arquivo .db) através da biblioteca sql.js (SQLite compilado
// para WebAssembly). Vantagem: não precisa compilar nada nativo, então `npm install` funciona
// em qualquer computador (Windows, Linux, Mac). Toda vez que os dados mudam, o arquivo .db
// é gravado em disco, então nada se perde ao fechar ou atualizar a página.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import initSqlJs, { type Database, type SqlValue } from 'sql.js'

const pastaAtual = path.dirname(fileURLToPath(import.meta.url))

// O arquivo do banco fica na pasta banco_dados/ (irmã da pasta projeto/ dentro do ZIP).
export const ARQUIVO_BANCO =
  process.env.DB_PATH ?? path.resolve(pastaAtual, '..', '..', 'banco_dados', 'loja_instrumentos.db')

export const SCHEMA_SQL = `-- Banco de dados: Loja de Instrumentos Musicais (SQLite)
-- Tabelas ligadas por chave estrangeira (vendas_musica.instrumento_id -> instrumentos.id)

PRAGMA foreign_keys = ON;

-- TABELA 01: cadastro principal
CREATE TABLE IF NOT EXISTS instrumentos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  nome       TEXT    NOT NULL,
  categoria  TEXT    NOT NULL CHECK (categoria IN ('Cordas', 'Teclas', 'Percussão')),
  preco      REAL    NOT NULL CHECK (preco > 0),
  estoque    INTEGER NOT NULL DEFAULT 0 CHECK (estoque >= 0)
);

-- TABELA 02: registros / movimentação (vendas)
CREATE TABLE IF NOT EXISTS vendas_musica (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  instrumento_id  INTEGER NOT NULL,
  nome_cliente    TEXT    NOT NULL,
  quantidade      INTEGER NOT NULL CHECK (quantidade > 0),
  valor_total     REAL    NOT NULL CHECK (valor_total >= 0),
  data_venda      TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (instrumento_id) REFERENCES instrumentos (id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_vendas_instrumento ON vendas_musica (instrumento_id);
`

let banco: Database | null = null
let emTransacao = false

function conexao(): Database {
  if (!banco) throw new Error('Banco de dados ainda não foi aberto.')
  return banco
}

/** Abre (ou cria) o arquivo do banco e garante que as tabelas existam. */
export async function abrirBanco(): Promise<void> {
  const SQL = await initSqlJs()
  fs.mkdirSync(path.dirname(ARQUIVO_BANCO), { recursive: true })
  const existe = fs.existsSync(ARQUIVO_BANCO)
  banco = existe ? new SQL.Database(fs.readFileSync(ARQUIVO_BANCO)) : new SQL.Database()
  banco.run('PRAGMA foreign_keys = ON')
  banco.exec(SCHEMA_SQL)
  persistir()
}

/** Grava o banco inteiro no arquivo .db (escreve num temporário e troca, para não corromper). */
function persistir(): void {
  const db = conexao()
  const dados = db.export()
  // export() reabre o banco e volta os PRAGMAs ao padrão, então religamos as chaves estrangeiras.
  db.run('PRAGMA foreign_keys = ON')
  const temporario = `${ARQUIVO_BANCO}.tmp`
  fs.writeFileSync(temporario, Buffer.from(dados))
  try {
    fs.renameSync(temporario, ARQUIVO_BANCO)
  } catch {
    fs.writeFileSync(ARQUIVO_BANCO, Buffer.from(dados))
    fs.rmSync(temporario, { force: true })
  }
}

export type Parametros = SqlValue[]

/** SELECT que devolve várias linhas. */
export function consultar<T>(sql: string, parametros: Parametros = []): T[] {
  const stmt = conexao().prepare(sql)
  try {
    stmt.bind(parametros)
    const linhas: T[] = []
    while (stmt.step()) linhas.push(stmt.getAsObject() as T)
    return linhas
  } finally {
    stmt.free()
  }
}

/** SELECT que devolve só a primeira linha (ou undefined). */
export function obter<T>(sql: string, parametros: Parametros = []): T | undefined {
  return consultar<T>(sql, parametros)[0]
}

/** INSERT / UPDATE / DELETE. Grava no arquivo automaticamente (fora de transação). */
export function executar(sql: string, parametros: Parametros = []): { alteradas: number; ultimoId: number } {
  const db = conexao()
  db.run(sql, parametros)
  const alteradas = db.getRowsModified()
  const ultimoId = Number(obter<{ id: number }>('SELECT last_insert_rowid() AS id')?.id ?? 0)
  if (!emTransacao) persistir()
  return { alteradas, ultimoId }
}

/** Executa várias operações como uma só: ou tudo é gravado, ou nada (ROLLBACK em caso de erro). */
export function transacao<T>(funcao: () => T): T {
  const db = conexao()
  db.run('BEGIN')
  emTransacao = true
  try {
    const resultado = funcao()
    db.run('COMMIT')
    emTransacao = false
    persistir()
    return resultado
  } catch (erro) {
    emTransacao = false
    db.run('ROLLBACK')
    throw erro
  }
}
