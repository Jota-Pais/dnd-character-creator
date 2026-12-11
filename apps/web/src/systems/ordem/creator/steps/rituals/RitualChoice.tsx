import { BookOpen } from 'lucide-react'
import type { OrdemElement } from '@rpg/rules/systems/ordem/types/ritual'
import { IconButton } from '../../../../../core/ui/actions/IconButton'
import type { ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import { ChoiceGroup, type ChoiceItem } from '../../../../../core/ui/choice/ChoiceGroup'
import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import { SearchPicker, type SearchTexts } from '../../../../../core/ui/creator/SearchPicker'
import type { StepOption } from '../../../../../core/ui/creator/stepOption'
import { ElementLabel } from '../common/ElementLabel'
import { RitualLine } from './RitualLine'
import type { ElementChoiceView, RitualOption, RitualSlotView } from './ritualSlots'

const SEARCH_TEXTS: SearchTexts = {
  label: 'Buscar ritual',
  hint: 'Pelo nome, pelo círculo ("2º círculo") ou pelo elemento ("Sangue").',
  found: count => (count === 0 ? 'Nenhum ritual encontrado.' : count === 1 ? '1 ritual encontrado.' : `${count} rituais encontrados.`),
  more: count => `${count === 1 ? 'Mais 1 ritual' : `Mais ${count} rituais`}: busque pelo nome, pelo círculo ou pelo elemento.`,
}

/** A partir de quantas a lista ganha a busca, como as magias do D&D. */
const SEARCH_FROM = 13
/** Quantas a lista longa mostra sem busca: os 26 de 1º círculo cabem inteiros. */
const SHOWN = 30

/** Abre a folha com o texto do ritual, sem marcar nada. */
export type ReadRitual = (ritualId: string, element: OrdemElement | null) => void

/**
 * As opções para o grupo: a linha com o círculo, o elemento e o custo; embaixo, o que o ritual faz (a
 * primeira frase do livro) e, com a Ajuda, a DT; ao lado, fora do botão que marca, o "Ler".
 */
function toItems(options: readonly RitualOption[], shown: readonly StepOption[], onRead: ReadRitual): ChoiceItem<string>[] {
  const byValue = new Map(options.map(option => [option.value, option]))
  return shown.map(item => {
    const option = byValue.get(item.value)
    const ritual = option?.ritual
    // O elemento da instância marcada vai à folha: o Amaldiçoar Arma de Sangue custa e resiste como de Sangue.
    const element = option && ritual && ritual.elements.length > 1 && option.elements.length === 1 ? option.elements[0] : null
    return {
      value: item.value,
      name: item.name,
      line: ritual && option ? <RitualLine circle={ritual.circle} elements={option.elements} cost={option.cost} /> : item.line,
      extra:
        item.note || option?.dt ? (
          <span className="grid justify-items-start gap-1">
            {item.note && <span className="line-clamp-2 text-meta text-ink-faint">{item.note}</span>}{' '}
            {option?.dt && <span className="text-small font-medium text-accent">{option.dt}</span>}
          </span>
        ) : undefined,
      checked: item.checked,
      disabled: item.disabled,
      reason: item.reason,
      end: ritual ? (
        <IconButton label={`Ler ${ritual.name}`} aria-haspopup="dialog" onClick={() => onRead(ritual.id, element)}>
          <BookOpen size={22} strokeWidth={1.75} />
        </IconButton>
      ) : undefined,
    }
  })
}

export interface RitualOptionsProps {
  label: string
  options: readonly RitualOption[]
  /** O que a lista não mostra e por quê, embaixo do nome do grupo. */
  description?: string
  onPick: (ritualId: string) => void
  onRead: ReadRitual
}

/** A lista de um espaço: com a busca quando é longa, sem ela quando cabe na tela. Marcar é o toque. */
export function RitualOptions({ label, options, description, onPick, onRead }: RitualOptionsProps) {
  const shared = { label, description, kind: 'radio' as const, activation: 'manual' as const }
  if (options.length >= SEARCH_FROM) {
    return (
      <SearchPicker {...shared} options={options} onToggle={onPick} texts={SEARCH_TEXTS} limit={SHOWN} toItems={shown => toItems(options, shown, onRead)} />
    )
  }
  return <ChoiceGroup {...shared} layout="list" items={toItems(options, options, onRead)} onToggle={onPick} />
}

/** O elemento do ritual de mais de um, em pílulas, com o ícone de cada um. */
export function ElementChoice({
  choice,
  onPick,
  autoFocus = false,
  headingLevel = 5,
  counter,
  needsChange,
}: {
  choice: ElementChoiceView
  onPick: (element: OrdemElement) => void
  autoFocus?: boolean
  headingLevel?: 4 | 5
  /** O contador, quando a escolha vem fora de um espaço que já o tem (o elemento do ritual da trilha). */
  counter?: ChoiceCounter
  needsChange?: boolean
}) {
  return (
    <ChoiceGroup
      title={choice.label}
      headingLevel={headingLevel}
      counter={counter}
      needsChange={needsChange}
      description={choice.description}
      kind="radio"
      layout="picks"
      activation="manual"
      autoFocus={autoFocus}
      items={choice.picks.map(pick => ({ ...pick, name: <ElementLabel element={pick.value} /> }))}
      onToggle={onPick}
    />
  )
}

export interface RitualChoiceProps {
  slot: RitualSlotView
  /** O espaço é o primeiro do que falta na etapa. */
  pendingTarget: boolean
  /** Outro espaço que falta vem antes: este espera a vez, fechado (a lista abre uma por vez). */
  queued: boolean
  onPick: (slot: RitualSlotView, ritualId: string) => void
  onElement: (slot: RitualSlotView, element: OrdemElement) => void
  onRead: ReadRitual
  /** O elemento entra com o foco: é a resposta ao toque que marcou o Amaldiçoar Arma. */
  focusElement: boolean
}

/**
 * Um espaço de ritual numa seção que abre e fecha (DESIGN.md, Escolha), com o estado e, fechada, o
 * escolhido. No ritual de mais de um elemento, a escolha do elemento vem em cima da lista: é ela que
 * falta, e o "Resolver agora" cai nela.
 */
export function RitualChoice({ slot, pendingTarget, queued, onPick, onElement, onRead, focusElement }: RitualChoiceProps) {
  return (
    <CollapsibleChoice
      title={slot.title}
      meta={slot.meta}
      headingLevel={4}
      counter={slot.counter}
      needsChange={slot.needsChange}
      summary={slot.summary}
      pendingTarget={pendingTarget}
      queued={queued}
    >
      <div className="grid gap-4">
        {slot.element && <ElementChoice choice={slot.element} onPick={element => onElement(slot, element)} autoFocus={focusElement} />}
        <RitualOptions
          label={slot.label}
          options={slot.options}
          description={slot.hidden ?? undefined}
          onPick={ritualId => onPick(slot, ritualId)}
          onRead={onRead}
        />
      </div>
    </CollapsibleChoice>
  )
}
