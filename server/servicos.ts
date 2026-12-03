// Regras de negócio e comandos SQL do sistema.
import { consultar, executar, obter, transacao, type Parametros } from './db.ts'
import {
  ErroApi,
  arredondar,
  type Categoria,
  type DadosInstrumento,
  type DadosVenda,
} from './validacao.ts'

export interface Instrumento {
  id: number
  nome: string
  categoria: Categoria
  preco: number
  estoque: number
}

export interface Venda {
  id: number
  instrumento_id: number
  instrumento_nome: string
  categoria: Categoria
  preco_atual: number
  nome_cliente: string
  quantidade: number
  valor_total: number
  data_venda: string
}

const SELECT_VENDA = `
  SELECT v.id, v.instrumento_id, i.nome AS instrumento_nome, i.categoria,
         i.preco AS preco_atual, v.nome_cliente, v.quantidade, v.valor_total, v.data_venda
    FROM vendas_musica v
    JOIN instrumentos i ON i.id = v.instrumento_id`

// ---------------------------------------------------------------- INSTRUMENTOS (CRUD)

export function listarInstrumentos(categoria: Categoria | null): Instrumento[] {
  if (categoria) return consultar<Instrumento>('SELECT * FROM instrumentos WHERE categoria = ? ORDER BY nome', [categoria])
  return consultar<Instrumento>('SELECT * FROM instrumentos ORDER BY nome')
}

export function buscarInstrumento(id: number): Instrumento {
  const instrumento = obter<Instrumento>('SELECT * FROM instrumentos WHERE id = ?', [id])
  if (!instrumento) throw new ErroApi('Instrumento não encontrado.', 404)
  return instrumento
}

export function criarInstrumento(dados: DadosInstrumento): Instrumento {
  const { ultimoId } = executar('INSERT INTO instrumentos (nome, categoria, preco, estoque) VALUES (?, ?, ?, ?)', [
    dados.nome,
    dados.categoria,
    dados.preco,
    dados.estoque,
  ])
  return buscarInstrumento(ultimoId)
}

export function atualizarInstrumento(id: number, dados: DadosInstrumento): Instrumento {
  buscarInstrumento(id)
  executar('UPDATE instrumentos SET nome = ?, categoria = ?, preco = ?, estoque = ? WHERE id = ?', [
    dados.nome,
    dados.categoria,
    dados.preco,
    dados.estoque,
    id,
  ])
  return buscarInstrumento(id)
}

export function excluirInstrumento(id: number): void {
  const instrumento = buscarInstrumento(id)
  const vendas = obter<{ total: number }>('SELECT COUNT(*) AS total FROM vendas_musica WHERE instrumento_id = ?', [id])
  const total = Number(vendas?.total ?? 0)
  if (total > 0) {
    throw new ErroApi(
      `Não é possível excluir "${instrumento.nome}": existe(m) ${total} venda(s) registrada(s) para ele. Exclua as vendas primeiro.`,
      409,
    )
  }
  executar('DELETE FROM instrumentos WHERE id = ?', [id])
}

// ---------------------------------------------------------------- VENDAS (CRUD + regras)

export function listarVendas(categoria: Categoria | null): Venda[] {
  if (categoria) return consultar<Venda>(`${SELECT_VENDA} WHERE i.categoria = ? ORDER BY v.id DESC`, [categoria])
  return consultar<Venda>(`${SELECT_VENDA} ORDER BY v.id DESC`)
}

export function buscarVenda(id: number): Venda {
  const venda = obter<Venda>(`${SELECT_VENDA} WHERE v.id = ?`, [id])
  if (!venda) throw new ErroApi('Venda não encontrada.', 404)
  return venda
}

/**
 * REGRA 1: bloqueia venda com quantidade maior que o estoque disponível.
 * REGRA 2: calcula valor_total (preço x quantidade) e diminui o estoque no banco.
 * Tudo dentro de uma transação: se algo falhar, nada é gravado.
 */
