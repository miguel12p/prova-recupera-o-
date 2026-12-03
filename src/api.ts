// Comunicação do React com a API (Express + SQLite). Todas as chamadas passam por aqui.
import type {
  Categoria,
  DadosInstrumento,
  DadosVenda,
  ErrosPorCampo,
  Financeiro,
  Instrumento,
  Resumo,
  Venda,
} from './types.ts'

export class ErroApi extends Error {
  campos?: ErrosPorCampo

  constructor(mensagem: string, campos?: ErrosPorCampo) {
    super(mensagem)
    this.campos = campos
  }
}

async function pedir<T>(url: string, opcoes?: RequestInit): Promise<T> {
  let resposta: Response
  try {
    resposta = await fetch(url, {
      ...opcoes,
      headers: { 'Content-Type': 'application/json', ...opcoes?.headers },
    })
  } catch {
    throw new ErroApi('Não foi possível conectar ao servidor. Verifique se ele está rodando (npm run dev).')
  }

  if (resposta.status === 204) return undefined as T

  let dados: unknown = null
  try {
    dados = await resposta.json()
  } catch {
    // resposta sem JSON
  }

  if (!resposta.ok) {
    const erro = (dados ?? {}) as { erro?: string; campos?: ErrosPorCampo }
    if (resposta.status === 404 && erro.erro === 'Rota não encontrada.') {
      throw new ErroApi(
        'A API em execução está desatualizada (rota não encontrada). Feche o "npm run dev" (Ctrl+C) e rode de novo.',
      )
    }
    throw new ErroApi(erro.erro ?? `Erro ${resposta.status} ao falar com o servidor.`, erro.campos)
  }
  return dados as T
}

function comFiltro(url: string, categoria: Categoria | ''): string {
  return categoria ? `${url}?categoria=${encodeURIComponent(categoria)}` : url
}

const enviar = (metodo: 'POST' | 'PUT', corpo: unknown): RequestInit => ({ method: metodo, body: JSON.stringify(corpo) })

export const api = {
  listarInstrumentos: (categoria: Categoria | '') => pedir<Instrumento[]>(comFiltro('/api/instrumentos', categoria)),
  criarInstrumento: (dados: DadosInstrumento) => pedir<Instrumento>('/api/instrumentos', enviar('POST', dados)),
  atualizarInstrumento: (id: number, dados: DadosInstrumento) =>
    pedir<Instrumento>(`/api/instrumentos/${id}`, enviar('PUT', dados)),
  excluirInstrumento: (id: number) => pedir<void>(`/api/instrumentos/${id}`, { method: 'DELETE' }),

  listarVendas: (categoria: Categoria | '') => pedir<Venda[]>(comFiltro('/api/vendas', categoria)),
  criarVenda: (dados: DadosVenda) => pedir<Venda>('/api/vendas', enviar('POST', dados)),
  atualizarVenda: (id: number, dados: DadosVenda) => pedir<Venda>(`/api/vendas/${id}`, enviar('PUT', dados)),
  excluirVenda: (id: number) => pedir<void>(`/api/vendas/${id}`, { method: 'DELETE' }),

  obterFinanceiro: (ano: number, mes: number, categoria: Categoria | '') =>
    pedir<Financeiro>(`/api/financeiro?ano=${ano}&mes=${mes}${categoria ? `&categoria=${encodeURIComponent(categoria)}` : ''}`),
  obterResumo: (categoria: Categoria | '') => pedir<Resumo>(comFiltro('/api/resumo', categoria)),
}
