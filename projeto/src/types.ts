export const CATEGORIAS = ['Cordas', 'Teclas', 'Percussão'] as const
export type Categoria = (typeof CATEGORIAS)[number]

export interface Instrumento {
  id: number
  nome: string
  categoria: Categoria
  preco: number
  estoque: number
}

export interface DadosInstrumento {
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

export interface DadosVenda {
  instrumento_id: number
  nome_cliente: string
  quantidade: number
}

export interface Resumo {
  faturamento_total: number
  quantidade_vendas: number
  categoria: Categoria | null
  faturamento_categoria: number | null
  quantidade_vendas_categoria: number | null
  total_instrumentos: number
  unidades_em_estoque: number
}

export type ErrosPorCampo = Record<string, string>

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
  por_mes: TotalMes[]
  por_dia: TotalDia[]
  anos_disponiveis: number[]
}
