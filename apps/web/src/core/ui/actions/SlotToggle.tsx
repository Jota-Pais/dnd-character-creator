import type { ReactNode } from 'react'
import { cx } from '../cx'

export interface SlotToggleProps {
  /** O rótulo curto à vista ("Ação", "Bônus", "Movimento"): quatro cabem numa linha a 360 px. */
  label: string
  /** A linha de baixo, menor: o que resta ("9 m"), a ação a mais ("+1"). */
  value?: ReactNode
  /** Usada: a casa fica riscada e apagada, e o leitor de tela ouve "pressionado". */
  pressed: boolean
  onPressedChange: (pressed: boolean) => void
  /**
   * O nome por extenso, quando o rótulo à vista é curto: começa pelo que se vê ("Ação bônus: livre",
   * "Movimento: 9 m, com Disparada"). Sem ele, o nome é o rótulo com a linha de baixo.
   */
  'aria-label'?: string
  /** O que explica a casa, por id (o limite da ação a mais, na casa da ação). */
  'aria-describedby'?: string
  'data-testid'?: string
  /** Só de lugar (a coluna da grade). */
  className?: string
}

/**
 * A casa do turno (DESIGN.md, Jogo: "quatro casas que se riscam ao usar"): o botão que marca e
 * desmarca, com `aria-pressed`. Usada, fica riscada, no fundo `raised` e na cor apagada, como no
 * protótipo; o rótulo não muda. A linha de baixo diz o que resta da casa. O toque não leva o foco a
 * lugar nenhum.
 */
export function SlotToggle({
  label,
  value,
  pressed,
  onPressedChange,
  'aria-label': ariaLabel,
  'aria-describedby': describedBy,
  'data-testid': testId,
  className,
}: SlotToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={ariaLabel}
      aria-describedby={describedBy}
      data-testid={testId}
      onClick={() => onPressedChange(!pressed)}
      className={cx(
        'group/slot grid min-h-13 min-w-0 place-content-center justify-items-center gap-0.5 rounded-control border border-line bg-surface px-1 py-1.5',
        'font-sans text-meta leading-tight text-ink hover:border-line-strong',
        'aria-pressed:bg-raised aria-pressed:text-ink-faint aria-pressed:line-through',
        className,
      )}
    >
      <span className="whitespace-nowrap">{label}</span>
      {/* O espaço entre as linhas: a grade o ignora, e o nome acessível o leva ("Movimento 9 m"). */}
      {value != null && (
        <>
          {' '}
          <span className="whitespace-nowrap tabular-nums lining-nums text-ink-muted group-aria-pressed/slot:text-ink-faint">{value}</span>
        </>
      )}
    </button>
  )
}
