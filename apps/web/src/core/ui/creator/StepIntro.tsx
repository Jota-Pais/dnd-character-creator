import type { ReactNode } from 'react'
import { cx } from '../cx'

export interface StepIntroProps {
  /** O que a etapa pede ("Escolha a classe"). O topo já diz o nome da etapa; aqui vai o pedido. */
  title: ReactNode
  /** Uma linha sobre o que a escolha dá ("A classe define o que você faz no grupo e como luta."). */
  lead?: ReactNode
  headingLevel?: 2 | 3 | 4
  /** Só de lugar. */
  className?: string
}

/**
 * A abertura da etapa do criador (DESIGN.md, Etapa do criador): o título (`title`) e, embaixo, a
 * linha (`lead`). Depois da escolha, quem abre a etapa é o escolhido (`ChoiceFocus`), com o "Trocar".
 */
export function StepIntro({ title, lead, headingLevel = 2, className }: StepIntroProps) {
  const Heading = `h${headingLevel}` as 'h2' | 'h3' | 'h4'
  return (
    <div className={cx('grid gap-1', className)}>
      <Heading className="font-title text-title font-semibold text-balance text-ink">{title}</Heading>
      {lead && <p className="text-lead text-ink-muted">{lead}</p>}
    </div>
  )
}
