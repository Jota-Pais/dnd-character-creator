import type { ComponentProps, ReactNode } from 'react'
import { cx } from '../cx'
import { blockWhenDisabled } from './disabledClick'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

export interface ButtonProps extends Omit<ComponentProps<'button'>, 'disabled'> {
  /**
   * O principal é dourado e vem um só por tela; o secundário tem borda; o fantasma, nem borda; o de
   * perigo é vermelho. Sai também em `data-variant`, para o teste da tela achar o principal.
   */
  variant?: ButtonVariant
  /** Ocupa a largura toda. */
  block?: boolean
  /**
   * Apagado: o botão continua focável e anunciado (`aria-disabled`), e o toque não faz nada, nem
   * enviar o formulário. O motivo fica à vista, escrito por quem usa, e entra pelo `aria-describedby`.
   */
  disabled?: boolean
  /** O ícone antes do rótulo (do Lucide, em 18 ou 20 px), decorativo. */
  icon?: ReactNode
}

/** O que todos têm. A cor, a borda e o peso vêm da variante, sem repetir aqui: classe que briga com outra não tem ordem certa. */
const BASE =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-control border px-4 font-sans text-button ' +
  'aria-disabled:cursor-default aria-disabled:opacity-50'

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'border-accent bg-accent font-semibold text-on-accent hover:border-accent-hover hover:bg-accent-hover ' +
    'aria-disabled:hover:border-accent aria-disabled:hover:bg-accent',
  secondary: 'border-line-strong font-medium text-ink hover:bg-surface aria-disabled:hover:bg-transparent',
  ghost:
    'border-transparent font-medium text-ink-muted hover:bg-surface hover:text-ink ' +
    'aria-disabled:hover:bg-transparent aria-disabled:hover:text-ink-muted',
  danger: 'border-danger font-medium text-danger hover:bg-surface aria-disabled:hover:bg-transparent',
}

/**
 * O botão do Grimório (DESIGN.md, Ações): 44 px de alvo e o verbo no rótulo. É `type="button"` por
 * padrão, para nunca enviar um formulário sem querer; o de envio diz `type="submit"`. O `className`
 * de quem usa é só de lugar (margem, largura, grade).
 */
export function Button({
  variant = 'secondary',
  block = false,
  disabled = false,
  icon,
  type = 'button',
  className,
  onClick,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      aria-disabled={disabled || undefined}
      data-variant={variant}
      className={cx(BASE, VARIANTS[variant], block && 'w-full', className)}
      onClick={blockWhenDisabled(disabled, onClick)}
      {...rest}
    >
      {icon}
      {children}
    </button>
  )
}
