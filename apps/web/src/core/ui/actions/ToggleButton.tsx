import type { ComponentProps, ReactNode } from 'react'
import { cx } from '../cx'

export interface ToggleButtonProps extends Omit<ComponentProps<'button'>, 'onClick' | 'aria-pressed'> {
  /** Ligado: a pílula fica dourada, e o leitor de tela ouve "pressionado". */
  pressed: boolean
  onPressedChange: (pressed: boolean) => void
  /** O ícone antes do rótulo (do Lucide, em 18 px), decorativo. */
  icon?: ReactNode
}

/**
 * O botão que liga e desliga (DESIGN.md, Ações), com `aria-pressed`. É a Ajuda do criador: a pílula
 * fica dourada quando ligada, e o rótulo não muda, porque quem diz o estado é o `aria-pressed`.
 */
export function ToggleButton({ pressed, onPressedChange, icon, type = 'button', className, children, ...rest }: ToggleButtonProps) {
  return (
    <button
      type={type}
      aria-pressed={pressed}
      className={cx(
        'inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line-strong px-3 font-sans text-small font-medium text-ink-muted',
        'hover:bg-surface aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:text-on-accent',
        'aria-pressed:hover:bg-accent-hover',
        className,
      )}
      onClick={() => onPressedChange(!pressed)}
      {...rest}
    >
      {icon}
      {children}
    </button>
  )
}
