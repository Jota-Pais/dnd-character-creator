import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from '../cx'

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /** O elemento do cartão: `section` com título, `li` numa lista de cartões. */
  as?: 'div' | 'section' | 'article' | 'li'
  /** O cartão de linhas (`RollLine`, `ReviewSection`): sem o espaço de cima e de baixo, que as linhas já têm. */
  list?: boolean
  children: ReactNode
}

/** O cartão (DESIGN.md, Conteúdo): o fundo `surface`, a borda `line` e 14 px de espaço por dentro. */
export function Card({ as: Tag = 'div', list = false, className, children, ...rest }: CardProps) {
  return (
    <Tag className={cx('rounded-card border border-line bg-surface font-sans', list ? 'px-3.5' : 'p-3.5', className)} {...rest}>
      {children}
    </Tag>
  )
}
