const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function formatarMoeda(valor: number): string {
  return moeda.format(valor)
}

/** Converte "2026-12-03 10:51:23" (vindo do banco) em "03/12/2026 10:51". */
export function formatarData(valor: string): string {
  const [data = '', hora = ''] = valor.split(' ')
  const [ano, mes, dia] = data.split('-')
  if (!ano || !mes || !dia) return valor
  return `${dia}/${mes}/${ano}${hora ? ` ${hora.slice(0, 5)}` : ''}`
}
