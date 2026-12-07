import { Star } from 'lucide-react'
import { cx } from '../cx'

export interface FavoriteToggleProps {
  /** O que a estrela fixa ("Furtividade", "Espada longa"): o nome do botão é "Favorito: Furtividade". */
  name: string
  pressed: boolean
  onPressedChange: (pressed: boolean) => void
  className?: string
}

/**
 * A estrela dos favoritos (DESIGN.md, Jogo): 44 × 44, ao lado da linha (o `end` da `RollLine`),
 * dourada e cheia quando marcada. O nome não muda com o estado: quem diz se a linha está fixada é o
 * `aria-pressed`, e o toque não leva o foco a lugar nenhum.
 */
export function FavoriteToggle({ name, pressed, onPressedChange, className }: FavoriteToggleProps) {
  return (
    <button
      type="button"
      aria-label={`Favorito: ${name}`}
      aria-pressed={pressed}
      onClick={() => onPressedChange(!pressed)}
      className={cx(
        'inline-grid size-11 shrink-0 place-items-center rounded-control text-ink-faint hover:bg-surface hover:text-ink',
        'aria-pressed:text-accent aria-pressed:hover:text-accent-hover',
        className,
      )}
    >
      <Star size={20} strokeWidth={1.75} fill={pressed ? 'currentColor' : 'none'} />
    </button>
  )
}
