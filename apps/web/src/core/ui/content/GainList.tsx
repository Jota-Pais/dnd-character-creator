import type { ReactNode } from 'react'
import { cx } from '../cx'

export interface GainItem {
  /** "Pontos de vida", "Proficiências": o rótulo, único na lista. */
  label: string
  value: ReactNode
}

/**
 * O "Você ganha" (DESIGN.md, Conteúdo): o rótulo e o valor lado a lado, num `<dl>`, sem caixa nem
 * marcador. É texto: o que a opção dá de fixo não se marca.
 */
export function GainList({ items, className }: { items: GainItem[]; className?: string }) {
  return (
    <dl className={cx('grid gap-2 font-sans', className)}>
      {items.map(item => (
        <div key={item.label} className="grid grid-cols-[7.5em_1fr] items-baseline gap-2.5">
          <dt className="text-small text-ink-faint">{item.label}</dt>
          <dd className="text-body text-ink">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
