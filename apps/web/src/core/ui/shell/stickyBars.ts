import { useEffect, type RefObject } from 'react'

/** Folga (px) entre a barra presa e o que recebe o foco, ou para onde a tela rola, junto dela. */
export const STICKY_GAP = 8

/** A borda onde a barra gruda. */
export type StickyEdge = 'top' | 'bottom'

const SCROLL_PADDING = { top: 'scrollPaddingTop', bottom: 'scrollPaddingBottom' } as const

/**
 * A variável CSS, no `<html>`, com quanto a barra presa cobre (px), para o que gruda logo depois
 * dela: o painel preso do `ListDetail` usa `top-[calc(var(--shell-top,0px)+1rem)]`.
 */
export const SHELL_VAR = { top: '--shell-top', bottom: '--shell-bottom' } as const

/**
 * Quanto a barra presa da casca cobre agora (px), na borda: o que o `useStickyBar` mediu, ou 0 sem
 * barra. Para a conta de quem rola a tela até um ponto (o d20 do teste contra a morte acima das abas).
 */
export function shellCover(edge: StickyEdge): number {
  return parseFloat(document.documentElement.style.getPropertyValue(SHELL_VAR[edge])) || 0
}

/**
 * Quanto da tela a barra presa cobre (px): a altura dela mais a distância à borda onde gruda (o `top`
 * ou o `bottom` dela, que somam a área segura quando ela gruda depois dela).
 */
export function stickyCover(bar: HTMLElement | null, edge: StickyEdge = 'top'): number {
  if (!bar) return 0
  return bar.getBoundingClientRect().height + (parseFloat(getComputedStyle(bar)[edge]) || 0)
}

/**
 * O foco nunca fica atrás de uma barra presa (DESIGN.md, Layout). O `scroll-padding` do `<html>` na
 * borda dela acompanha a altura dela, com a folga, e o navegador o respeita ao rolar até o foco (o
 * Tab, o título que recebe o foco de um controle que sumiu) e até a âncora. A `SHELL_VAR` da borda diz
 * o mesmo ao CSS. Uma barra por borda; ao sair, ou com `active` falso, os dois voltam ao padrão.
 */
export function useStickyBar(ref: RefObject<HTMLElement | null>, edge: StickyEdge, active = true): void {
  useEffect(() => {
    const bar = ref.current
    if (!active || !bar) return
    const root = document.documentElement
    const update = () => {
      const cover = Math.ceil(stickyCover(bar, edge))
      root.style[SCROLL_PADDING[edge]] = `${cover + STICKY_GAP}px`
      root.style.setProperty(SHELL_VAR[edge], `${cover}px`)
    }
    update()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update)
    observer?.observe(bar)
    return () => {
      observer?.disconnect()
      root.style[SCROLL_PADDING[edge]] = ''
      root.style.removeProperty(SHELL_VAR[edge])
    }
  }, [ref, edge, active])
}
