import type { ReactNode } from 'react'
import { LinkButton } from '../actions/LinkButton'

export interface ReviewSectionProps {
  /** O nome da etapa ("Classe", "Perícias e idiomas"). */
  title: string
  /** O resumo do que foi escolhido. Sem nada escolhido, a seção vem só com o que falta. */
  children?: ReactNode
  /** "Alterar": leva à etapa, e o rodapé dela passa a dizer "Voltar à Revisão". */
  onChange: () => void
  /**
   * O que falta na etapa ("Falta: escolher 2 perícias da classe Guerreiro."): uma linha em `warning`
   * embaixo do resumo, e a seção ganha `data-pending`. Só ela vem em laranja: o escolhido não é aviso.
   */
  missing?: ReactNode
  /**
   * O que vem embaixo do resumo, dentro da seção: o aviso que não trava (`Note`) e o resto da seção
   * longa, fechado num `Disclosure`. O resumo é um parágrafo; o que não cabe nele vem aqui.
   */
  details?: ReactNode
  headingLevel?: 2 | 3 | 4
}

/**
 * Uma seção da Revisão (DESIGN.md, Criador), no modelo "conferir respostas": o título, o resumo,
 * o que falta e "Alterar". O "Alterar" diz ao leitor de tela o que altera ("Alterar Classe"). Vai num
 * `Card list`, uma seção embaixo da outra, separadas por uma linha.
 */
export function ReviewSection({ title, children, onChange, missing, details, headingLevel = 3 }: ReviewSectionProps) {
  const Heading = `h${headingLevel}` as 'h2' | 'h3' | 'h4'
  const pending = missing != null && missing !== false && missing !== ''
  return (
    <div data-pending={pending || undefined} className="grid gap-0.5 border-b border-line py-2.5 font-sans last:border-b-0">
      <div className="flex items-center justify-between gap-3">
        <Heading className="min-w-0 font-sans text-button font-semibold text-ink">{title}</Heading>
        <LinkButton onClick={onChange} className="shrink-0">
          Alterar <span className="sr-only">{title}</span>
        </LinkButton>
      </div>
      {children != null && children !== false && children !== '' && <p className="text-small text-ink-muted">{children}</p>}
      {pending && <p className="text-small text-warning">{missing}</p>}
      {details}
    </div>
  )
}
