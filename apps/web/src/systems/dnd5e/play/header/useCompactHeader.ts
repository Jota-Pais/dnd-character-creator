import { useEffect, useRef, useState, type RefObject } from 'react'

/** Abaixo desta rolagem (px), o topo volta inteiro. */
export const EXPAND_BELOW = 8

/** Folga (px) além do que some: encolher nunca leva a rolagem de volta para baixo do `EXPAND_BELOW`. */
export const COMPACT_MARGIN = 24

/**
 * O topo do jogo encolhe ao rolar a página e volta inteiro perto do começo dela (DESIGN.md, Jogo).
 * Encolher tira da página a altura do que some (`hiding`, os números), e o navegador pode puxar a
 * rolagem junto (a ancoragem): por isso só encolhe com a rolagem acima dessa altura mais a folga, e
 * só volta abaixo de `EXPAND_BELOW` — sem tremer entre os dois. Com o foco dentro do que some, não
 * encolhe: o controle focado não some debaixo do teclado. Sem layout (o jsdom), nada some.
 */
export function useCompactHeader(hiding: RefObject<HTMLElement | null>): boolean {
  const [compact, setCompact] = useState(false)
  const compactRef = useRef(false)

  useEffect(() => {
    function update() {
      const y = window.scrollY
      if (compactRef.current) {
        if (y >= EXPAND_BELOW) return
        compactRef.current = false
        setCompact(false)
        return
      }
      const part = hiding.current
      const height = part?.getBoundingClientRect().height ?? 0
      if (!part || height === 0 || y <= height + COMPACT_MARGIN) return
      if (document.activeElement instanceof Node && part.contains(document.activeElement)) return
      compactRef.current = true
      setCompact(true)
    }
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [hiding])

  return compact
}
