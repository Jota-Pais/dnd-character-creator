import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { PENDING_TARGET } from '../creator/pendingTarget'
import { cx } from '../cx'
import { getOpener } from '../layers/pressedControl'
import { describeChoiceCounter, type ChoiceCounter } from './choiceCounter'

export interface CollapsibleChoiceProps {
  /** O que se escolhe ("Arquétipo Marcial"): o nome do botão que abre e fecha a seção. */
  title: string
  /** O que vem em cima do título, em maiúsculas pequenas: o nível que dá a escolha ("3º nível"). */
  meta?: string
  /** Quantas foram escolhidas e quantas a escolha pede: o estado ao lado do título. */
  counter: ChoiceCounter
  /**
   * Cheia, mas com uma marcada que não vale (a opção sem o pré-requisito, o estilo repetido): o estado
   * diz "trocar", e a seção não se fecha sozinha.
   */
  needsChange?: boolean
  /** O escolhido, embaixo do título ("Campeão"): é o que se lê com a seção fechada. */
  summary?: string
  headingLevel?: 3 | 4
  /**
   * O item que falta, para o "Resolver agora" da folha "Falta nesta etapa": marca o conteúdo, com a
   * seção aberta, ou o botão dela, fechada.
   */
  pendingTarget?: boolean
  /**
   * Com a seção aberta, quem marca o item que falta é o conteúdo, e não o painel inteiro: a seção com
   * mais de um grupo (o seletor e as opções embaixo dele) marca o exato. Fechada, a seção marca o
   * botão, como sempre.
   */
  pendingInside?: boolean
  /**
   * Falta, mas espera a vez: outra escolha da etapa vem antes. A etapa de um catálogo por espaço (os
   * rituais, os poderes) abre uma lista por vez: a que espera começa fechada, com o estado no botão, e
   * se abre quando deixa de esperar, se ainda faltar. O toque no botão a abre antes da vez.
   */
  queued?: boolean
  /** O grupo de escolha, sem título à vista (`label`): o título é o do botão. */
  children: ReactNode
  className?: string
}

/**
 * A escolha numa seção que abre e fecha (DESIGN.md, Escolha): as escolhas por nível do criador
 * ("3º nível · Arquétipo Marcial"), com o estado e o escolhido no botão. A que falta começa aberta (ou
 * fechada, se espera a vez: `queued`), e a feita, fechada. Completar a escolha, ou trocar a marcada de
 * uma já completa, fecha a seção, e o foco vai ao botão dela, porque a opção tocada sumiu; a que deixa
 * de estar completa se abre, e a que falta, quando chega a vez dela. O resto é do toque no botão.
 */
export function CollapsibleChoice({
  title,
  meta,
  counter,
  needsChange = false,
  summary,
  headingLevel = 3,
  pendingTarget = false,
  pendingInside = false,
  queued = false,
  children,
  className,
}: CollapsibleChoiceProps) {
  const id = useId()
  const header = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const status = describeChoiceCounter(counter, needsChange)
  const complete = status.state === 'done'
  const [open, setOpen] = useState(!complete && !queued)
  // A escolha que muda (completa, troca a marcada ou deixa de estar completa) decide se a seção abre; a
  // que falta e deixa de esperar a vez se abre. Passar a esperar não fecha: a seção pode estar em uso.
  const [seen, setSeen] = useState({ complete, summary, queued })
  if (seen.complete !== complete || seen.summary !== summary || seen.queued !== queued) {
    setSeen({ complete, summary, queued })
    if (seen.complete !== complete || seen.summary !== summary) setOpen(!complete)
    else if (seen.queued && !queued && !complete) setOpen(true)
  }

  // Fechada pelo toque numa opção, a seção leva o foco ao botão dela: a opção sumiu da tela. E também
  // quando o foco se perdeu: a troca confirmada num diálogo fecha a seção junto com ele, e o foco, que
  // voltaria à opção, não entra nela escondida.
  const mounted = useRef(false)
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    if (!complete) return
    const opener = getOpener()
    if (!opener || panel.current?.contains(opener)) header.current?.focus()
  }, [complete, summary])

  const Heading = `h${headingLevel}` as 'h3' | 'h4'
  const marks = (where: 'panel' | 'button') => pendingTarget && open === (where === 'panel') && !(where === 'panel' && pendingInside)
  const mark = (where: 'panel' | 'button') => (marks(where) ? { [PENDING_TARGET]: '' } : {})
  return (
    <section className={cx('grid gap-3 border-t border-line pt-3 font-sans', className)}>
      <Heading className="font-sans">
        <button
          ref={header}
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-painel`}
          onClick={() => setOpen(isOpen => !isOpen)}
          {...mark('button')}
          className="group flex min-h-11 w-full items-start gap-3 text-left"
        >
          {/* Os espaços entre as partes são do nome do botão: o leitor de tela não os tira do layout. */}
          <span className="grid min-w-0 flex-1 gap-0.5">
            {meta && <span className="text-eyebrow text-ink-faint uppercase">{meta}</span>}{' '}
            <span className="text-body font-semibold text-ink">{title}</span>{' '}
            {summary && <span className="text-small text-ink-muted">{summary}</span>}
          </span>{' '}
          <span
            data-state={status.state}
            className="text-meta font-semibold whitespace-nowrap text-warning tabular-nums data-[state=done]:text-success"
          >
            {status.text}
          </span>
          <ChevronDown
            aria-hidden
            size={18}
            strokeWidth={1.75}
            className="mt-0.5 shrink-0 text-ink-muted group-aria-expanded:rotate-180 motion-safe:transition-transform motion-safe:duration-150"
          />
        </button>
      </Heading>
      <div ref={panel} id={`${id}-painel`} hidden={!open} {...mark('panel')}>
        {children}
      </div>
    </section>
  )
}
