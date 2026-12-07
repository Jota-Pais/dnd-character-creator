import { useMemo } from 'react'
import { countLabel, joinPt, pluralize } from '@rpg/rules/core/utils/text'
import type { AttributeId } from '@rpg/rules/systems/ordem/types/attribute'
import { EMPTY_DRAFT, type OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { ATTRIBUTES, ATTRIBUTE_MAX, ATTRIBUTE_MIN, ATTRIBUTE_POINTS_TOTAL, getAttributeSum } from '@rpg/rules/systems/ordem/utils/attributeUtils'
import { getAreaPending } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { getReachedAttributeIncreaseSlots } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import type { LimitReasons } from '../../../../../core/ui/creator/scoreTable'
import { useOrdemStore } from '../../../stores/characterStore'
import { ATTRIBUTES_HELP, getAttributeHelp, type AttributeHelp } from './attributeHelp'
import { getAttributesAtNex } from './attributesAtNex'
import { getFirstOpenIncrease, getIncreasesView, type IncreasesView } from './increasesView'

/** A linha embaixo de um atributo: por que o "−" ou o "+" se apagou, ou o valor que não vale. */
export interface AttributeNote {
  text: string
  tone: 'reason' | 'problem'
}

export interface AttributeRowView {
  id: AttributeId
  name: string
  /** O valor da criação, o do "−" e do "+". */
  value: number
  min: number
  max: number
  /** O valor no NEX da ficha, com os aumentos alcançados. */
  final: number
  note: AttributeNote | null
  /** O motivo de cada botão apagado, dito com ele: a linha embaixo (`note`) ou o que sobra dos pontos. */
  reasons: LimitReasons
  help: AttributeHelp | null
}

/** O item do "Resolver agora": a tabela, ou o aumento sem escolha (a posição dele). */
export type AttributesTarget = 'table' | number

export interface AttributesStepView {
  lead: string
  /** A faixa da Ajuda ligada; null com ela desligada. */
  help: string | null
  rows: AttributeRowView[]
  /** O que sobra dos pontos, dito a cada mudança. */
  budget: string
  /** A coluna Final: com um aumento alcançado, o valor muda. */
  showFinal: boolean
  increases: IncreasesView | null
  pendingTarget: AttributesTarget | null
}

const START = EMPTY_DRAFT.attributes.agility
const FREE_POINTS = ATTRIBUTE_POINTS_TOTAL - getAttributeSum(EMPTY_DRAFT.attributes)

const LEAD =
  `Todos começam em ${START}, e você tem ${countLabel(FREE_POINTS, 'ponto', 'pontos')} para distribuir, sem passar de ${ATTRIBUTE_MAX}. ` +
  `Um deles pode ficar em ${ATTRIBUTE_MIN} e dar mais ${countLabel(START - ATTRIBUTE_MIN, 'ponto', 'pontos')}.`

/** A regra de que só um fica em 0, com quem já está nele. */
function zeroRule(others: readonly string[], verb: 'também' | 'já'): string {
  return `Só um atributo pode ficar em ${ATTRIBUTE_MIN}, e ${joinPt(others)} ${verb} ${pluralize(others.length, 'está', 'estão')}.`
}

function describeNote(value: number, min: number, max: number, othersAtZero: readonly string[]): AttributeNote | null {
  if (value > ATTRIBUTE_MAX) return { text: `Passou de ${ATTRIBUTE_MAX}, o máximo na criação: diminua.`, tone: 'problem' }
  if (value < ATTRIBUTE_MIN) return { text: `Abaixo de ${ATTRIBUTE_MIN}, o mínimo: aumente.`, tone: 'problem' }
  if (value === ATTRIBUTE_MIN && othersAtZero.length > 0) return { text: zeroRule(othersAtZero, 'também'), tone: 'problem' }
  if (value <= min) {
    if (value === ATTRIBUTE_MIN) return { text: `${ATTRIBUTE_MIN} é o mínimo.`, tone: 'reason' }
    if (othersAtZero.length > 0) return { text: zeroRule(othersAtZero, 'já'), tone: 'reason' }
  }
  // O "+" apagado por falta de pontos não ganha linha: o que sobra, em cima da tabela, já diz.
  if (value >= max && value === ATTRIBUTE_MAX) return { text: `${ATTRIBUTE_MAX} é o máximo na criação.`, tone: 'reason' }
  return null
}

function describeRows(draft: OrdemCharacterDraft, help: boolean): AttributeRowView[] {
  const base = draft.attributes
  const remaining = ATTRIBUTE_POINTS_TOTAL - getAttributeSum(base)
  const atNex = getAttributesAtNex(draft)
  return ATTRIBUTES.map(attribute => {
    const value = base[attribute.id]
    const othersAtZero = ATTRIBUTES.filter(other => other.id !== attribute.id && base[other.id] === ATTRIBUTE_MIN).map(other => other.name)
    // Com outro em 0, este não desce até lá; e o "+" vai até o máximo ou até onde os pontos pagam.
    const min = othersAtZero.length > 0 ? ATTRIBUTE_MIN + 1 : ATTRIBUTE_MIN
    const max = Math.min(ATTRIBUTE_MAX, value + Math.max(0, remaining))
    return {
      id: attribute.id,
      name: attribute.name,
      value,
      min,
      max,
      final: atNex[attribute.id],
      note: describeNote(value, min, max, othersAtZero),
      reasons: {
        // O "−" para no mínimo, ou no 1 com outro em 0: a linha embaixo sempre diz qual.
        decrease: value <= min ? 'note' : null,
        // O "+" para no máximo, com a linha, ou onde os pontos acabam, com o que sobra em cima.
        increase: value >= max ? (value >= ATTRIBUTE_MAX ? 'note' : 'budget') : null,
      },
      help: help ? getAttributeHelp(draft, attribute.id, atNex) : null,
    }
  })
}

function describeBudget(remaining: number): string {
  if (remaining > 0) return `${pluralize(remaining, 'Sobra', 'Sobram')} ${countLabel(remaining, 'ponto', 'pontos')}.`
  if (remaining === 0) return 'Todos os pontos distribuídos. Para subir um atributo, tire de outro.'
  return `Passou ${countLabel(-remaining, 'ponto', 'pontos')} do total: tire de algum atributo.`
}

/** O primeiro item que falta, na ordem do motor: os valores, depois os aumentos. */
function findPendingTarget(draft: OrdemCharacterDraft): AttributesTarget | null {
  if (getAreaPending(draft, 'attributes').length > 0) return 'table'
  return getFirstOpenIncrease(draft)
}

/**
 * A etapa Atributos do criador novo: os cinco atributos com o "−" e o "+" (todos começam em 1, com 4
 * pontos, até 3, e um em 0 dá mais um ponto), o que sobra, o motivo de cada botão apagado e, com o NEX,
 * os aumentos de atributo e o valor final.
 */
export function getAttributesStepView(draft: OrdemCharacterDraft, help: boolean): AttributesStepView {
  return {
    lead: LEAD,
    help: help ? ATTRIBUTES_HELP : null,
    rows: describeRows(draft, help),
    budget: describeBudget(ATTRIBUTE_POINTS_TOTAL - getAttributeSum(draft.attributes)),
    showFinal: getReachedAttributeIncreaseSlots(draft.nex).length > 0,
    increases: getIncreasesView(draft),
    pendingTarget: findPendingTarget(draft),
  }
}

/** A vista da etapa Atributos, sobre o draft aberto. */
export function useAttributesStepView(help: boolean): AttributesStepView {
  const draft = useOrdemStore(state => state.draft)
  return useMemo(() => getAttributesStepView(draft, help), [draft, help])
}
