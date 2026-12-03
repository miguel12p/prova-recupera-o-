-- Banco de dados: Loja de Instrumentos Musicais (SQLite)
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
