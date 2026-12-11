import { useContext, type ReactNode, type Ref } from 'react'
import { cx } from '../cx'
import { SectionNestingContext } from './sectionNesting'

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
 *
 * O título da seção é o `section` (13 px). Dentro de outro `Section`, o bloco é uma subseção, e o
 * título fica um pouco menor, no `eyebrow` (12 px, com `data-nested`), qualquer que seja o nível
 * do cabeçalho.
 */
export function Section({ title, id, headingRef, action, level = 2, children, className }: SectionProps) {
  const Heading = `h${level}` as const
  const nested = useContext(SectionNestingContext)
  return (
    <section id={id} className={cx('grid gap-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <Heading
          ref={headingRef}
          tabIndex={id || headingRef ? -1 : undefined}
          data-nested={nested ? '' : undefined}
          className={cx('font-sans uppercase text-ink-faint', nested ? 'text-eyebrow' : 'text-section')}
        >
          {title}
        </Heading>
        {action}
      </div>
      <SectionNestingContext.Provider value={true}>{children}</SectionNestingContext.Provider>
    </section>
  )
}
