import type { ReactNode } from 'react'
import { cx } from '../cx'

/**
 * `neutral` ("proficiente", "atual"), `success` ("feita"), `warning` ("faltam 2", "desvantagem") e
 * `suggested`, o dourado da Ajuda ("Boa para começar"), que só aparece com ela ligada.
 */
export type BadgeTone = 'neutral' | 'success' | 'warning' | 'suggested'

/** O selo (DESIGN.md, Conteúdo): 12 px, com o tom em `data-tone`. O ícone, se houver, vem antes. */
export function Badge({ tone = 'neutral', icon, children, className }: { tone?: BadgeTone; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span
      data-tone={tone}
      className={cx(
        'inline-flex items-center gap-1 rounded-chip bg-raised px-2 py-0.5 font-sans text-tab font-medium text-ink-muted',
        'data-[tone=success]:bg-success-soft data-[tone=success]:text-success',
        'data-[tone=warning]:bg-warning-soft data-[tone=warning]:text-warning',
        'data-[tone=suggested]:bg-accent data-[tone=suggested]:font-semibold data-[tone=suggested]:text-on-accent',
        className,
      )}
    >
      {icon}
      {children}
    </span>
  )
}
