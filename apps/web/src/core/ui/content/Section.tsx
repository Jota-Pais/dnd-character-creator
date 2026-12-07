import type { ReactNode, Ref } from 'react'
import { cx } from '../cx'

export interface SectionProps {
  title: ReactNode
  /**
   * Faz da seção o destino de um atalho (o chip do topo do jogo leva a ela): o título recebe o foco
   * ao chegar.
   */
  id?: string
  /** O título recebe o foco quando o controle da seção some com a própria ação. */
  headingRef?: Ref<HTMLHeadingElement>
  /** O controle da seção, à direita do título: "Novo turno", "Nova sessão". */
  action?: ReactNode
  /** O nível do título: 2 nas abas do jogo (o 1 é o nome no topo), mais fundo dentro de outro bloco. */
  level?: 2 | 3 | 4
  children: ReactNode
  className?: string
}

/**
 * Um bloco de uma aba ou de uma página (DESIGN.md, Conteúdo): o título em maiúsculas pequenas (o
 * `eyebrow` do protótipo: "FAVORITOS", "CONDIÇÕES"), o controle da seção ao lado e o conteúdo
 * embaixo. O título é um cabeçalho de verdade, para o leitor de tela andar pelas seções.
 *
 * Com `id` ou `headingRef`, o título sai do Tab (`tabIndex={-1}`) e pode receber o foco pelo código,
 * com o anel de foco do tema, sem `outline-none`.
 */
export function Section({ title, id, headingRef, action, level = 2, children, className }: SectionProps) {
  const Heading = `h${level}` as const
  return (
    <section id={id} className={cx('grid gap-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <Heading
          ref={headingRef}
          tabIndex={id || headingRef ? -1 : undefined}
          className="font-sans text-eyebrow uppercase text-ink-faint"
        >
          {title}
        </Heading>
        {action}
      </div>
      {children}
    </section>
  )
}
