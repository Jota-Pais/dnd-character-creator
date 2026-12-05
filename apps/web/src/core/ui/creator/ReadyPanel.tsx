import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Ornament } from '../content/Ornament'
import { SealIcon } from '../icons/SealIcon'

export interface ReadyPanelProps {
  /** O nome do personagem: o título da tela, em `display`. */
  name: string
  /** A linha do resumo: "Humano · Guerreiro · nível 1". */
  summary: string
  /**
   * O selo carimba ao montar: só na conclusão da ficha. Fora dela (a volta da impressão), e com o
   * movimento reduzido, ele já nasce no lugar.
   */
  stamp?: boolean
  /** Ao montar, o foco vai ao título: o "Concluir ficha" que levou até aqui sumiu com a troca de tela. */
  autoFocus?: boolean
  /** O título é o h1 da tela; no catálogo, ele fica abaixo do título da seção. */
  headingLevel?: 1 | 2 | 3
  /** As ações, embaixo: "Jogar", "Imprimir" e "Ajustar", "Voltar aos personagens". */
  children: ReactNode
}

/** O aparelho pede menos movimento: o selo não carimba, nem pelo estado. */
function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/**
 * A ficha pronta (DESIGN.md, Ficha pronta): o selo, "Ficha pronta", o nome, o ornamento, o resumo e as
 * ações, no meio da tela. O selo carimba uma vez (DESIGN.md, Motion), o único momento animado da
 * criação, e dá para pular: qualquer toque ou tecla o assenta na hora, e as ações valem durante o
 * carimbo. O estado sai em `data-stamp` (`stamping` ou `still`), e a animação só corre com
 * `prefers-reduced-motion: no-preference`.
 */
export function ReadyPanel({ name, summary, stamp = false, autoFocus = false, headingLevel = 1, children }: ReadyPanelProps) {
  const title = useRef<HTMLHeadingElement>(null)
  const focusOnMount = useRef(autoFocus)
  const [stamping, setStamping] = useState(() => stamp && !prefersReducedMotion())
  const Heading = `h${headingLevel}` as 'h1' | 'h2' | 'h3'

  useEffect(() => {
    if (focusOnMount.current) title.current?.focus()
  }, [])

  useEffect(() => {
    if (!stamping) return
    const settle = () => setStamping(false)
    document.addEventListener('pointerdown', settle, true)
    document.addEventListener('keydown', settle, true)
    return () => {
      document.removeEventListener('pointerdown', settle, true)
      document.removeEventListener('keydown', settle, true)
    }
  }, [stamping])

  return (
    <div
      className={
        'grid w-full flex-1 content-center justify-items-center gap-4 pt-8 text-center font-sans ' +
        'pr-[max(1.5rem,env(safe-area-inset-right))] pb-[max(2rem,env(safe-area-inset-bottom))] pl-[max(1.5rem,env(safe-area-inset-left))]'
      }
    >
      <div
        data-stamp={stamping ? 'stamping' : 'still'}
        onAnimationEnd={() => setStamping(false)}
        className="text-accent motion-safe:data-[stamp=stamping]:animate-stamp"
      >
        <SealIcon />
      </div>
      <p className="text-eyebrow text-ink-faint uppercase">Ficha pronta</p>
      <Heading ref={title} tabIndex={-1} className="font-title text-display font-semibold text-balance text-ink">
        {name}
      </Heading>
      <Ornament />
      <p className="text-lead text-ink-muted">{summary}</p>
      <div className="grid w-full max-w-80 gap-2">{children}</div>
    </div>
  )
}
