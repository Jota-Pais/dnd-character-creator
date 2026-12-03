import type { ReactNode } from 'react'

/**
 * O jargão com a explicação ao lado (DESIGN.md, Conteúdo): "CA — quão difícil é te acertar". A
 * explicação vem de quem usa, do glossário do sistema (o `glossary.ts` do D&D), e fica sempre à vista:
 * nunca só ao passar o mouse.
 */
export function Term({ children, definition }: { children: ReactNode; definition: ReactNode }) {
  return (
    <span className="font-sans">
      <dfn className="font-semibold not-italic">{children}</dfn>
      <span className="text-ink-muted"> — {definition}</span>
    </span>
  )
}
