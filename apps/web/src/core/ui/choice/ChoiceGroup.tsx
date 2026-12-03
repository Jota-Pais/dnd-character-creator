import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import type { ChoiceKind } from './ChoiceMarker'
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
}

/** Quantas foram escolhidas e quantas a escolha pede. */
export interface ChoiceCounter {
  chosen: number
  total: number
}

export interface ChoiceGroupProps<T extends string> {
  title: ReactNode
  headingLevel?: 2 | 3 | 4
  /** O contador ao lado do título: "escolha 2" em `warning`, "feito" em `success`, e o excesso. */
  counter?: ChoiceCounter
  /** A linha embaixo do título ("Como Guerreiro, escolha 2 perícias"). */
  description?: ReactNode
  kind: ChoiceKind
  /** `list` para as opções de uma linha (`Option`), `picks` para as curtas (`Pick`). */
  layout?: 'list' | 'picks'
  items: readonly ChoiceItem<T>[]
  onToggle: (value: T) => void
  /** Ao montar, o foco vai à marcada (ou à primeira livre): é a volta do "Trocar" do `ChoiceFocus`. */
  autoFocus?: boolean
  /** O que vem depois das opções (a nota do que não aparece e por quê). */
  children?: ReactNode
  className?: string
}

const NEXT: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

function describeCounter({ chosen, total }: ChoiceCounter): { text: string; state: 'pending' | 'done' | 'over' } {
  if (chosen < total) return { text: `escolha ${total - chosen}`, state: 'pending' }
  if (chosen > total) return { text: `desmarque ${chosen - total}`, state: 'over' }
  return { text: 'feito', state: 'done' }
}

/**
 * O grupo de escolha (DESIGN.md, Escolha): o título, o contador e as opções, em lista ou em pílulas.
 * No de rádio, o Tab entra só na marcada (ou na primeira livre), e as setas marcam a vizinha livre,
 * dando a volta, como na WAI-ARIA. O motivo de cada bloqueio fica à vista.
 */
export function ChoiceGroup<T extends string>({
  title,
  headingLevel = 3,
  counter,
  description,
  kind,
  layout = 'list',
  items,
  onToggle,
  autoFocus = false,
  children,
  className,
}: ChoiceGroupProps<T>) {
  const id = useId()
  const buttons = useRef(new Map<T, HTMLButtonElement>())
  const Heading = `h${headingLevel}` as 'h2' | 'h3' | 'h4'
  const status = counter && describeCounter(counter)
  const tabStop = (items.find(item => item.checked) ?? items.find(item => !item.disabled) ?? items[0])?.value
  const focusOnMount = useRef(autoFocus ? tabStop : undefined)

  useEffect(() => {
    if (focusOnMount.current !== undefined) buttons.current.get(focusOnMount.current)?.focus()
  }, [])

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
      if (!next.checked) button?.click()
      return
    }
  }

  function register(value: T) {
    return (element: HTMLButtonElement | null) => {
      if (element) buttons.current.set(value, element)
      else buttons.current.delete(value)
    }
  }

  return (
    <section className={cx('grid gap-2.5 font-sans', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <Heading id={`${id}-titulo`} className="font-sans text-body font-semibold text-ink">
          {title}
        </Heading>
        {status && (
          <span
            id={`${id}-contador`}
            data-state={status.state}
            className="text-meta font-semibold whitespace-nowrap text-warning tabular-nums data-[state=done]:text-success"
          >
            {status.text}
          </span>
        )}
      </div>
      {description != null && (
        <p id={`${id}-descricao`} className="text-small text-ink-muted">
          {description}
        </p>
      )}
      <div
        role={kind === 'radio' ? 'radiogroup' : 'group'}
        aria-labelledby={`${id}-titulo`}
        aria-describedby={[status && `${id}-contador`, description != null && `${id}-descricao`].filter(Boolean).join(' ') || undefined}
        onKeyDown={move}
        className={layout === 'picks' ? 'flex flex-wrap gap-2' : 'grid gap-2'}
      >
        {items.map(item => {
          const tabIndex = kind === 'radio' ? (item.value === tabStop ? 0 : -1) : undefined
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
              aria-describedby={item.reason ? reasonId(item.reason) : undefined}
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
