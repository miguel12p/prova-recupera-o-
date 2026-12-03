import type { ReactNode } from 'react'

interface Props {
  id: string
  rotulo: string
  /** true quando o campo obrigatório ainda está vazio: ele é destacado antes mesmo de enviar. */
  vazio: boolean
  erro?: string
  dica?: string
  children: ReactNode
}

export default function Campo({ id, rotulo, vazio, erro, dica, children }: Props) {
  const classe = ['campo', vazio ? 'campo-vazio' : '', erro ? 'campo-erro' : ''].filter(Boolean).join(' ')
  return (
    <div className={classe}>
      <label htmlFor={id}>
        {rotulo} <span className="obrigatorio" aria-hidden="true">*</span>
      </label>
      {children}
      {erro ? (
        <small id={`${id}-msg`} className="msg msg-erro" role="alert">
          {erro}
        </small>
      ) : vazio ? (
        <small id={`${id}-msg`} className="msg msg-vazio">
          Campo obrigatório
        </small>
      ) : dica ? (
        <small id={`${id}-msg`} className="msg msg-dica">
          {dica}
        </small>
      ) : null}
    </div>
  )
}
