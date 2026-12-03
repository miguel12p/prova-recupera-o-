import { formatarMoeda } from '../formato.ts'
import type { Resumo } from '../types.ts'

interface Props {
  resumo: Resumo | null
}

export default function ResumoCards({ resumo }: Props) {
  if (!resumo) return null

  return (
    <section className="resumo" aria-label="Resumo da loja">
      <div className="card-resumo destaque">
        <span className="card-titulo">Faturamento total</span>
        <strong className="card-valor">{formatarMoeda(resumo.faturamento_total)}</strong>
        <span className="card-detalhe">{resumo.quantidade_vendas} venda(s) no total</span>
      </div>

      {resumo.categoria && resumo.faturamento_categoria !== null && (
        <div className="card-resumo">
          <span className="card-titulo">Faturamento — {resumo.categoria}</span>
          <strong className="card-valor">{formatarMoeda(resumo.faturamento_categoria)}</strong>
          <span className="card-detalhe">{resumo.quantidade_vendas_categoria} venda(s) da categoria</span>
        </div>
      )}

      <div className="card-resumo">
        <span className="card-titulo">Instrumentos cadastrados</span>
        <strong className="card-valor">{resumo.total_instrumentos}</strong>
        <span className="card-detalhe">{resumo.categoria ?? 'todas as categorias'}</span>
      </div>

      <div className="card-resumo">
        <span className="card-titulo">Unidades em estoque</span>
        <strong className="card-valor">{resumo.unidades_em_estoque}</strong>
        <span className="card-detalhe">{resumo.categoria ?? 'todas as categorias'}</span>
      </div>
    </section>
  )
}
