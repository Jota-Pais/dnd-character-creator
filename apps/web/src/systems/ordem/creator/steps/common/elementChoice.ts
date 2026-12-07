import { toggleChoice } from '@rpg/rules/core/utils/choiceToggle'
import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { PARANORMAL_ELEMENTS, type OrdemElement } from '@rpg/rules/systems/ordem/types/ritual'
import { getGrantedRituals } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { ELEMENT_NAMES, getGrantedRitualElement, getRitualById, getRitualSlotsCount, getSlotRitualElement } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import type { ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'

/** Um elemento da escolha, com o ícone e o nome quando o valor guardado é um elemento. */
export interface ElementItemView {
  value: string
  /** null: o valor guardado não é elemento nenhum (a ficha antiga, o arquivo mexido). */
  element: OrdemElement | null
  checked: boolean
}

/** A escolha de um elemento (o do Especialista em Elemento, o do Resistir a Elemento, o da afinidade). */
export interface ElementChoiceView {
  title: string
  counter: ChoiceCounter
  items: ElementItemView[]
  /** Com a Ajuda ligada, o critério e a conta, com os números da ficha. */
  help: string | null
}

const ELEMENT_ORDER: OrdemElement[] = [...PARANORMAL_ELEMENTS, 'fear']

export function isOrdemElement(value: string): value is OrdemElement {
  return (ELEMENT_ORDER as string[]).includes(value)
}

/**
 * Os quatro elementos paranormais, os mesmos do criador de antes; o guardado que não é um deles
 * fica marcado no fim, para nada sumir em silêncio.
 */
export function elementChoice(title: string, chosen: readonly string[], help: string | null): ElementChoiceView {
  const values = chosen.filter(Boolean)
  const others = values.filter(value => !(PARANORMAL_ELEMENTS as string[]).includes(value))
  const items = [...PARANORMAL_ELEMENTS, ...new Set(others)].map(value => ({
    value,
    element: isOrdemElement(value) ? value : null,
    checked: values.includes(value),
  }))
  return { title, counter: { chosen: values.length, total: 1 }, items, help }
}

/**
 * O toque num elemento de escolha única: fica só ele marcado. O rádio marcado continua marcado (a
 * troca é tocar em outro), e com dois marcados (a ficha antiga) o tocado é o que fica.
 */
export function pickElement(chosen: readonly string[], value: string): string[] | null {
  const values = chosen.filter(Boolean)
  if (values.includes(value)) return values.length > 1 ? [value] : null
  return toggleChoice(values, value, 1)
}

/** "Sangue 2 e Morte 1": quantos de cada elemento, na ordem dos elementos; null sem nenhum. */
export function describeElementCounts(counts: Partial<Record<OrdemElement, number>>): string | null {
  const parts = ELEMENT_ORDER.flatMap(element => (counts[element] ? [`${ELEMENT_NAMES[element]} ${counts[element]}`] : []))
  return parts.length > 0 ? joinPt(parts) : null
}

/**
 * Quantos rituais a ficha conhece de cada elemento: os do Ocultista nos espaços que o NEX abre e os
 * que vêm de fora deles (a trilha, o Aprender Ritual, os espaços extras da trilha). O de vários
 * elementos sem o elemento escolhido não conta.
 */
export function countKnownRituals(draft: OrdemCharacterDraft): Partial<Record<OrdemElement, number>> {
  const counts: Partial<Record<OrdemElement, number>> = {}
  const add = (element: OrdemElement | undefined) => {
    if (element) counts[element] = (counts[element] ?? 0) + 1
  }
  if (draft.class === 'occultist') {
    draft.ritualChoices.slice(0, getRitualSlotsCount(draft.nex)).forEach((id, index) => {
      const ritual = id ? getRitualById(id) : undefined
      if (ritual) add(getSlotRitualElement(ritual, index, draft.ritualElementChoices))
    })
  }
  for (const granted of getGrantedRituals(draft)) {
    add(granted.element ?? getGrantedRitualElement(granted.ritual, draft.ritualElementChoices))
  }
  return counts
}

/** A frase dos rituais conhecidos por elemento, para a Ajuda das escolhas de elemento. */
export function describeKnownRituals(draft: OrdemCharacterDraft): string {
  const counts = describeElementCounts(countKnownRituals(draft))
  return counts ? `Os rituais que você conhece, por elemento: ${counts}.` : 'Você ainda não conhece ritual nenhum.'
}
