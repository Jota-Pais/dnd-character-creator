import type { ReactNode } from 'react'
import { cx } from '../cx'
import { SystemEmblem, type EmblemId } from './SystemEmblem'

/**
 * O avatar (DESIGN.md, Conteúdo): o círculo de 36 px. Na ficha, o emblema do sistema, com a borda na cor
 * dele; na conta, a inicial. É enfeite: o nome da ficha, ou o do botão da conta, é quem fala.
 */
export function Avatar({ emblem, children, className }: { emblem?: EmblemId; children?: ReactNode; className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-emblem={emblem}
      className={cx(
        'grid size-9 shrink-0 place-items-center rounded-full border border-line-strong bg-raised font-sans text-body font-semibold text-ink',
        'data-[emblem=d20]:border-accent data-[emblem=sigil]:border-ordem',
        className,
      )}
    >
      {emblem ? <SystemEmblem emblem={emblem} size={20} /> : children}
    </span>
  )
}
