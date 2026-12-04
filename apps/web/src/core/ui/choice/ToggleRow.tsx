import { useId, type ReactNode, type Ref } from 'react'
import { cx } from '../cx'

export interface ToggleRowProps {
  /** O nome da linha, que é o nome do botão ("Força"). Não muda com o estado. */
  name: ReactNode
  /** O que vem à direita: o convite ("tocar"), desligada, ou o valor ("15"), ligada. Vai na descrição. */
  meta?: ReactNode
  pressed: boolean
  onPressedChange: (pressed: boolean) => void
  /** O id de um texto de fora que também descreve a linha (o valor final, na coluna ao lado). */
  describedBy?: string
  buttonRef?: Ref<HTMLButtonElement>
  /** Só de lugar (a coluna da grade). */
  className?: string
}

/**
 * A linha que liga e desliga (DESIGN.md, Escolha): a distribuição dos atributos por toque, em que
 * cada toque dá ao atributo o maior valor que sobrou, e o toque de novo o devolve. A linha inteira é o
 * botão, com 48 px, o nome à esquerda e, à direita, o convite ou o valor. O estado é o `aria-pressed`,
 * e o nome não muda: o que o toque fez quem diz é a região viva de quem usa.
 */
export function ToggleRow({ name, meta, pressed, onPressedChange, describedBy, buttonRef, className }: ToggleRowProps) {
  const id = useId()
  const description = [meta != null && `${id}-meta`, describedBy].filter(Boolean).join(' ')
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-pressed={pressed}
      aria-labelledby={`${id}-nome`}
      aria-describedby={description || undefined}
      onClick={() => onPressedChange(!pressed)}
      className={cx(
        'group/row flex min-h-12 w-full items-center justify-between gap-2 rounded-control border border-line bg-surface px-3 text-left font-sans text-body text-ink',
        'not-aria-pressed:hover:border-line-strong aria-pressed:border-accent',
        className,
      )}
    >
      <span id={`${id}-nome`} className="min-w-0 font-medium">
        {name}
      </span>
      {meta != null && (
        <span
          id={`${id}-meta`}
          className="shrink-0 text-meta text-ink-faint tabular-nums group-aria-pressed/row:text-body group-aria-pressed/row:font-semibold group-aria-pressed/row:text-ink"
        >
          {meta}
        </span>
      )}
    </button>
  )
}
