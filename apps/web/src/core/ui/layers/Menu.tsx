import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Ellipsis } from 'lucide-react'
import { useBackHandler } from '../../navigation/back'
import { IconButton } from '../actions/IconButton'
import { useEscapeLayer } from './layerStack'

export type MenuItem = {
  /** O verbo ("Duplicar", "Exportar"). */
  label: string
  onSelect: () => void
  /** A ação perigosa (Excluir, Sair): em vermelho e sempre por último. */
  danger?: boolean
}

/**
 * O menu "⋯" (DESIGN.md, Camadas): só as ações secundárias, a perigosa por último e em vermelho.
 * Abre embaixo do botão, alinhado à direita, sem cortina; fecha no toque fora, no Esc e no voltar do
 * Android, com o foco de volta no "⋯". O da conta, na barra do topo, abre pelo avatar (`icon`).
 *
 * O teclado segue o do botão de menu da WAI-ARIA: o Enter, o espaço e a seta para baixo abrem no
 * primeiro item, a seta para cima no último; dentro, as setas andam e dão a volta, Home e End vão
 * às pontas, e o Tab fecha o menu e segue do "⋯". Escolhido um item, o menu fecha com o foco no
 * "⋯" antes de a ação rodar: o diálogo que ela abrir devolve o foco a ele.
 */
export function Menu({ label, items, header, icon }: {
  /** O nome do "⋯", com o alvo ("Mais ações: Borin"). */
  label: string
  items: MenuItem[]
  /** Uma informação no topo, fora dos itens (a conta: o e-mail e "Em dia"). */
  header?: ReactNode
  /** O que o botão mostra no lugar do "⋯", decorativo: na conta, o `Avatar` com a inicial. Quem fala é o `label`. */
  icon?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const headerId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const ordered = [...items.filter(item => !item.danger), ...items.filter(item => item.danger)]

  const menuItems = () => [...(popupRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]

  function openAt(which: 'first' | 'last') {
    flushSync(() => setOpen(true))
    const all = menuItems()
    all[which === 'first' ? 0 : all.length - 1]?.focus()
  }

  function close() {
    flushSync(() => setOpen(false))
    triggerRef.current?.focus()
  }

  function select(item: MenuItem) {
    close()
    item.onSelect()
  }

  useEscapeLayer(open ? close : null)
  useBackHandler(open ? close : null, 'overlay')

  // O toque fora fecha, sem levar o foco ao "⋯": ele vai aonde se tocou.
  useEffect(() => {
    if (!open) return
    function handlePointerDown(e: PointerEvent) {
      const target = e.target instanceof Node ? e.target : null
      if (popupRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown, true)
    return () => document.removeEventListener('pointerdown', handlePointerDown, true)
  }, [open])

  function handleTriggerKey(e: ReactKeyboardEvent<HTMLButtonElement>) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    openAt(e.key === 'ArrowDown' ? 'first' : 'last')
  }

  function handleMenuKey(e: ReactKeyboardEvent<HTMLDivElement>) {
    // O Tab fecha e segue do "⋯": o foco volta a ele antes, e o navegador anda a partir dali.
    if (e.key === 'Tab') {
      triggerRef.current?.focus()
      setOpen(false)
      return
    }
    const all = menuItems()
    if (all.length === 0) return
    const at = all.findIndex(item => item === document.activeElement)
    const moves: Partial<Record<string, number>> = {
      ArrowDown: (at + 1) % all.length,
      ArrowUp: at <= 0 ? all.length - 1 : at - 1,
      Home: 0,
      End: all.length - 1,
    }
    const next = moves[e.key]
    if (next === undefined) return
    e.preventDefault()
    all[next].focus()
  }

  return (
    <div className="relative inline-flex">
      <IconButton
        ref={triggerRef}
        label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? close() : openAt('first'))}
        onKeyDown={handleTriggerKey}
      >
        {icon ?? <Ellipsis size={22} strokeWidth={1.75} />}
      </IconButton>
      {open && (
        <div
          ref={popupRef}
          className="absolute top-full right-0 z-50 mt-1 grid min-w-55 rounded-card border border-line-strong bg-raised p-1.5 font-sans shadow-pop"
        >
          {/* O topo fica fora dos itens, onde as setas não chegam: ele é a descrição do menu, que o
              leitor de tela diz ao entrar. */}
          {header && (
            <div id={headerId} className="mb-1 border-b border-line px-3 py-2 text-small text-ink-muted">
              {header}
            </div>
          )}
          <div
            id={menuId}
            role="menu"
            aria-label={label}
            aria-describedby={header ? headerId : undefined}
            className="grid"
            onKeyDown={handleMenuKey}
          >
            {ordered.map(item => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                tabIndex={-1}
                data-danger={item.danger ? '' : undefined}
                onClick={() => select(item)}
                className="min-h-11 rounded-lg px-3 text-left text-body text-ink hover:bg-surface data-danger:text-danger"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
