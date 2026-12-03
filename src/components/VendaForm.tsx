import { useState, type FormEvent } from 'react'
import { ErroApi } from '../api.ts'
import { formatarMoeda } from '../formato.ts'
import type { DadosVenda, ErrosPorCampo, Instrumento, Venda } from '../types.ts'
import Campo from './Campo.tsx'

interface Props {
  instrumentos: Instrumento[]
  edicao: Venda | null
  /** Devolve true se salvou. Lança ErroApi (com campos) se o servidor recusar algum campo. */
  onSalvar: (dados: DadosVenda) => Promise<boolean>
  onCancelar: () => void
}

export default function VendaForm({ instrumentos, edicao, onSalvar, onCancelar }: Props) {
  const [instrumentoId, setInstrumentoId] = useState(edicao ? String(edicao.instrumento_id) : '')
  const [cliente, setCliente] = useState(edicao?.nome_cliente ?? '')
  const [quantidade, setQuantidade] = useState(edicao ? String(edicao.quantidade) : '')
  const [tentouEnviar, setTentouEnviar] = useState(false)
  const [errosServidor, setErrosServidor] = useState<ErrosPorCampo>({})
  const [enviando, setEnviando] = useState(false)

  const selecionado = instrumentos.find((i) => String(i.id) === instrumentoId)
  // Ao editar uma venda, as unidades dela voltam ao estoque antes de a nova quantidade ser conferida.
  const devolvidas = edicao && selecionado && edicao.instrumento_id === selecionado.id ? edicao.quantidade : 0
  const disponivel = selecionado ? selecionado.estoque + devolvidas : 0

  const vazios = {
    instrumento_id: instrumentoId === '',
    nome_cliente: cliente.trim() === '',
    quantidade: quantidade.trim() === '',
  }

  const qtdNumero = Number(quantidade)
  const qtdValida = !vazios.quantidade && Number.isInteger(qtdNumero) && qtdNumero > 0

  /** REGRA 1 (também no servidor): não deixa vender mais do que existe no estoque. */
  const erroEstoque =
    selecionado && qtdValida && qtdNumero > disponivel
      ? `Quantidade maior que o estoque disponível (${disponivel} unidade${disponivel === 1 ? '' : 's'}).`
      : undefined

  function validar(): ErrosPorCampo {
    const erros: ErrosPorCampo = {}
    if (vazios.instrumento_id) erros.instrumento_id = 'Selecione o instrumento.'
    if (vazios.nome_cliente) erros.nome_cliente = 'Informe o nome do cliente.'
    else if (cliente.trim().length < 2) erros.nome_cliente = 'O nome deve ter pelo menos 2 caracteres.'
    if (vazios.quantidade) erros.quantidade = 'Informe a quantidade.'
    else if (!qtdValida) erros.quantidade = 'A quantidade deve ser um número inteiro maior que zero.'
    else if (erroEstoque) erros.quantidade = erroEstoque
    return erros
  }

  const erros: ErrosPorCampo = {
    ...(tentouEnviar ? validar() : {}),
    ...(erroEstoque ? { quantidade: erroEstoque } : {}),
    ...errosServidor,
  }

  // REGRA 2 (prévia): valor_total = preço x quantidade. O cálculo oficial é feito no servidor.
  const previa = selecionado && qtdValida && !erroEstoque ? Math.round(selecionado.preco * qtdNumero * 100) / 100 : null

  function alterou(campo: string) {
    setErrosServidor((atuais) => {
      const copia = { ...atuais }
      delete copia[campo]
      return copia
    })
  }

  function limpar() {
    setInstrumentoId('')
    setCliente('')
    setQuantidade('')
    setTentouEnviar(false)
    setErrosServidor({})
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setTentouEnviar(true)
    const invalidos = validar()
    const primeiro = ['instrumento_id', 'nome_cliente', 'quantidade'].find((campo) => invalidos[campo])
    if (primeiro) {
      document.getElementById(`venda-${primeiro}`)?.focus()
      return
    }

    setEnviando(true)
    try {
      const salvou = await onSalvar({
        instrumento_id: Number(instrumentoId),
        nome_cliente: cliente.trim(),
        quantidade: qtdNumero,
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
    'aria-describedby': `venda-${campo}-msg`,
  })

  return (
    <form className="cartao formulario" onSubmit={enviar} noValidate>
      <h2>{edicao ? `Editar venda #${edicao.id}` : 'Registrar venda'}</h2>
      <p className="legenda-form">
        Campos com <span className="obrigatorio">*</span> são obrigatórios.
      </p>

      <div className="grade-campos">
        <Campo
          id="venda-instrumento_id"
          rotulo="Instrumento"
          vazio={vazios.instrumento_id}
          erro={erros.instrumento_id}
          dica={selecionado ? `Preço: ${formatarMoeda(selecionado.preco)} · Disponível: ${disponivel}` : undefined}
        >
          <select
            id="venda-instrumento_id"
            value={instrumentoId}
            onChange={(e) => {
              setInstrumentoId(e.target.value)
              alterou('instrumento_id')
              alterou('quantidade')
            }}
            {...aria('instrumento_id')}
          >
            <option value="">Selecione...</option>
            {instrumentos.map((i) => (
              <option key={i.id} value={i.id}>
                {i.nome} — {formatarMoeda(i.preco)} ({i.estoque > 0 ? `estoque: ${i.estoque}` : 'esgotado'})
              </option>
            ))}
          </select>
        </Campo>

        <Campo id="venda-nome_cliente" rotulo="Nome do cliente" vazio={vazios.nome_cliente} erro={erros.nome_cliente}>
          <input
            id="venda-nome_cliente"
            value={cliente}
            maxLength={100}
            placeholder="Ex.: Mariana Souza"
            onChange={(e) => {
              setCliente(e.target.value)
              alterou('nome_cliente')
            }}
            {...aria('nome_cliente')}
          />
        </Campo>

        <Campo id="venda-quantidade" rotulo="Quantidade" vazio={vazios.quantidade} erro={erros.quantidade}>
          <input
            id="venda-quantidade"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            value={quantidade}
            placeholder="1"
            onChange={(e) => {
              setQuantidade(e.target.value)
              alterou('quantidade')
            }}
            {...aria('quantidade')}
          />
        </Campo>
      </div>

      <p className="previa-total">
        Valor total da venda: <strong>{previa === null ? '—' : formatarMoeda(previa)}</strong>
      </p>

      <div className="acoes-form">
        <button type="submit" className="btn btn-primario" disabled={enviando}>
          {enviando ? 'Salvando...' : edicao ? 'Salvar alterações' : 'Registrar venda'}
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
