import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { cx } from '../cx'
import { keyboardTab, tabId, tabPanelId, type TabOrientation } from './tabNav'

export type TabItem<Id extends string> = {
  id: Id
  label: string
  /** O ícone do Lucide, em 22 px, decorativo: a aba se chama pelo rótulo. */
  icon?: ReactNode
}

/** Onde a barra fica: embaixo (o celular), em cima, ou na lateral (o computador), em coluna. */
export type TabsPlacement = 'bottom' | 'top' | 'side'

export interface TabsProps<Id extends string> {
  /** O nome da barra, para o leitor de tela ("Seções da ficha"). */
  label: string
  items: readonly TabItem<Id>[]
  selected: Id
  /** Abre a aba: pelo toque, e pelas setas, Home e End, que já abrem a aba a que levam. */
  onSelect: (id: Id) => void
  placement?: TabsPlacement
  /** O começo dos ids, o mesmo do `TabPanel`: a aba é `${idPrefix}-${id}`, e o painel, `${idPrefix}-panel`. */
  idPrefix: string
  /** Só de lugar (margem, grudar no topo). */
  className?: string
}

/**
 * A barra de cada lugar. Embaixo, ela gruda no pé e soma a área segura de baixo e dos lados; na
 * lateral, a coluna de 5,5rem soma a da esquerda (o celular deitado, com o entalhe desse lado).
 */
const LIST: Record<TabsPlacement, string> = {
  bottom:
    'sticky bottom-0 z-20 grid grid-flow-col auto-cols-fr border-t border-line ' +
    'pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]',
  top: 'grid grid-flow-col auto-cols-fr border-b border-line',
  side: 'flex w-[calc(5.5rem+env(safe-area-inset-left))] flex-col border-r border-line py-2 pl-[env(safe-area-inset-left)]',
}

/**
 * O filete da aba aberta, do lado da borda da barra: a cor sozinha não basta (o dourado e o cinza da
 * aba fechada têm 1,5:1 entre si, abaixo dos 3:1 da WCAG 1.4.1).
 */
const INDICATOR: Record<TabsPlacement, string> = {
  bottom: 'before:inset-x-4 before:top-0 before:h-0.5',
  top: 'before:inset-x-4 before:bottom-0 before:h-0.5',
  side: 'before:inset-y-3 before:left-0 before:w-0.5',
}

/**
 * As abas (DESIGN.md, Navegação): embaixo no celular, na lateral no computador. Seguem o padrão de
 * abas da WAI-ARIA, com ativação automática: só a aberta entra no Tab, e as setas do sentido da barra
 * (dando a volta), o Home e o End abrem a aba a que levam, com o foco nela. Deslizar o dedo entre as
 * abas é do `useTabSwipe` (tabSwipe.ts), na área que cobre a barra e o painel, com a vizinha de
 * `adjacentTab`. O conteúdo vai num `TabPanel` com o mesmo `idPrefix`.
 */
export function Tabs<Id extends string>({
  label,
  items,
  selected,
  onSelect,
  placement = 'bottom',
  idPrefix,
  className,
}: TabsProps<Id>) {
  const orientation: TabOrientation = placement === 'side' ? 'vertical' : 'horizontal'
  const buttons = useRef(new Map<Id, HTMLButtonElement>())

  function move(event: KeyboardEvent<HTMLButtonElement>) {
    const next = keyboardTab(items.map(item => item.id), selected, event.key, orientation)
    if (next === null) return
    event.preventDefault()
    // A aba nova já aberta quando o foco chega: o leitor de tela a anuncia selecionada.
    flushSync(() => onSelect(next))
    buttons.current.get(next)?.focus()
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      aria-orientation={orientation}
      data-placement={placement}
      className={cx('bg-canvas font-sans', LIST[placement], className)}
    >
      {items.map(item => {
        const open = item.id === selected
        return (
          <button
            key={item.id}
            ref={element => {
              if (!element) return
              buttons.current.set(item.id, element)
              return () => {
                buttons.current.delete(item.id)
              }
            }}
            type="button"
            role="tab"
            id={tabId(idPrefix, item.id)}
            aria-selected={open}
            aria-controls={tabPanelId(idPrefix)}
            tabIndex={open ? 0 : -1}
            onClick={() => onSelect(item.id)}
            onKeyDown={move}
            className={cx(
              'relative grid min-h-11 min-w-0 content-center justify-items-center gap-0.5 px-0.5 py-1.5 has-[svg]:min-h-14',
              'text-tab font-medium text-ink-faint not-aria-selected:hover:text-ink aria-selected:font-semibold aria-selected:text-accent',
              'before:absolute before:rounded-full aria-selected:before:bg-accent',
              INDICATOR[placement],
            )}
          >
            {item.icon}
            <span className="max-w-full truncate">{item.label}</span>
          </button>
        )
      })}
    </div>
  )
}

export interface TabPanelProps {
  /** O mesmo começo de ids do `Tabs`. */
  idPrefix: string
  /** A aba aberta, que dá nome ao painel. */
  selected: string
  children: ReactNode
  /** Só de lugar. */
  className?: string
}

/**
 * O conteúdo da aba aberta. Um painel só, que a aba aberta nomeia: sem rolar a tela, o Tab seguinte
 * à barra entra no conteúdo dela.
 */
export function TabPanel({ idPrefix, selected, children, className }: TabPanelProps) {
  return (
    <div id={tabPanelId(idPrefix)} role="tabpanel" aria-labelledby={tabId(idPrefix, selected)} className={className}>
      {children}
    </div>
  )
}
