import { useEffect, useRef, type ReactNode } from 'react'
import { trackPressedControls } from '../layers/pressedControl'
import { useStickyBar } from './stickyBars'

export interface AppShellProps {
  /** A barra do topo da tela: a `TopBar`, o `WizardHeader` ou os vitais do jogo. */
  header?: ReactNode
  /** A barra de baixo: o rodapé do criador, as abas do jogo no celular, o "Novo personagem". */
  footer?: ReactNode
  /** O conteúdo da tela, que vai no `<main>`: em geral, uma `Page`. */
  children: ReactNode
}

/** Há o que mostrar: `false` e `null` (o `{cond && <Barra />}` de quem usa) não abrem a faixa da barra. */
const present = (node: ReactNode) => node != null && node !== false

/**
 * A casca de toda tela (DESIGN.md, Casca): o fundo, a fonte e o texto do app, a barra do topo e a de
 * baixo presas, e o conteúdo no `<main>` entre elas, que ocupa a altura que sobra. O foco nunca fica
 * atrás das barras: o `scroll-padding` da página acompanha a altura delas (`useStickyBar`). E anota o
 * último controle tocado, para as camadas devolverem o foco a quem as abriu no Safari, onde o toque
 * não dá foco ao botão.
 *
 * A área segura é da casca: cada barra e a `Page` somam a do seu lado, e o body, com a casca na tela
 * (`data-app-shell`), não soma de novo (index.css). Sem a barra do topo, o `<main>` desce da barra de
 * status (`data-top-inset`).
 */
export function AppShell({ header, footer, children }: AppShellProps) {
  const headerRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLDivElement>(null)
  const hasHeader = present(header)
  const hasFooter = present(footer)
  useStickyBar(headerRef, 'top', hasHeader)
  useStickyBar(footerRef, 'bottom', hasFooter)
  useEffect(() => trackPressedControls(), [])

  // As barras já grudam sozinhas (a `TopBar`, o `WizardHeader`); aqui, a faixa delas gruda também,
  // para a medida ser a da faixa inteira, com a área segura que cada uma soma.
  return (
    <div data-app-shell="" className="flex min-h-dvh flex-col bg-canvas font-sans text-body text-ink">
      {hasHeader && (
        <div ref={headerRef} className="sticky top-0 z-20">
          {header}
        </div>
      )}
      <main
        data-top-inset={hasHeader ? undefined : ''}
        className="flex flex-1 flex-col data-top-inset:pt-[env(safe-area-inset-top)]"
      >
        {children}
      </main>
      {hasFooter && (
        <div ref={footerRef} className="sticky bottom-0 z-20">
          {footer}
        </div>
      )}
    </div>
  )
}
