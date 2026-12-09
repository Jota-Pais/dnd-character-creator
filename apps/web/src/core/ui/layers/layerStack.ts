import { useEffect, useLayoutEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react'
import { getOpener } from './pressedControl'

/**
 * As camadas abertas (a folha, o diálogo, o menu), da de baixo para a de cima. O Esc fecha só a de
 * cima, como o voltar do Android (core/navigation/back.ts), que fecha a mais recente: a receita que
 * abre por cima da folha de uma magia fecha antes dela.
 */
const openLayers: object[] = []

/** O Esc desta camada, enquanto ela é a de cima; `null` não registra (o menu fechado). */
export function useEscapeLayer(onEscape: (() => void) | null): void {
  const handlerRef = useRef(onEscape)
  useLayoutEffect(() => {
    handlerRef.current = onEscape
  })
  const enabled = onEscape !== null
  useEffect(() => {
    if (!enabled) return
    const layer = {}
    openLayers.push(layer)
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && openLayers[openLayers.length - 1] === layer) handlerRef.current?.()
    }
    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('keydown', handleKey)
      openLayers.splice(openLayers.indexOf(layer), 1)
    }
  }, [enabled])
}

/**
 * O Esc da tela: o voltar dela (o "←" do topo, o voltar do Android), só sem camada aberta. Com uma
 * folha, um diálogo ou um menu aberto, o Esc é deles; num campo de texto, é do campo. `null` não
 * registra.
 */
export function useScreenEscape(onEscape: (() => void) | null): void {
  const handlerRef = useRef(onEscape)
  useLayoutEffect(() => {
    handlerRef.current = onEscape
  })
  const enabled = onEscape !== null
  useEffect(() => {
    if (!enabled) return
    function handleKey(e: KeyboardEvent) {
      // A tela registra antes da folha que se abre sobre ela: no mesmo Esc, a folha ainda conta como aberta.
      if (e.key !== 'Escape' || openLayers.length > 0) return
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable="true"]')) return
      handlerRef.current?.()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [enabled])
}

/**
 * O foco de uma camada modal: entra nela ao abrir (em `initial`) e volta para quem a abriu ao fechar
 * ou, se ele sumiu enquanto ela estava aberta, vai à `onFocusAway` — nunca cai no body. A limpeza
 * roda depois da tela já atualizada: o que a tela oferece no lugar de quem abriu já existe. Quem
 * abriu sai de `getOpener`: no Safari, o botão tocado não fica com o foco.
 */
export function useLayerFocus(initial: RefObject<HTMLElement | null>, onFocusAway?: () => void): void {
  const focusAwayRef = useRef(onFocusAway)
  useLayoutEffect(() => {
    focusAwayRef.current = onFocusAway
  })
  useEffect(() => {
    const opener = getOpener()
    initial.current?.focus()
    return () => {
      if (opener?.isConnected) opener.focus()
      else focusAwayRef.current?.()
    }
  }, [initial])
}

/** O que recebe o foco dentro de uma camada (para prender o Tab). */
const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * O Tab circula dentro da camada modal: a tela atrás da cortina não recebe o foco, nem o passo
 * escondido embaixo do que está à vista.
 */
export function trapTab(e: ReactKeyboardEvent<HTMLElement>, container: HTMLElement | null): void {
  if (e.key !== 'Tab' || !container) return
  const focusable = [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(el => !el.closest('[hidden]'))
  if (focusable.length === 0) return
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  const active = document.activeElement
  const inside = active instanceof Node && container.contains(active)
  if (e.shiftKey ? (!inside || active === first) : (!inside || active === last)) {
    e.preventDefault()
    ;(e.shiftKey ? last : first).focus()
  }
}
