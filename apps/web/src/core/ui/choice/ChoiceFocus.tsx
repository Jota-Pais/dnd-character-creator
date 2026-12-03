import { useEffect, useRef, type ReactNode } from 'react'
import { LinkButton } from '../actions/LinkButton'
import { cx } from '../cx'

export interface ChoiceFocusProps {
  /** O nome do escolhido, como título. */
  name: ReactNode
  /** O "Trocar" com o que se troca: "Trocar de classe". */
  changeLabel: string
  /** Volta à lista; a lista abre com o foco no escolhido (`ChoiceGroup` com `autoFocus`). */
  onChange: () => void
  headingLevel?: 2 | 3
  /** Ao montar, o foco vai ao título: a lista em que se escolheu sumiu, e o foco não fica no body. */
  autoFocus?: boolean
  /** O que o escolhido dá (o "Você ganha", as características). */
  children?: ReactNode
  className?: string
}

/**
 * Escolheu, vê só o escolhido (DESIGN.md, Escolha): o nome como título e o "Trocar", que volta à
 * lista. O título recebe o foco por código (`tabIndex={-1}`), com o anel à vista.
 */
export function ChoiceFocus({ name, changeLabel, onChange, headingLevel = 2, autoFocus = false, children, className }: ChoiceFocusProps) {
  const title = useRef<HTMLHeadingElement>(null)
  const focusOnMount = useRef(autoFocus)
  const Heading = `h${headingLevel}` as 'h2' | 'h3'

  useEffect(() => {
    if (focusOnMount.current) title.current?.focus()
  }, [])

  return (
    <div className={cx('grid gap-4', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Heading ref={title} tabIndex={-1} className="font-title text-title font-semibold text-balance text-ink">
          {name}
        </Heading>
        <LinkButton onClick={onChange} className="shrink-0">
          {changeLabel}
        </LinkButton>
      </div>
      {children}
    </div>
  )
}
