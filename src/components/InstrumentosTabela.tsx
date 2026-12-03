import { formatarMoeda } from '../formato.ts'
import type { Instrumento } from '../types.ts'

interface Props {
  instrumentos: Instrumento[]
  onEditar: (instrumento: Instrumento) => void
  onExcluir: (instrumento: Instrumento) => void
}

export default function InstrumentosTabela({ instrumentos, onEditar, onExcluir }: Props) {
  if (instrumentos.length === 0) {
    return <p className="vazio-lista">Nenhum instrumento encontrado.</p>
  }

  return (
    <div className="tabela-container">
      <table className="tabela">
        <thead>
          <tr>
            <th>Nº</th>
            <th>Instrumento</th>
            <th>Categoria</th>
            <th className="num">Preço</th>
            <th className="num">Estoque</th>
            <th className="acoes-col">Ações</th>
          </tr>
        </thead>
        <tbody>
          {instrumentos.map((i) => (
            <tr key={i.id}>
              <td data-label="Nº">{i.id}</td>
              <td data-label="Instrumento">
                <strong>{i.nome}</strong>
              </td>
              <td data-label="Categoria">
                <span className="selo selo-categoria">{i.categoria}</span>
              </td>
              <td data-label="Preço" className="num">
                {formatarMoeda(i.preco)}
              </td>
              <td data-label="Estoque" className="num">
                {i.estoque}{' '}
                {i.estoque === 0 ? (
                  <span className="selo selo-esgotado">Esgotado</span>
                ) : i.estoque <= 2 ? (
                  <span className="selo selo-baixo">Baixo</span>
                ) : null}
              </td>
              <td data-label="Ações" className="acoes-col">
                <button type="button" className="btn btn-pequeno btn-secundario" onClick={() => onEditar(i)}>
                  Editar
                </button>{' '}
                <button type="button" className="btn btn-pequeno btn-perigo" onClick={() => onExcluir(i)}>
                  Excluir
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
