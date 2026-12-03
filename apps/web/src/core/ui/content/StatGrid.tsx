import type { ReactNode } from 'react'
import { cx } from '../cx'

const COLUMNS = { 3: 'grid-cols-3', 4: 'grid-cols-4' } as const

/**
 * A grade dos blocos de número (DESIGN.md, Conteúdo): quatro por linha no celular (CA, deslocamento,
 * iniciativa, Percepção passiva), ou três (os atributos). É um `<dl>` de `Stat`.
 */
export function StatGrid({ columns = 4, children, className }: { columns?: 3 | 4; children: ReactNode; className?: string }) {
  return <dl className={cx('grid gap-2', COLUMNS[columns], className)}>{children}</dl>
}
