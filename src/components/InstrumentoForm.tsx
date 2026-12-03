import { useState, type FormEvent } from 'react'
import { ErroApi } from '../api.ts'
import { CATEGORIAS, type Categoria, type DadosInstrumento, type ErrosPorCampo, type Instrumento } from '../types.ts'
import Campo from './Campo.tsx'

interface Props {
  edicao: Instrumento | null
  /** Devolve true se salvou. Lança ErroApi (com campos) se o servidor recusar algum campo. */
  onSalvar: (dados: DadosInstrumento) => Promise<boolean>
  onCancelar: () => void
}

export default function InstrumentoForm({ edicao, onSalvar, onCancelar }: Props) {
  const [nome, setNome] = useState(edicao?.nome ?? '')
  const [categoria, setCategoria] = useState<string>(edicao?.categoria ?? '')
  const [preco, setPreco] = useState(edicao ? String(edicao.preco) : '')
  const [estoque, setEstoque] = useState(edicao ? String(edicao.estoque) : '')
  const [tentouEnviar, setTentouEnviar] = useState(false)
  const [errosServidor, setErrosServidor] = useState<ErrosPorCampo>({})
  const [enviando, setEnviando] = useState(false)

  // Campos obrigatórios vazios: ficam destacados desde o início.
  const vazios = {
    nome: nome.trim() === '',
    categoria: categoria === '',
    preco: preco.trim() === '',
    estoque: estoque.trim() === '',
  }

  function validar(): ErrosPorCampo {
    const erros: ErrosPorCampo = {}
    if (vazios.nome) erros.nome = 'Informe o nome do instrumento.'
    else if (nome.trim().length < 2) erros.nome = 'O nome deve ter pelo menos 2 caracteres.'
    if (vazios.categoria) erros.categoria = 'Selecione a categoria.'
    if (vazios.preco) erros.preco = 'Informe o preço.'
    else if (!(Number(preco) > 0)) erros.preco = 'O preço deve ser maior que zero.'
    if (vazios.estoque) erros.estoque = 'Informe o estoque.'
    else if (!Number.isInteger(Number(estoque)) || Number(estoque) < 0)
      erros.estoque = 'O estoque deve ser um número inteiro maior ou igual a zero.'
    return erros
  }

  const errosLocais = tentouEnviar ? validar() : {}
  const erros: ErrosPorCampo = { ...errosLocais, ...errosServidor }

  function alterou(campo: string) {
    setErrosServidor((atuais) => {
      const copia = { ...atuais }
      delete copia[campo]
      return copia
    })
  }

  function limpar() {
    setNome('')
    setCategoria('')
    setPreco('')
    setEstoque('')
    setTentouEnviar(false)
    setErrosServidor({})
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setTentouEnviar(true)
    const invalidos = validar()
    const ordem = ['nome', 'categoria', 'preco', 'estoque']
    const primeiro = ordem.find((campo) => invalidos[campo])
    if (primeiro) {
      document.getElementById(`instrumento-${primeiro}`)?.focus()
      return
    }

    setEnviando(true)
    try {
      const salvou = await onSalvar({
        nome: nome.trim(),
        categoria: categoria as Categoria,
        preco: Number(preco),
        estoque: Number(estoque),
      })
      if (salvou && !edicao) limpar()
    } catch (erro) {
      if (erro instanceof ErroApi && erro.campos) setErrosServidor(erro.campos)
    } finally {
      setEnviando(false)
    }
  }

  const aria = (campo: string) => ({
    'aria-invalid': erros[campo] ? true : undefined,
    'aria-describedby': `instrumento-${campo}-msg`,
  })

  return (
    <form className="cartao formulario" onSubmit={enviar} noValidate>
      <h2>{edicao ? `Editar instrumento #${edicao.id}` : 'Cadastrar instrumento'}</h2>
      <p className="legenda-form">
        Campos com <span className="obrigatorio">*</span> são obrigatórios.
      </p>

      <div className="grade-campos">
        <Campo id="instrumento-nome" rotulo="Nome" vazio={vazios.nome} erro={erros.nome}>
          <input
            id="instrumento-nome"
            value={nome}
            maxLength={100}
            placeholder="Ex.: Violão Yamaha F310"
            onChange={(e) => {
              setNome(e.target.value)
              alterou('nome')
            }}
            {...aria('nome')}
          />
        </Campo>

        <Campo id="instrumento-categoria" rotulo="Categoria" vazio={vazios.categoria} erro={erros.categoria}>
          <select
            id="instrumento-categoria"
            value={categoria}
            onChange={(e) => {
              setCategoria(e.target.value)
              alterou('categoria')
            }}
            {...aria('categoria')}
          >
            <option value="">Selecione...</option>
            {CATEGORIAS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Campo>

        <Campo id="instrumento-preco" rotulo="Preço (R$)" vazio={vazios.preco} erro={erros.preco}>
          <input
            id="instrumento-preco"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={preco}
            placeholder="0,00"
            onChange={(e) => {
              setPreco(e.target.value)
              alterou('preco')
            }}
            {...aria('preco')}
          />
        </Campo>

        <Campo id="instrumento-estoque" rotulo="Estoque (unidades)" vazio={vazios.estoque} erro={erros.estoque}>
          <input
            id="instrumento-estoque"
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            value={estoque}
            placeholder="0"
            onChange={(e) => {
              setEstoque(e.target.value)
              alterou('estoque')
            }}
            {...aria('estoque')}
          />
        </Campo>
      </div>

      <div className="acoes-form">
        <button type="submit" className="btn btn-primario" disabled={enviando}>
          {enviando ? 'Salvando...' : edicao ? 'Salvar alterações' : 'Cadastrar instrumento'}
        </button>
        {edicao && (
          <button type="button" className="btn btn-secundario" onClick={onCancelar}>
            Cancelar edição
          </button>
        )}
      </div>
    </form>
  )
}
