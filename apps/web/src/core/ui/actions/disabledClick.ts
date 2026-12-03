import type { MouseEvent } from 'react'

/**
 * O clique de um controle apagado (`aria-disabled`): não faz nada, nem envia o formulário. O
 * `preventDefault` vale também para o Enter num campo do formulário, que o navegador entrega como
 * um clique no botão de envio. O controle continua focável e anunciado; quem o apaga escreve o
 * motivo à vista e o liga pelo `aria-describedby`.
 */
export function blockWhenDisabled<E extends HTMLElement>(
  disabled: boolean,
  onClick: ((event: MouseEvent<E>) => void) | undefined,
) {
  return (event: MouseEvent<E>) => {
    if (disabled) {
      event.preventDefault()
      return
    }
    onClick?.(event)
  }
}
