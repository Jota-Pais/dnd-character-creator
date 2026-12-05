import type { ReactNode } from 'react'
import { cx } from '../cx'

export interface SheetSummaryProps {
  /** O nome do personagem, ou o lugar dele ("Sem nome ainda"). */
  name: string
  /** Sem nome: o lugar do nome vem em `ink-muted`, e a Revisão o cobra nas pendências. */
  unnamed?: boolean
  /** A linha embaixo do nome: "Humano · Guerreiro · nível 1". */
  line: string
  /** Os números (`StatGrid`) e o que mexe neles. */
  children?: ReactNode
  headingLevel?: 2 | 3 | 4
  /** Só de lugar. */
  className?: string
}

/**
 * O resumo do personagem na Revisão (DESIGN.md, Revisão): o nome em `heading`, a linha embaixo e os
 * números. Sem cartão em volta: os blocos de número já são caixas, e a 360 px os quatro só cabem com a
 * largura da página.
 */
export function SheetSummary({ name, unnamed = false, line, children, headingLevel = 3, className }: SheetSummaryProps) {
  const Heading = `h${headingLevel}` as 'h2' | 'h3' | 'h4'
  return (
    <div className={cx('grid gap-3 font-sans', className)}>
      <div className="grid gap-0.5">
        <Heading
          data-unnamed={unnamed || undefined}
          className="font-title text-heading font-semibold text-balance text-ink data-unnamed:text-ink-muted"
        >
          {name}
        </Heading>
        <p className="text-small text-ink-muted">{line}</p>
      </div>
      {children}
    </div>
  )
}
