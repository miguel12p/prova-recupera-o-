// Validação dos dados recebidos e erro padrão da API.

export const CATEGORIAS = ['Cordas', 'Teclas', 'Percussão'] as const
export type Categoria = (typeof CATEGORIAS)[number]

export type ErrosPorCampo = Record<string, string>

/** Erro com status HTTP e (opcionalmente) a mensagem de cada campo inválido. */
export class ErroApi extends Error {
  status: number
  campos?: ErrosPorCampo

  constructor(mensagem: string, status = 400, campos?: ErrosPorCampo) {
    super(mensagem)
    this.status = status
    this.campos = campos
  }
}

export function arredondar(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100
}

function paraNumero(valor: unknown): number | null {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null
  if (typeof valor === 'string' && valor.trim() !== '') {
    const n = Number(valor.trim().replace(',', '.'))
    return Number.isFinite(n) ? n : null
  }
  return null
}

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : ''
}

export function lerId(valor: unknown): number {
  const n = Number(valor)
  if (!Number.isInteger(n) || n <= 0) throw new ErroApi('Identificador inválido.', 400)
  return n
}

export function validarCategoriaFiltro(valor: unknown): Categoria | null {
  if (valor === undefined || valor === '') return null
  if (typeof valor === 'string' && (CATEGORIAS as readonly string[]).includes(valor)) return valor as Categoria
  throw new ErroApi(`Categoria inválida. Use: ${CATEGORIAS.join(', ')}.`, 400)
}

export interface DadosInstrumento {
  nome: string
  categoria: Categoria
  preco: number
  estoque: number
}

export function validarInstrumento(corpo: Record<string, unknown>): DadosInstrumento {
  const erros: ErrosPorCampo = {}

  const nome = texto(corpo.nome)
  if (nome === '') erros.nome = 'Informe o nome do instrumento.'
  else if (nome.length < 2 || nome.length > 100) erros.nome = 'O nome deve ter entre 2 e 100 caracteres.'

  const categoria = texto(corpo.categoria)
  if (categoria === '') erros.categoria = 'Selecione a categoria.'
  else if (!(CATEGORIAS as readonly string[]).includes(categoria))
    erros.categoria = `Categoria inválida. Use: ${CATEGORIAS.join(', ')}.`

  const preco = paraNumero(corpo.preco)
  if (corpo.preco === undefined || corpo.preco === null || corpo.preco === '') erros.preco = 'Informe o preço.'
  else if (preco === null || preco <= 0) erros.preco = 'O preço deve ser um número maior que zero.'
  else if (preco > 1_000_000) erros.preco = 'O preço máximo permitido é R$ 1.000.000,00.'

  const estoque = paraNumero(corpo.estoque)
  if (corpo.estoque === undefined || corpo.estoque === null || corpo.estoque === '') erros.estoque = 'Informe o estoque.'
  else if (estoque === null || !Number.isInteger(estoque) || estoque < 0)
    erros.estoque = 'O estoque deve ser um número inteiro maior ou igual a zero.'
  else if (estoque > 100_000) erros.estoque = 'O estoque máximo permitido é 100.000 unidades.'

  if (Object.keys(erros).length > 0) throw new ErroApi('Dados inválidos. Corrija os campos destacados.', 400, erros)

  return {
    nome,
    categoria: categoria as Categoria,
    preco: arredondar(preco as number),
    estoque: estoque as number,
  }
}

export interface DadosVenda {
  instrumento_id: number
  nome_cliente: string
  quantidade: number
}

export function validarVenda(corpo: Record<string, unknown>): DadosVenda {
  const erros: ErrosPorCampo = {}

  const instrumentoId = paraNumero(corpo.instrumento_id)
  if (corpo.instrumento_id === undefined || corpo.instrumento_id === null || corpo.instrumento_id === '')
    erros.instrumento_id = 'Selecione o instrumento.'
  else if (instrumentoId === null || !Number.isInteger(instrumentoId) || instrumentoId <= 0)
    erros.instrumento_id = 'Instrumento inválido.'

  const cliente = texto(corpo.nome_cliente)
  if (cliente === '') erros.nome_cliente = 'Informe o nome do cliente.'
  else if (cliente.length < 2 || cliente.length > 100) erros.nome_cliente = 'O nome deve ter entre 2 e 100 caracteres.'

  const quantidade = paraNumero(corpo.quantidade)
  if (corpo.quantidade === undefined || corpo.quantidade === null || corpo.quantidade === '')
    erros.quantidade = 'Informe a quantidade.'
  else if (quantidade === null || !Number.isInteger(quantidade) || quantidade <= 0)
    erros.quantidade = 'A quantidade deve ser um número inteiro maior que zero.'

  if (Object.keys(erros).length > 0) throw new ErroApi('Dados inválidos. Corrija os campos destacados.', 400, erros)

  return {
    instrumento_id: instrumentoId as number,
    nome_cliente: cliente,
    quantidade: quantidade as number,
  }
}

/** Lê ?ano= e ?mes= do período do gráfico financeiro (se vier vazio, usa o mês atual). */
export function validarPeriodo(anoBruto: unknown, mesBruto: unknown): { ano: number; mes: number } {
  const hoje = new Date()
  const ano = anoBruto === undefined || anoBruto === '' ? hoje.getFullYear() : Number(anoBruto)
  const mes = mesBruto === undefined || mesBruto === '' ? hoje.getMonth() + 1 : Number(mesBruto)
  if (!Number.isInteger(ano) || ano < 2000 || ano > 2100) throw new ErroApi('Ano inválido.', 400)
  if (!Number.isInteger(mes) || mes < 1 || mes > 12) throw new ErroApi('Mês inválido (use 1 a 12).', 400)
  return { ano, mes }
}