export function registrarVenda(dados: DadosVenda): Venda {
  return transacao(() => {
    const instrumento = obter<Instrumento>('SELECT * FROM instrumentos WHERE id = ?', [dados.instrumento_id])
    if (!instrumento) throw new ErroApi('Instrumento não encontrado.', 400, { instrumento_id: 'Instrumento não encontrado.' })

    if (dados.quantidade > instrumento.estoque) {
      throw new ErroApi('Venda bloqueada: quantidade maior que o estoque disponível.', 400, {
        quantidade: `Quantidade maior que o estoque disponível (${instrumento.estoque} unidade(s) de "${instrumento.nome}").`,
      })
    }

    const valorTotal = arredondar(instrumento.preco * dados.quantidade)
    executar('UPDATE instrumentos SET estoque = estoque - ? WHERE id = ?', [dados.quantidade, instrumento.id])
    const { ultimoId } = executar(
      'INSERT INTO vendas_musica (instrumento_id, nome_cliente, quantidade, valor_total) VALUES (?, ?, ?, ?)',
      [instrumento.id, dados.nome_cliente, dados.quantidade, valorTotal],
    )
    return buscarVenda(ultimoId)
  })
}

/**
 * Edição de venda: primeiro devolve ao estoque o que a venda antiga tinha tirado,
 * depois aplica as mesmas regras de uma venda nova (estoque suficiente, valor_total recalculado).
 */
export function atualizarVenda(id: number, dados: DadosVenda): Venda {
  return transacao(() => {
    const antiga = obter<{ instrumento_id: number; quantidade: number; data_venda: string }>(
      'SELECT instrumento_id, quantidade, data_venda FROM vendas_musica WHERE id = ?',
      [id],
    )
    if (!antiga) throw new ErroApi('Venda não encontrada.', 404)

    executar('UPDATE instrumentos SET estoque = estoque + ? WHERE id = ?', [antiga.quantidade, antiga.instrumento_id])

    const instrumento = obter<Instrumento>('SELECT * FROM instrumentos WHERE id = ?', [dados.instrumento_id])
    if (!instrumento) throw new ErroApi('Instrumento não encontrado.', 400, { instrumento_id: 'Instrumento não encontrado.' })

    if (dados.quantidade > instrumento.estoque) {
      throw new ErroApi('Venda bloqueada: quantidade maior que o estoque disponível.', 400, {
        quantidade: `Quantidade maior que o estoque disponível (${instrumento.estoque} unidade(s) de "${instrumento.nome}").`,
      })
    }

    const valorTotal = arredondar(instrumento.preco * dados.quantidade)
    executar('UPDATE instrumentos SET estoque = estoque - ? WHERE id = ?', [dados.quantidade, instrumento.id])
    executar('UPDATE vendas_musica SET instrumento_id = ?, nome_cliente = ?, quantidade = ?, valor_total = ? WHERE id = ?', [
      instrumento.id,
      dados.nome_cliente,
      dados.quantidade,
      valorTotal,
      id,
    ])
    return buscarVenda(id)
  })
}

/** Excluir uma venda devolve as unidades ao estoque. */
export function excluirVenda(id: number): void {
  transacao(() => {
    const venda = obter<{ instrumento_id: number; quantidade: number }>(
      'SELECT instrumento_id, quantidade FROM vendas_musica WHERE id = ?',
      [id],
    )
    if (!venda) throw new ErroApi('Venda não encontrada.', 404)
    executar('UPDATE instrumentos SET estoque = estoque + ? WHERE id = ?', [venda.quantidade, venda.instrumento_id])
    executar('DELETE FROM vendas_musica WHERE id = ?', [id])
  })
}

// ---------------------------------------------------------------- RESUMO

export interface Resumo {
  faturamento_total: number
  quantidade_vendas: number
  categoria: Categoria | null
  faturamento_categoria: number | null
  quantidade_vendas_categoria: number | null
  total_instrumentos: number
  unidades_em_estoque: number
}

