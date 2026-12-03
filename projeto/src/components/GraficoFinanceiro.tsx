// Gráficos financeiros (feitos em SVG puro, sem biblioteca): vendas por dia do mês e por mês do ano.
import { useEffect, useState } from 'react'
import { api } from '../api.ts'
import { formatarMoeda } from '../formato.ts'
import type { Categoria, Financeiro } from '../types.ts'

const inteiro = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

/** Arredonda o teto do gráfico para um número "redondo" (ex.: 3.619 vira 4.000), para o eixo ficar limpo. */
function tetoRedondo(maximo: number): number {
  if (maximo <= 0) return 100
  const potencia = 10 ** Math.floor(Math.log10(maximo))
  const passo = [1, 2, 2.5, 5, 10].map((f) => f * potencia).find((v) => v >= maximo) ?? 10 * potencia
  return passo
}

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']

interface Barra {
  rotulo: string
  valor: number
  detalhe: string
  destaque?: boolean
}

/** Gráfico de barras em SVG. Passe o mouse (ou foque) numa barra para ver o valor. */
function Barras({ titulo, barras, rotuloACada }: { titulo: string; barras: Barra[]; rotuloACada: number }) {
  const largura = 720
  const altura = 260
  const margem = { topo: 16, direita: 12, base: 34, esquerda: 78 }
  const areaL = largura - margem.esquerda - margem.direita
  const areaA = altura - margem.topo - margem.base
  const maximo = Math.max(...barras.map((b) => b.valor), 0)
  const teto = tetoRedondo(maximo)
  const passo = areaL / barras.length
  const larguraBarra = Math.min(passo * 0.7, 40)
  const linhas = [0, 0.25, 0.5, 0.75, 1]

  return (
    <svg className="grafico-svg" viewBox={`0 0 ${largura} ${altura}`} role="img" aria-label={titulo}>
      {linhas.map((f) => {
        const y = margem.topo + areaA - areaA * f
        return (
          <g key={f}>
            <line x1={margem.esquerda} x2={largura - margem.direita} y1={y} y2={y} className="grafico-grade" />
            <text x={margem.esquerda - 8} y={y + 4} textAnchor="end" className="grafico-eixo">
              {inteiro.format(teto * f)}
            </text>
          </g>
        )
      })}
      {barras.map((b, i) => {
        const h = (b.valor / teto) * areaA
        const x = margem.esquerda + passo * i + (passo - larguraBarra) / 2
        const y = margem.topo + areaA - h
        return (
          <g key={b.rotulo} tabIndex={0} className="grafico-barra-grupo">
            <title>{`${b.detalhe}: ${formatarMoeda(b.valor)}`}</title>
            <rect x={margem.esquerda + passo * i} y={margem.topo} width={passo} height={areaA} className="grafico-area" />
            <rect x={x} y={y} width={larguraBarra} height={Math.max(h, b.valor > 0 ? 2 : 0)} rx={3} className={b.destaque ? 'grafico-barra destaque' : 'grafico-barra'} />
            {i % rotuloACada === 0 && (
              <text x={x + larguraBarra / 2} y={altura - 12} textAnchor="middle" className="grafico-eixo">
                {b.rotulo}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

export default function GraficoFinanceiro({ filtro, versao }: { filtro: Categoria | ''; versao: number }) {
  const hoje = new Date()
  const [ano, setAno] = useState(hoje.getFullYear())
  const [mes, setMes] = useState(hoje.getMonth() + 1)
  const [dados, setDados] = useState<Financeiro | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    api
      .obterFinanceiro(ano, mes, filtro)
      .then((d) => {
        if (!ativo) return
        setDados(d)
        setErro('')
      })
      .catch((e: unknown) => {
        if (ativo) setErro(e instanceof Error ? e.message : 'Erro ao carregar o financeiro.')
      })
    return () => {
      ativo = false
    }
    // "versao" muda quando uma venda é salva/excluída, para o gráfico se atualizar sozinho.
  }, [ano, mes, filtro, versao])

  const anos = dados?.anos_disponiveis ?? [ano]
  const sufixo = filtro ? ` — ${filtro}` : ''

  return (
    <section className="cartao">
      <div className="financeiro-topo">
        <h2>Financeiro{sufixo}</h2>
        <div className="financeiro-periodo">
          <label>
            Mês
            <select value={mes} onChange={(e) => setMes(Number(e.target.value))}>
              {MESES.map((nome, i) => (
                <option key={nome} value={i + 1}>
                  {nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ano
            <select value={ano} onChange={(e) => setAno(Number(e.target.value))}>
              {anos.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {erro && <p className="vazio-lista">{erro}</p>}
      {!dados && !erro && <p className="vazio-lista">Carregando...</p>}

      {dados && (
        <>
          <div className="resumo financeiro-cards">
            <div className="card-resumo destaque">
              <span className="card-titulo">Vendido em {MESES[dados.mes - 1]}/{dados.ano}</span>
              <strong className="card-valor">{formatarMoeda(dados.total_mes)}</strong>
              <span className="card-detalhe">{dados.vendas_mes} venda(s) no mês</span>
            </div>
            <div className="card-resumo destaque">
              <span className="card-titulo">Vendido em {dados.ano}</span>
              <strong className="card-valor">{formatarMoeda(dados.total_ano)}</strong>
              <span className="card-detalhe">{dados.vendas_ano} venda(s) no ano</span>
            </div>
          </div>

          <h3 className="grafico-titulo">
            Vendas por dia — {MESES[dados.mes - 1]}/{dados.ano}
          </h3>
          {dados.vendas_mes === 0 ? (
            <p className="vazio-lista">Nenhuma venda neste mês.</p>
          ) : (
            <Barras
              titulo={`Vendas por dia em ${MESES[dados.mes - 1]} de ${dados.ano}`}
              rotuloACada={dados.por_dia.length > 20 ? 3 : 2}
              barras={dados.por_dia.map((d) => ({
                rotulo: String(d.dia),
                valor: d.total,
                detalhe: `Dia ${d.dia} (${d.quantidade} venda(s))`,
              }))}
            />
          )}

          <h3 className="grafico-titulo">Vendas por mês — {dados.ano}</h3>
          {dados.vendas_ano === 0 ? (
            <p className="vazio-lista">Nenhuma venda neste ano.</p>
          ) : (
            <Barras
              titulo={`Vendas por mês em ${dados.ano}`}
              rotuloACada={1}
              barras={dados.por_mes.map((m) => ({
                rotulo: MESES[m.mes - 1]!.slice(0, 3),
                valor: m.total,
                detalhe: `${MESES[m.mes - 1]} (${m.quantidade} venda(s))`,
                destaque: m.mes === dados.mes,
              }))}
            />
          )}
        </>
      )}
    </section>
  )
}
