import { cx } from '../cx'
import { ChangeAnnouncer } from '../layers/ChangeAnnouncer'

export interface UsesTrackProps {
  /** O que se gasta: "Fúria", "Espaços de 1º nível". */
  label: string
  total: number
  available: number
  onSpend: () => void
  onRecover: () => void
  className?: string
}

/**
 * As bolinhas de uso (DESIGN.md, Conteúdo): cheia é disponível, vazia é gasta. Cada uma é um botão.
 * Tocar numa cheia gasta uma, e numa vazia recupera uma, para corrigir o toque errado sem o desfazer.
 * O saldo vai no nome do grupo e é anunciado quando muda: a bolinha tocada nem sempre muda de nome.
 */
export function UsesTrack({ label, total, available, onSpend, onRecover, className }: UsesTrackProps) {
  return (
    <div role="group" aria-label={`${label}: ${available} de ${total}`} className={cx('flex flex-wrap items-center gap-1 font-sans', className)}>
      {Array.from({ length: total }, (_, index) => {
        const full = index < available
        return (
          <button
            key={index}
            type="button"
            data-state={full ? 'full' : 'empty'}
            aria-label={full ? `Gastar: ${label}` : `Recuperar: ${label}`}
            onClick={full ? onSpend : onRecover}
            className="group/use grid size-11 place-items-center rounded-full hover:bg-surface"
          >
            <span
              aria-hidden="true"
              className="size-6 rounded-full border-2 border-line-strong group-data-[state=full]/use:border-accent group-data-[state=full]/use:bg-accent motion-safe:transition-colors"
            />
          </button>
        )
      })}
      <span aria-hidden="true" className="ml-1 text-meta text-ink-faint tabular-nums">
        {available}/{total}
      </span>
      <ChangeAnnouncer text={`${label}: ${available} de ${total}`} />
    </div>
  )
}