export function gerarResumo(categoria: Categoria | null): Resumo {
  const geral = obter<{ total: number; qtd: number }>(
    'SELECT COALESCE(SUM(valor_total), 0) AS total, COUNT(*) AS qtd FROM vendas_musica',
  )

  let faturamentoCategoria: number | null = null
  let vendasCategoria: number | null = null
  if (categoria) {
    const porCategoria = obter<{ total: number; qtd: number }>(
      `SELECT COALESCE(SUM(v.valor_total), 0) AS total, COUNT(*) AS qtd
         FROM vendas_musica v JOIN instrumentos i ON i.id = v.instrumento_id
        WHERE i.categoria = ?`,
      [categoria],
    )
    faturamentoCategoria = arredondar(Number(porCategoria?.total ?? 0))
    vendasCategoria = Number(porCategoria?.qtd ?? 0)
  }

  const estoque = categoria
    ? obter<{ itens: number; unidades: number }>(
        'SELECT COUNT(*) AS itens, COALESCE(SUM(estoque), 0) AS unidades FROM instrumentos WHERE categoria = ?',
        [categoria],
      )
    : obter<{ itens: number; unidades: number }>(
        'SELECT COUNT(*) AS itens, COALESCE(SUM(estoque), 0) AS unidades FROM instrumentos',
      )

  return {
    faturamento_total: arredondar(Number(geral?.total ?? 0)),
    quantidade_vendas: Number(geral?.qtd ?? 0),
    categoria,
    faturamento_categoria: faturamentoCategoria,
    quantidade_vendas_categoria: vendasCategoria,
    total_instrumentos: Number(estoque?.itens ?? 0),
    unidades_em_estoque: Number(estoque?.unidades ?? 0),
  }
}

// ---------------------------------------------------------------- FINANCEIRO (gráficos do mês e do ano)

export interface TotalMes {
  mes: number
  total: number
  quantidade: number
}

export interface TotalDia {
  dia: number
  total: number
  quantidade: number
}

export interface Financeiro {
  ano: number
  mes: number
  categoria: Categoria | null
  total_ano: number
  vendas_ano: number
  total_mes: number
  vendas_mes: number
  por_mes: TotalMes[] // sempre 12 posições (jan a dez)
  por_dia: TotalDia[] // um item para cada dia do mês escolhido
  anos_disponiveis: number[]
}

/** Soma o valor_total de todas as vendas do ano (por mês) e do mês escolhido (por dia). */
export function gerarFinanceiro(ano: number, mes: number, categoria: Categoria | null): Financeiro {
  const filtroCategoria = categoria ? 'AND i.categoria = ?' : ''
  const extra: Parametros = categoria ? [categoria] : []

  const linhasMes = consultar<{ mes: string; total: number; qtd: number }>(
    `SELECT strftime('%m', v.data_venda) AS mes, COALESCE(SUM(v.valor_total), 0) AS total, COUNT(*) AS qtd
       FROM vendas_musica v JOIN instrumentos i ON i.id = v.instrumento_id
      WHERE strftime('%Y', v.data_venda) = ? ${filtroCategoria}
      GROUP BY mes`,
    [String(ano), ...extra],
  )
  const porMes: TotalMes[] = Array.from({ length: 12 }, (_, i) => {
    const linha = linhasMes.find((l) => Number(l.mes) === i + 1)
    return { mes: i + 1, total: arredondar(Number(linha?.total ?? 0)), quantidade: Number(linha?.qtd ?? 0) }
  })

  const prefixo = `${ano}-${String(mes).padStart(2, '0')}`
  const linhasDia = consultar<{ dia: string; total: number; qtd: number }>(
    `SELECT strftime('%d', v.data_venda) AS dia, COALESCE(SUM(v.valor_total), 0) AS total, COUNT(*) AS qtd
       FROM vendas_musica v JOIN instrumentos i ON i.id = v.instrumento_id
      WHERE strftime('%Y-%m', v.data_venda) = ? ${filtroCategoria}
      GROUP BY dia`,
    [prefixo, ...extra],
  )
  const diasNoMes = new Date(ano, mes, 0).getDate()
  const porDia: TotalDia[] = Array.from({ length: diasNoMes }, (_, i) => {
    const linha = linhasDia.find((l) => Number(l.dia) === i + 1)
    return { dia: i + 1, total: arredondar(Number(linha?.total ?? 0)), quantidade: Number(linha?.qtd ?? 0) }
  })

  const anos = consultar<{ ano: string }>(
    "SELECT DISTINCT strftime('%Y', data_venda) AS ano FROM vendas_musica ORDER BY ano DESC",
  ).map((l) => Number(l.ano))
  if (!anos.includes(ano)) anos.push(ano)
  anos.sort((a, b) => b - a)

  const mesAtual = porMes[mes - 1]!
  return {
    ano,
    mes,
    categoria,
    total_ano: arredondar(porMes.reduce((soma, m) => soma + m.total, 0)),
    vendas_ano: porMes.reduce((soma, m) => soma + m.quantidade, 0),
    total_mes: mesAtual.total,
    vendas_mes: mesAtual.quantidade,
    por_mes: porMes,
    por_dia: porDia,
    anos_disponiveis: anos,
  }
}
