import type { ComponentProps } from 'react'
import { cx } from '../cx'
import { blockWhenDisabled } from './disabledClick'

export interface LinkButtonProps extends Omit<ComponentProps<'button'>, 'disabled'> {
  /** Apagado, como no `Button`: focável, anunciado e sem efeito. */
  disabled?: boolean
}

/**
 * A ação de texto em dourado (DESIGN.md, Ações): "Trocar de classe", "Alterar". É um botão, porque
 * age na tela; ir a outro endereço é com `<a>`. O alvo tem 44 px de altura, e o tamanho da letra é
 * o do texto em volta, como no protótipo.
 */
export function LinkButton({ disabled = false, type = 'button', className, onClick, ...rest }: LinkButtonProps) {
  return (
    <button
      type={type}
      aria-disabled={disabled || undefined}
      className={cx(
        'inline-flex min-h-11 items-center font-sans font-medium text-accent underline-offset-4 hover:underline',
        'aria-disabled:cursor-default aria-disabled:opacity-50 aria-disabled:hover:no-underline',
        className,
      )}
      onClick={blockWhenDisabled(disabled, onClick)}
      {...rest}
    />
  )
}
