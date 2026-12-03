import { useState, type ReactNode, type Ref } from 'react'
import { blockWhenDisabled } from '../actions/disabledClick'
import { cx } from '../cx'
import { ChoiceMarker, type ChoiceKind } from './ChoiceMarker'

export interface PickProps {
  kind: ChoiceKind
  checked: boolean
  /** O toque: quem usa decide o que ele faz, pelo `toggleChoice`. */
  onToggle: () => void
  /** O nome curto: a perícia, o idioma, a ferramenta. */
  children: ReactNode
  /** Bloqueada: focável, anunciada e sem efeito. O motivo fica fora da pílula, ligado pelo `aria-describedby`. */
  disabled?: boolean
  /** A sugerida pela Ajuda: a borda de 2 px e o fundo dourado. */
  suggested?: boolean
  /** O do grupo de rádio (só o marcado recebe o Tab); quem passa é o `ChoiceGroup`. */
  tabIndex?: number
  buttonRef?: Ref<HTMLButtonElement>
  'aria-describedby'?: string
}

/** A escolha curta (DESIGN.md, Escolha): o mesmo marcador da `Option`, numa pílula de 44 px. */
export function Pick({
  kind,
  checked,
  onToggle,
  children,
  disabled = false,
  suggested = false,
  tabIndex,
  buttonRef,
  'aria-describedby': describedBy,
}: PickProps) {
  const [lit, setLit] = useState(false)
  return (
    <button
      ref={buttonRef}
      type="button"
      role={kind}
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      aria-describedby={describedBy}
      data-suggested={suggested || undefined}
      data-lit={lit || undefined}
      tabIndex={tabIndex}
      onClick={blockWhenDisabled(disabled, () => {
        if (!checked) setLit(true)
        onToggle()
      })}
      onAnimationEnd={() => setLit(false)}
      className={cx(
        'group/choice inline-flex min-h-11 items-center gap-2 rounded-control border border-line pr-3 pl-2.5 font-sans text-small text-ink',
        'not-aria-disabled:not-aria-checked:hover:border-line-strong aria-checked:border-accent',
        'data-suggested:border-2 data-suggested:border-accent data-suggested:bg-accent-soft',
        'aria-disabled:cursor-default aria-disabled:opacity-50',
      )}
    >
      <ChoiceMarker kind={kind} small />
      {children}
    </button>
  )
}
