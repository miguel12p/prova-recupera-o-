import { useCallback, useEffect, useRef, useState } from 'react'
import { ErroApi, api } from './api.ts'
import InstrumentoForm from './components/InstrumentoForm.tsx'
import GraficoFinanceiro from './components/GraficoFinanceiro.tsx'
import InstrumentosTabela from './components/InstrumentosTabela.tsx'
import ResumoCards from './components/ResumoCards.tsx'
import VendaForm from './components/VendaForm.tsx'
import VendasTabela from './components/VendasTabela.tsx'
import {
  CATEGORIAS,
  type Categoria,
  type DadosInstrumento,
  type DadosVenda,
  type Instrumento,
  type Resumo,
  type Venda,
} from './types.ts'

type Aba = 'instrumentos' | 'vendas' | 'financeiro'

interface Aviso {
  tipo: 'sucesso' | 'erro'
  texto: string
}

function mensagemDe(erro: unknown, padrao: string): string {
  return erro instanceof Error ? erro.message : padrao
}

export default function App() {
  const [aba, setAba] = useState<Aba>('instrumentos')
  const [filtro, setFiltro] = useState<Categoria | ''>('')

  const [todosInstrumentos, setTodosInstrumentos] = useState<Instrumento[]>([])
  const [instrumentos, setInstrumentos] = useState<Instrumento[]>([])
  const [vendas, setVendas] = useState<Venda[]>([])
  const [resumo, setResumo] = useState<Resumo | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [versaoDados, setVersaoDados] = useState(0) // sobe a cada recarga, para o gráfico se atualizar

  const [instrumentoEmEdicao, setInstrumentoEmEdicao] = useState<Instrumento | null>(null)
  const [vendaEmEdicao, setVendaEmEdicao] = useState<Venda | null>(null)
  const [aviso, setAviso] = useState<Aviso | null>(null)

  // Evita que uma resposta antiga (de um filtro anterior) sobrescreva a mais recente.
  const pedidoAtual = useRef(0)

  const carregar = useCallback(async () => {
    const numero = ++pedidoAtual.current
    try {
      const [todos, filtrados, listaVendas, novoResumo] = await Promise.all([
        api.listarInstrumentos(''),
        api.listarInstrumentos(filtro),
        api.listarVendas(filtro),
        api.obterResumo(filtro),
      ])
      if (numero !== pedidoAtual.current) return
      setTodosInstrumentos(todos)
      setInstrumentos(filtrados)
      setVendas(listaVendas)
      setResumo(novoResumo)
      setVersaoDados((v) => v + 1)
    } catch (erro) {
      if (numero === pedidoAtual.current) setAviso({ tipo: 'erro', texto: mensagemDe(erro, 'Erro ao carregar os dados.') })
    } finally {
      if (numero === pedidoAtual.current) setCarregando(false)
    }
  }, [filtro])

  useEffect(() => {
    void carregar()
  }, [carregar])

  // Mensagens de sucesso somem sozinhas.
  useEffect(() => {
    if (aviso?.tipo !== 'sucesso') return
    const tempo = window.setTimeout(() => setAviso(null), 4000)
    return () => window.clearTimeout(tempo)
  }, [aviso])

  // ---- Instrumentos
  async function salvarInstrumento(dados: DadosInstrumento): Promise<boolean> {
    const editando = instrumentoEmEdicao
    try {
      if (editando) await api.atualizarInstrumento(editando.id, dados)
      else await api.criarInstrumento(dados)
      setAviso({ tipo: 'sucesso', texto: editando ? 'Instrumento atualizado com sucesso.' : 'Instrumento cadastrado com sucesso.' })
      setInstrumentoEmEdicao(null)
      await carregar()
      return true
    } catch (erro) {
      if (erro instanceof ErroApi && erro.campos) throw erro
      setAviso({ tipo: 'erro', texto: mensagemDe(erro, 'Erro ao salvar o instrumento.') })
      return false
    }
  }

  async function excluirInstrumento(instrumento: Instrumento) {
    if (!window.confirm(`Excluir o instrumento "${instrumento.nome}"?`)) return
    try {
      await api.excluirInstrumento(instrumento.id)
      setAviso({ tipo: 'sucesso', texto: 'Instrumento excluído.' })
      if (instrumentoEmEdicao?.id === instrumento.id) setInstrumentoEmEdicao(null)
      await carregar()
    } catch (erro) {
      setAviso({ tipo: 'erro', texto: mensagemDe(erro, 'Erro ao excluir o instrumento.') })
    }
  }

  // ---- Vendas
  async function salvarVenda(dados: DadosVenda): Promise<boolean> {
    const editando = vendaEmEdicao
    try {
      if (editando) await api.atualizarVenda(editando.id, dados)
      else await api.criarVenda(dados)
      setAviso({ tipo: 'sucesso', texto: editando ? 'Venda atualizada com sucesso.' : 'Venda registrada e estoque atualizado.' })
      setVendaEmEdicao(null)
      await carregar()
      return true
    } catch (erro) {
      if (erro instanceof ErroApi && erro.campos) throw erro
      setAviso({ tipo: 'erro', texto: mensagemDe(erro, 'Erro ao salvar a venda.') })
      return false
    }
  }

  async function excluirVenda(venda: Venda) {
    const texto = `Excluir a venda #${venda.id} de "${venda.nome_cliente}"? As ${venda.quantidade} unidade(s) voltarão ao estoque.`
    if (!window.confirm(texto)) return
    try {
      await api.excluirVenda(venda.id)
      setAviso({ tipo: 'sucesso', texto: 'Venda excluída e estoque restaurado.' })
      if (vendaEmEdicao?.id === venda.id) setVendaEmEdicao(null)
      await carregar()
    } catch (erro) {
      setAviso({ tipo: 'erro', texto: mensagemDe(erro, 'Erro ao excluir a venda.') })
    }
  }

  function trocarAba(nova: Aba) {
    setAba(nova)
    setAviso(null)
  }

  function rolarParaTopo() {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      <header className="cabecalho">
        <div className="cabecalho-conteudo">
          <h1>
            <span className="logo" aria-hidden="true">
              ♪
            </span>
            Loja de Instrumentos Musicais
          </h1>
          <p>Controle de estoque e vendas</p>
        </div>
      </header>

      <main className="container">
        <ResumoCards resumo={resumo} />

        <div className="barra-controles">
          <nav className="abas" aria-label="Seções">
            <button type="button" className={aba === 'instrumentos' ? 'aba ativa' : 'aba'} aria-current={aba === 'instrumentos' ? 'page' : undefined} onClick={() => trocarAba('instrumentos')}>
              Instrumentos ({instrumentos.length})
            </button>
            <button type="button" className={aba === 'vendas' ? 'aba ativa' : 'aba'} aria-current={aba === 'vendas' ? 'page' : undefined} onClick={() => trocarAba('vendas')}>
              Vendas ({vendas.length})
            </button>
            <button type="button" className={aba === 'financeiro' ? 'aba ativa' : 'aba'} aria-current={aba === 'financeiro' ? 'page' : undefined} onClick={() => trocarAba('financeiro')}>
              Financeiro
            </button>
          </nav>

          <div className="filtro">
            <label htmlFor="filtro-categoria">Filtrar por categoria</label>
            <select id="filtro-categoria" value={filtro} onChange={(e) => setFiltro(e.target.value as Categoria | '')}>
              <option value="">Todas as categorias</option>
              {CATEGORIAS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {aviso && (
          <div className={`aviso aviso-${aviso.tipo}`} role={aviso.tipo === 'erro' ? 'alert' : 'status'}>
            <span>{aviso.texto}</span>
            <button type="button" className="aviso-fechar" onClick={() => setAviso(null)} aria-label="Fechar mensagem">
              ×
            </button>
          </div>
        )}

        {aba === 'financeiro' ? (
          <GraficoFinanceiro filtro={filtro} versao={versaoDados} />
        ) : aba === 'instrumentos' ? (
          <>
            <InstrumentoForm
              key={instrumentoEmEdicao?.id ?? 'novo'}
              edicao={instrumentoEmEdicao}
              onSalvar={salvarInstrumento}
              onCancelar={() => setInstrumentoEmEdicao(null)}
            />
            <section className="cartao">
              <h2>Instrumentos em estoque{filtro && ` — ${filtro}`}</h2>
              {carregando ? (
                <p className="vazio-lista">Carregando...</p>
              ) : (
                <InstrumentosTabela
                  instrumentos={instrumentos}
                  onEditar={(i) => {
                    setInstrumentoEmEdicao(i)
                    rolarParaTopo()
                  }}
                  onExcluir={excluirInstrumento}
                />
              )}
            </section>
          </>
        ) : (
          <>
            <VendaForm
              key={vendaEmEdicao?.id ?? 'nova'}
              instrumentos={todosInstrumentos}
              edicao={vendaEmEdicao}
              onSalvar={salvarVenda}
              onCancelar={() => setVendaEmEdicao(null)}
            />
            <section className="cartao">
              <h2>Vendas registradas{filtro && ` — ${filtro}`}</h2>
              {carregando ? (
                <p className="vazio-lista">Carregando...</p>
              ) : (
                <VendasTabela
                  vendas={vendas}
                  onEditar={(v) => {
                    setVendaEmEdicao(v)
                    rolarParaTopo()
                  }}
                  onExcluir={excluirVenda}
                />
              )}
            </section>
          </>
        )}
      </main>
    </>
  )
}
