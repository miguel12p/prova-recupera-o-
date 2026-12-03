import { formatarData, formatarMoeda } from '../formato.ts'
import type { Venda } from '../types.ts'

interface Props {
  vendas: Venda[]
  onEditar: (venda: Venda) => void
  onExcluir: (venda: Venda) => void
}

export default function VendasTabela({ vendas, onEditar, onExcluir }: Props) {
  if (vendas.length === 0) {
    return <p className="vazio-lista">Nenhuma venda registrada.</p>
  }

  // Soma das vendas que aparecem na lista (respeita o filtro de categoria).
  const somaValor = Math.round(vendas.reduce((soma, v) => soma + v.valor_total, 0) * 100) / 100
  const somaUnidades = vendas.reduce((soma, v) => soma + v.quantidade, 0)

  return (
    <>
    <div className="tabela-container">
      <table className="tabela">
        <thead>
          <tr>
            <th>Nº</th>
            <th>Data</th>
            <th>Instrumento</th>
            <th>Categoria</th>
            <th>Cliente</th>
            <th className="num">Qtd.</th>
            <th className="num">Valor total</th>
            <th className="acoes-col">Ações</th>
          </tr>
        </thead>
        <tbody>
          {vendas.map((v) => (
            <tr key={v.id}>
              <td data-label="Nº">{v.id}</td>
              <td data-label="Data">{formatarData(v.data_venda)}</td>
              <td data-label="Instrumento">
                <strong>{v.instrumento_nome}</strong>
              </td>
              <td data-label="Categoria">
                <span className="selo selo-categoria">{v.categoria}</span>
              </td>
              <td data-label="Cliente">{v.nome_cliente}</td>
              <td data-label="Qtd." className="num">
                {v.quantidade}
              </td>
              <td data-label="Valor total" className="num">
                <strong>{formatarMoeda(v.valor_total)}</strong>
              </td>
              <td data-label="Ações" className="acoes-col">
                <button type="button" className="btn btn-pequeno btn-secundario" onClick={() => onEditar(v)}>
                  Editar
                </button>{' '}
                <button type="button" className="btn btn-pequeno btn-perigo" onClick={() => onExcluir(v)}>
                  Excluir
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <div className="soma-vendas" aria-label="Soma das vendas listadas">
      <span>
        {vendas.length} venda(s) · {somaUnidades} unidade(s) vendida(s)
      </span>
      <strong>Total das vendas: {formatarMoeda(somaValor)}</strong>
    </div>
    </>
  )
}
