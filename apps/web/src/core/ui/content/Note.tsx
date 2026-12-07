import type { ReactNode } from 'react'
import { cx } from '../cx'

/**
 * A observação (DESIGN.md, Conteúdo): texto pequeno em `ink-muted`, com um filete à esquerda. O `id`
 * deixa um controle apontar para ela pelo `aria-describedby` (o motivo do botão apagado).
 */
export function Note({ id, children, className }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <p id={id} className={cx('border-l-2 border-line-strong py-0.5 pl-2.5 font-sans text-small text-ink-muted', className)}>
      {children}
    </p>
  )
}
