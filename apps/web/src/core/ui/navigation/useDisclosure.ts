import { useId, useState } from 'react'

/**
 * O estado do que abre e fecha no lugar (DESIGN.md, Navegação: o `Disclosure`). O botão leva
 * `button` (o `aria-expanded`, o `aria-controls` e o toque) e o texto leva `panel` (o id e o `hidden`),
 * e cada um fica onde a tela pede: o "?" no canto do cartão, o texto embaixo, na largura toda. Fechado,
 * o texto continua na página, escondido, para o `aria-controls` apontar sempre para algo.
 */
export function useDisclosure(initialOpen = false) {
  const [open, setOpen] = useState(initialOpen)
  const panelId = useId()
  const toggle = () => setOpen(isOpen => !isOpen)
  return {
    open,
    setOpen,
    toggle,
    button: { 'aria-expanded': open, 'aria-controls': panelId, onClick: toggle },
    panel: { id: panelId, hidden: !open },
  }
}
