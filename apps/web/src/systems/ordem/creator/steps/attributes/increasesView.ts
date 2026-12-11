import { joinPt } from '@rpg/rules/core/utils/text'
import type { AttributeId } from '@rpg/rules/systems/ordem/types/attribute'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { ATTRIBUTES } from '@rpg/rules/systems/ordem/utils/attributeUtils'
import { getInvalidAttributeIncreases } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { ATTRIBUTE_INCREASE_CAP, ATTRIBUTE_INCREASE_NEX, getReachedAttributeIncreaseSlots } from '@rpg/rules/systems/ordem/utils/progressionUtils'

/** Um atributo na escolha de um aumento: a pílula. */
export interface IncreaseOptionView {
  value: AttributeId
  name: string
  checked: boolean
  disabled: boolean
  /** Por que não dá (o +1 passaria do teto), ou por que a marcada não vale. */
  reason?: string
}

/** Um aumento de atributo que o NEX da ficha já alcançou. */
export interface IncreaseSlotView {
  /** A posição na lista de aumentos: 0 é o do NEX 20%. */
  index: number
  nex: number
  /** O atributo escolhido, pelo nome. */
  chosenName: string | null
  /** O que a ficha guarda ali e não é atributo (um arquivo de outra versão). */
  unknown: string | null
  /** Cheia, com o que não vale (o +1 que passa do teto, o que não é atributo): o contador diz "trocar". */
  needsChange: boolean
  options: IncreaseOptionView[]
}

export interface IncreasesView {
  intro: string
  slots: IncreaseSlotView[]
  /** Os aumentos guardados de um NEX que a ficha não alcança mais (o NEX baixou): ficam, sem valer. */
  dormant: string | null
}

const INTRO =
  `Nos NEX ${joinPt(ATTRIBUTE_INCREASE_NEX.map(nex => `${nex}%`))}, um atributo à sua escolha ganha +1. ` +
  `Por esses aumentos, nenhum passa de ${ATTRIBUTE_INCREASE_CAP}.`

const OVER_CAP = `Com +1, passaria de ${ATTRIBUTE_INCREASE_CAP}, o teto dos aumentos.`
const CHECKED_OVER_CAP = `Este +1 passa de ${ATTRIBUTE_INCREASE_CAP}, o teto dos aumentos: troque por outro atributo.`

export function isAttributeId(value: unknown): value is AttributeId {
  return ATTRIBUTES.some(attribute => attribute.id === value)
}

function attributeName(value: string): string {
  return ATTRIBUTES.find(attribute => attribute.id === value)?.name ?? value
}

/** Quantas vezes o atributo aparece nos aumentos de `from` até antes de `to`. */
function countOf(choices: readonly unknown[], attribute: AttributeId, from: number, to: number): number {
  let count = 0
  for (let index = from; index < to; index++) if (choices[index] === attribute) count++
  return count
}

function describeSlot(draft: OrdemCharacterDraft, index: number, reached: number): IncreaseSlotView {
  const choices: readonly unknown[] = draft.attributeIncreaseChoices
  const stored = choices[index]
  const chosen = isAttributeId(stored) ? stored : null
  const unknown = stored && !chosen ? String(stored) : null
  const options = ATTRIBUTES.map(attribute => {
    const checked = attribute.id === chosen
    // O motor soma os aumentos na ordem e corta no teto: a marcada não vale se os de antes dela já o
    // alcançaram; a livre fica bloqueada se, com ela, os aumentos alcançados passariam dele.
    const before = countOf(choices, attribute.id, 0, index)
    const others = before + countOf(choices, attribute.id, index + 1, reached)
    const over = draft.attributes[attribute.id] + (checked ? before : others) + 1 > ATTRIBUTE_INCREASE_CAP
    return {
      value: attribute.id,
      name: attribute.name,
      checked,
      disabled: over && !checked,
      reason: over ? (checked ? CHECKED_OVER_CAP : OVER_CAP) : undefined,
    }
  })
  return {
    index,
    nex: ATTRIBUTE_INCREASE_NEX[index],
    chosenName: chosen ? attributeName(chosen) : null,
    unknown,
    needsChange: unknown !== null || options.some(option => option.checked && option.reason !== undefined),
    options,
  }
}

/** "O aumento do NEX 50% (Força) fica guardado…": o que a ficha guarda acima do NEX dela. */
function describeDormant(draft: OrdemCharacterDraft, reached: number): string | null {
  const kept = ATTRIBUTE_INCREASE_NEX.flatMap((nex, index) => {
    const stored: unknown = draft.attributeIncreaseChoices[index]
    return index >= reached && stored ? [`${nex}% (${attributeName(String(stored))})`] : []
  })
  if (kept.length === 0) return null
  return kept.length === 1
    ? `O aumento do NEX ${kept[0]} fica guardado e só vale quando o NEX chegar lá.`
    : `Os aumentos dos NEX ${joinPt(kept)} ficam guardados e só valem quando o NEX chegar lá.`
}

/**
 * Os aumentos de atributo (Tabelas 1.3 a 1.5): um por NEX alcançado, e o que ficou guardado acima do
 * NEX. Sem nenhum dos dois, a etapa não mostra a seção.
 */
export function getIncreasesView(draft: OrdemCharacterDraft): IncreasesView | null {
  const reached = getReachedAttributeIncreaseSlots(draft.nex).length
  const dormant = describeDormant(draft, reached)
  if (reached === 0 && dormant === null) return null
  return { intro: INTRO, slots: Array.from({ length: reached }, (_, index) => describeSlot(draft, index, reached)), dormant }
}

/**
 * O primeiro aumento alcançado que pede algo, como o motor o cobra (`progressionPending`): o sem
 * escolha, o +1 que passaria do teto e o que não é atributo (`getInvalidAttributeIncreases`, M12).
 */
export function getFirstOpenIncrease(draft: OrdemCharacterDraft): number | null {
  const reached = getReachedAttributeIncreaseSlots(draft.nex).length
  const invalid = getInvalidAttributeIncreases(draft).map(item => item.index)
  for (let index = 0; index < reached; index++) {
    if (!draft.attributeIncreaseChoices[index] || invalid.includes(index)) return index
  }
  return null
}
