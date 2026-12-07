import { useEffect, useLayoutEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import type { PlayResult } from '@rpg/rules/systems/dnd5e/types/playState'
import type { PlayOperation } from '../../stores/playStore'
import { getDeathSaveScrollDelta } from './deathSaveScroll'
import type { PlayView } from '../usePlayView'

/** Roda a ação de um botão dos testes contra a morte e passa o foco adiante (ver `useDeathSaves`). */
export type DeathSaveAct = (op: PlayOperation) => PlayResult | null

/**
 * O que os painéis dos testes contra a morte dividem: as âncoras e a ação dos botões.
 *
 * - **A queda.** Caiu a 0 PV: o teste vem para o meio da tela, com o d20 e o "Registrar" acima do
 *   aviso da queda, preso ao pé (`bottomInset`: a altura dele, 0 sem aviso). Um quadro depois: o
 *   aviso já mediu a altura e a folga de fundo já cresceu. Sem layout (o jsdom dos testes), nada a
 *   rolar.
 * - **O foco.** Os botões podem trocar o painel com eles (estável, morto) ou tirá-lo da tela (acordou,
 *   revivido). Síncrono (flushSync), o foco vai ao título do painel que entrou ou, sem painel, a
 *   `onLeave`. Recusada a ação, ou ainda morrendo (o "Registrar" fica), o foco fica. Antes de o foco
 *   sair, a rolagem suave da queda, se ainda em curso, para: terminando depois do focus(), ela
 *   levaria o alvo para trás dos vitais fixos.
 */
export function useDeathSaves({ view, bottomInset, onLeave }: {
  view: PlayView
  bottomInset: number
  onLeave?: () => void
}) {
  const { state, run } = view
  // O cartão do teste e o formulário do d20 (campos, "Registrar" e "Rolar"), medidos na queda.
  const panelRef = useRef<HTMLDivElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  // O título do painel de estável ou de morto (tabIndex -1, fora do Tab).
  const titleRef = useRef<HTMLHeadingElement>(null)
  const insetRef = useRef(bottomInset)
  // Rolou suave até o teste contra a morte (a queda a 0 PV): talvez ainda em curso.
  const smoothScrollRef = useRef(false)
  const dying = state.lifeState === 'dying'

  useLayoutEffect(() => {
    insetRef.current = bottomInset
  })
  useEffect(() => {
    if (!dying || typeof requestAnimationFrame === 'undefined') return
    const frame = requestAnimationFrame(() => {
      const panel = panelRef.current?.getBoundingClientRect()
      const form = formRef.current?.getBoundingClientRect()
      if (!panel || !form || panel.height === 0) return
      const delta = getDeathSaveScrollDelta({
        panel, form, viewportHeight: window.innerHeight, bottomInset: insetRef.current,
      })
      if (Math.abs(delta) < 1) return
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      window.scrollBy({ top: delta, behavior: reduceMotion ? 'auto' : 'smooth' })
      smoothScrollRef.current = !reduceMotion
    })
    return () => cancelAnimationFrame(frame)
  }, [dying])

  // Rolar até onde a página já está interrompe a animação (e, terminada, não muda nada).
  function stopFallScroll() {
    if (!smoothScrollRef.current) return
    smoothScrollRef.current = false
    window.scrollTo({ left: window.scrollX, top: window.scrollY, behavior: 'instant' })
  }

  const act: DeathSaveAct = op => {
    const before = state.lifeState
    const result = flushSync(() => run(op))
    const after = result?.state.lifeState
    if (after && after !== before) {
      stopFallScroll()
      if (after === 'conscious') onLeave?.()
      else titleRef.current?.focus()
    }
    return result
  }

  return { act, panelRef, formRef, titleRef }
}
