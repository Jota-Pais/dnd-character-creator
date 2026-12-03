import type { ComponentProps, ReactNode } from 'react'
import { cx } from '../cx'
import { blockWhenDisabled } from './disabledClick'

export interface IconButtonProps extends Omit<ComponentProps<'button'>, 'disabled' | 'aria-label' | 'children'> {
  /** O nome do botão, com o verbo ("Voltar", "Mais ações: Borin"). Obrigatório: o ícone não fala. */
  label: string
  /** O ícone (do Lucide, em 22 px), decorativo: o Lucide já o marca com `aria-hidden`. */
  children: ReactNode
  /** Apagado, como no `Button`: focável, anunciado e sem efeito. */
  disabled?: boolean
}

/** O botão só de ícone (DESIGN.md, Ações): 44 × 44, com o nome no `aria-label`. */
export function IconButton({ label, disabled = false, type = 'button', className, onClick, children, ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={cx(
        'inline-grid size-11 shrink-0 place-items-center rounded-control border border-transparent text-ink-muted',
        'hover:bg-surface hover:text-ink aria-disabled:cursor-default aria-disabled:opacity-50',
        'aria-disabled:hover:bg-transparent aria-disabled:hover:text-ink-muted',
        className,
      )}
      onClick={blockWhenDisabled(disabled, onClick)}
      {...rest}
    >
      {children}
    </button>
  )
}
