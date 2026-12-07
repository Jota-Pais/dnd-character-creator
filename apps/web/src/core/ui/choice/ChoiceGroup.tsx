import { useEffect, useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import type { ChoiceKind } from './ChoiceMarker'
import { describeChoiceCounter, type ChoiceCounter } from './choiceCounter'
import { Option } from './Option'
import { Pick } from './Pick'

/** Uma opção do grupo. `line` e `extra` só aparecem na lista; no `Pick`, vale só o nome. */
export interface ChoiceItem<T extends string> {
  value: T
  name: ReactNode
  line?: ReactNode
  extra?: ReactNode
  checked: boolean
  /** Bloqueada (o limite, a outra fonte, o pré-requisito), com o motivo em `reason`. */
  disabled?: boolean
  /** O motivo, à vista: embaixo da opção, na lista; numa linha só por motivo, embaixo das pílulas. */
  reason?: string
  suggested?: boolean
  /** O que fica ao lado da opção, fora do botão (o "Ler" de cada magia). Só na lista: a pílula não tem. */
  end?: ReactNode
}

export type { ChoiceCounter } from './choiceCounter'

/**
 * O nome do grupo: o título à vista ou, quando quem está em cima já diz o que se escolhe (o
 * `StepIntro` da etapa, o botão da seção que abre), só o nome para o leitor de tela.
 */
type ChoiceGroupName =
  | {
      /** O título à vista, com o contador ao lado. */
      title: ReactNode
      label?: undefined
    }
  | {
      title?: undefined
      /** Sem título à vista: o nome do grupo para o leitor de tela ("Classes"). */
      label: string
    }

interface ChoiceGroupBaseProps<T extends string> {
  headingLevel?: 2 | 3 | 4 | 5
  /**
   * O contador ao lado do título: "escolha 2" em `warning`, "feito" em `success`, e o excesso. Sem
   * título à vista (`label`), ele não aparece e serve só ao limite: quem está em cima (o botão da
   * seção que abre) já diz o estado, e a mesma conta não se repete na tela.
   */
  counter?: ChoiceCounter
  /** Cheia, mas com uma marcada que não vale (o estilo repetido): o contador diz "trocar". */
  needsChange?: boolean
  /** A linha embaixo do título ("Como Guerreiro, escolha 2 perícias"). */
  description?: ReactNode
  /** A faixa da Ajuda ligada (o `Callout` de tom `help`), entre o título e as opções, como no protótipo. */
  help?: ReactNode
  /** O que filtra as opções (a busca da lista longa), logo antes delas. */
  toolbar?: ReactNode
  kind: ChoiceKind
  /** `list` para as opções de uma linha (`Option`), `picks` para as curtas (`Pick`). */
  layout?: 'list' | 'picks'
  items: readonly ChoiceItem<T>[]
  onToggle: (value: T) => void
  /**
   * O que as setas fazem no grupo de rádio. `auto`, o padrão, é o da WAI-ARIA: a seta marca a
   * vizinha. `manual`: a seta só leva o foco, e quem marca é o toque, o Enter ou o Espaço. É para o
   * grupo em que marcar muda a tela (o catálogo que vira o escolhido, a seção que fecha ao se
   * completar): a seta não pode trocar a tela a cada passo (WCAG 3.2.2).
   */
  activation?: 'auto' | 'manual'
  /**
   * Na escolha de caixa com contador: cheia a escolha, as livres se bloqueiam com este motivo ("Já
   * são 2: desmarque uma para trocar."), numa linha só, embaixo do título, ligada a cada uma. Sem
   * ele, quem usa decide o bloqueio de cada opção.
   */
  limitReason?: string
  /** Ao montar, o foco vai à marcada (ou à primeira livre): é a volta do "Trocar" do `ChoiceFocus`. */
  autoFocus?: boolean
  /** O que vem depois das opções (a nota do que não aparece e por quê). */
  children?: ReactNode
  className?: string
}

export type ChoiceGroupProps<T extends string> = ChoiceGroupBaseProps<T> & ChoiceGroupName

const NEXT: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/**
 * O grupo de escolha (DESIGN.md, Escolha): o título, o contador e as opções, em lista ou em pílulas.
 * No de rádio, o Tab entra só na marcada (ou na primeira livre), e as setas marcam a vizinha livre,
 * dando a volta, como na WAI-ARIA (ou só levam o foco, com `activation="manual"`). O motivo de cada
 * bloqueio fica à vista.
 */
export function ChoiceGroup<T extends string>({
  title,
  label,
  headingLevel = 3,
  counter,
  needsChange = false,
  description,
  help,
  toolbar,
  kind,
  layout = 'list',
  items: given,
  onToggle,
  activation = 'auto',
  limitReason,
  autoFocus = false,
  children,
  className,
}: ChoiceGroupProps<T>) {
  const id = useId()
  const buttons = useRef(new Map<T, HTMLButtonElement>())
  const Heading = `h${headingLevel}` as 'h2' | 'h3' | 'h4' | 'h5'
  const status = counter && title != null ? describeChoiceCounter(counter, needsChange) : undefined
  // Cheia a escolha de caixa, as livres ficam bloqueadas pelo motivo do limite.
  const full = limitReason != null && kind === 'checkbox' && counter != null && counter.chosen >= counter.total
  const atLimit = (item: ChoiceItem<T>) => full && !item.checked && !item.disabled
  const items = given.map(item => (atLimit(item) ? { ...item, disabled: true } : item))
  const limitId = full && given.some(atLimit) ? `${id}-limite` : undefined
  const tabStop = (items.find(item => item.checked) ?? items.find(item => !item.disabled) ?? items[0])?.value
  const focusOnMount = useRef(autoFocus ? tabStop : undefined)
  // As opções da última pintura, e a que saiu com o foco nela, com a posição: a que some com o
  // próprio toque (a marcada que não valia, desmarcada, sai da lista) passa o foco à que entrou no
  // lugar, e ele não cai no body.
  const painted = useRef<readonly T[]>([])
  const left = useRef<{ value: T; index: number } | null>(null)

  useEffect(() => {
    if (focusOnMount.current !== undefined) buttons.current.get(focusOnMount.current)?.focus()
  }, [])

  useLayoutEffect(() => {
    const gone = left.current
    left.current = null
    painted.current = items.map(item => item.value)
    if (!gone || items.some(item => item.value === gone.value)) return
    // Quem tirou a opção já levou o foco a outro lugar: fica onde está.
    if (document.activeElement !== null && document.activeElement !== document.body) return
    const next = items[Math.min(gone.index, items.length - 1)]
    if (next) buttons.current.get(next.value)?.focus()
  })

  // As pílulas bloqueadas pelo mesmo motivo dividem uma linha só.
  const reasons = layout === 'picks' ? [...new Set(items.flatMap(item => (item.reason ? [item.reason] : [])))] : []
  const reasonId = (reason: string) => `${id}-motivo-${reasons.indexOf(reason)}`

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const step = NEXT[event.key]
    if (kind !== 'radio' || !step) return
    const index = items.findIndex(item => buttons.current.get(item.value) === event.target)
    if (index === -1) return
    event.preventDefault()
    for (let offset = 1; offset <= items.length; offset++) {
      const next = items[(((index + step * offset) % items.length) + items.length) % items.length]
      if (next.disabled) continue
      const button = buttons.current.get(next.value)
      button?.focus()
      // O clique marca e acende o marcador, como o toque.
      if (activation === 'auto' && !next.checked) button?.click()
      return
    }
  }

  function register(value: T) {
    return (element: HTMLButtonElement | null) => {
      if (element) {
        buttons.current.set(value, element)
        return
      }
      // O React solta a referência antes de tirar o botão da página: com o foco nele, anota de onde.
      if (buttons.current.get(value) === document.activeElement) left.current = { value, index: painted.current.indexOf(value) }
      buttons.current.delete(value)
    }
  }

  return (
    <section className={cx('grid gap-2.5 font-sans', className)}>
      {title != null && (
        <div className="flex items-baseline justify-between gap-2">
          <Heading id={`${id}-titulo`} className="font-sans text-body font-semibold text-ink">
            {title}
          </Heading>
          {status && (
            <span
              id={`${id}-contador`}
              data-state={status.state}
              className="ml-auto text-meta font-semibold whitespace-nowrap text-warning tabular-nums data-[state=done]:text-success"
            >
              {status.text}
            </span>
          )}
        </div>
      )}
      {description != null && (
        <p id={`${id}-descricao`} className="text-small text-ink-muted">
          {description}
        </p>
      )}
      {help}
      {limitId && (
        <p id={limitId} className="text-meta text-ink-muted">
          {limitReason}
        </p>
      )}
      {toolbar}
      <div
        role={kind === 'radio' ? 'radiogroup' : 'group'}
        aria-labelledby={title != null ? `${id}-titulo` : undefined}
        aria-label={title == null ? label : undefined}
        aria-describedby={[status && `${id}-contador`, description != null && `${id}-descricao`].filter(Boolean).join(' ') || undefined}
        onKeyDown={move}
        className={layout === 'picks' ? 'flex flex-wrap gap-2' : 'grid gap-2'}
      >
        {items.map((item, index) => {
          const tabIndex = kind === 'radio' ? (item.value === tabStop ? 0 : -1) : undefined
          const limited = limitId && atLimit(given[index]) ? limitId : undefined
          return layout === 'picks' ? (
            <Pick
              key={item.value}
              kind={kind}
              checked={item.checked}
              onToggle={() => onToggle(item.value)}
              disabled={item.disabled}
              suggested={item.suggested}
              tabIndex={tabIndex}
              buttonRef={register(item.value)}
              aria-describedby={item.reason ? reasonId(item.reason) : limited}
            >
              {item.name}
            </Pick>
          ) : (
            <Option
              key={item.value}
              kind={kind}
              checked={item.checked}
              onToggle={() => onToggle(item.value)}
              name={item.name}
              line={item.line}
              extra={item.extra}
              disabled={item.disabled}
              reason={item.reason}
              describedBy={limited}
              end={item.end}
              suggested={item.suggested}
              tabIndex={tabIndex}
              buttonRef={register(item.value)}
            />
          )
        })}
      </div>
      {reasons.length > 0 && (
        <ul className="grid gap-1 text-meta text-ink-muted">
          {reasons.map(reason => (
            <li key={reason} id={reasonId(reason)}>
              {reason}
            </li>
          ))}
        </ul>
      )}
      {children}
    </section>
  )
}
