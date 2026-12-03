import type { ReactNode } from 'react'
import { cx } from '../cx'

export interface BreakdownItem {
  /** De onde vem ("Força", "Proficiência", "Bênção"). */
  label: ReactNode
  /** A parcela, já com o sinal ("+3", "+1d4"). */
  value: ReactNode
}

/**
 * O "de onde vem" de um número (DESIGN.md, Conteúdo): uma linha por parcela e, embaixo de um filete,
 * o total. É um `<dl>`, com os valores em algarismos tabulares, alinhados à direita.
 */
export function BreakdownList({ items, total, className }: { items: BreakdownItem[]; total?: BreakdownItem; className?: string }) {
  return (
    <dl className={cx('grid gap-1.5 font-sans', className)}>
      {items.map((item, index) => (
        <div key={index} className="flex items-baseline justify-between gap-3">
          <dt className="text-small text-ink-muted">{item.label}</dt>
          <dd className="text-body text-ink tabular-nums lining-nums">{item.value}</dd>
        </div>
      ))}
      {total && (
        <div className="flex items-baseline justify-between gap-3 border-t border-line pt-1.5 font-semibold">
          <dt className="text-small text-ink">{total.label}</dt>
          <dd className="text-body text-ink tabular-nums lining-nums">{total.value}</dd>
        </div>
      )}
    </dl>
  )
}
