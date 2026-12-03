import { useCallback, useEffect, useState } from 'react'
import { ErroApi, api } from './api.ts'
import InstrumentoForm from './components/InstrumentoForm.tsx'
import InstrumentosTabela from './components/InstrumentosTabela.tsx'
import type { DadosInstrumento, Instrumento } from './types.ts'

interface Aviso {
  tipo: 'sucesso' | 'erro'
  texto: string
}

export default function App() {
  const [instrumentos, setInstrumentos] = useState<Instrumento[]>([])
  const [editando, setEditando] = useState<Instrumento | null>(null)
  const [aviso, setAviso] = useState<Aviso | null>(null)

  const carregar = useCallback(async () => {
    try {
      setInstrumentos(await api.listarInstrumentos(''))
    } catch (erro) {
      setAviso({ tipo: 'erro', texto: erro instanceof Error ? erro.message : 'Erro ao carregar dados.' })
    }
  }, [])

  useEffect(() => {
    void carregar()
  }, [carregar])

  async function salvar(dados: DadosInstrumento): Promise<boolean> {
    try {
      if (editando) await api.atualizarInstrumento(editando.id, dados)
      else await api.criarInstrumento(dados)
      setAviso({ tipo: 'sucesso', texto: editando ? 'Instrumento atualizado com sucesso.' : 'Instrumento cadastrado com sucesso.' })
      setEditando(null)
      await carregar()
      return true
    } catch (erro) {
      if (erro instanceof ErroApi && erro.campos) throw erro
      setAviso({ tipo: 'erro', texto: erro instanceof Error ? erro.message : 'Erro ao salvar.' })
      return false
    }
  }

  async function excluir(instrumento: Instrumento) {
    if (!window.confirm(`Excluir "${instrumento.nome}"?`)) return
    try {
      await api.excluirInstrumento(instrumento.id)
      setAviso({ tipo: 'sucesso', texto: 'Instrumento excluído.' })
      if (editando?.id === instrumento.id) setEditando(null)
      await carregar()
    } catch (erro) {
      setAviso({ tipo: 'erro', texto: erro instanceof Error ? erro.message : 'Erro ao excluir.' })
    }
  }

  return (
    <main className="container">
      <h1>Loja de Instrumentos Musicais</h1>
      {aviso && <p role="status">{aviso.texto}</p>}
      <InstrumentoForm key={editando?.id ?? 'novo'} edicao={editando} onSalvar={salvar} onCancelar={() => setEditando(null)} />
      <InstrumentosTabela instrumentos={instrumentos} onEditar={setEditando} onExcluir={excluir} />
    </main>
  )
}
