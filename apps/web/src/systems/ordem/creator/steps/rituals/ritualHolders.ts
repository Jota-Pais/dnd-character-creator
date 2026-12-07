import type { OrdemCharacterDraft, ParanormalSourceKey } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemElement, OrdemRitual } from '@rpg/rules/systems/ordem/types/ritual'
import { getBonusRitualSlots, getReachedTrilhaFeaturesWithSource, getTrilhaGrantedRituals } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getLearnRitualSlots, getSourceLabel } from '@rpg/rules/systems/ordem/utils/paranormalPowerUtils'
import {
  ELEMENT_NAMES, bonusRitualElementKey, getGrantedRitualElement, getRitualById, getRitualSlotsCount,
} from '@rpg/rules/systems/ordem/utils/ritualUtils'

/*
 * Quem conhece cada ritual na ficha: os espaços do Ocultista, os rituais da trilha, o Aprender Ritual
 * e os espaços bônus, nessa ordem, a da etapa. É o que bloqueia a opção que outra fonte já tem ("Já
 * conhecido: Ritual 1 do Ocultista.") e o que diz, na marcada repetida, quem a tinha antes. O ritual
 * de mais de um elemento (Amaldiçoar Arma) se conhece uma vez por elemento: a instância é o par.
 */

export interface RitualHolder {
  /** O espaço: "occultist:0", "granted:amaldicoar-arma", "learn:slot-0", "bonus:<chave>". */
  slot: string
  /** Quem o conhece, para o motivo: "Ritual 1 do Ocultista", "Lâmina Maldita (Trilha Lâmina Paranormal)". */
  label: string
  /** O ritual, ou o par ritual e elemento no de mais de um elemento. */
  instance: string
}

/** A instância de um ritual: o id, ou o id e o elemento no de mais de um (sem o elemento, nenhuma ainda). */
export function ritualInstance(ritual: OrdemRitual, element: OrdemElement | null | undefined): string | null {
  if (ritual.elements.length > 1) return element ? `${ritual.id}::${element}` : null
  return ritual.id
}

export const occultistSlotKey = (index: number) => `occultist:${index}`
export const learnSlotKey = (key: string) => `learn:${key}`
export const bonusSlotKey = (key: string) => `bonus:${key}`
export const grantedSlotKey = (ritualId: string) => `granted:${ritualId}`

export const occultistHolderLabel = (index: number) => `Ritual ${index + 1} do Ocultista`
export const learnHolderLabel = (key: ParanormalSourceKey) => `Aprender Ritual (${getSourceLabel(key)})`

/** O ritual da trilha e quem o ensina: "Lâmina Maldita (Trilha Lâmina Paranormal)". */
export interface TrilhaGrant {
  ritual: OrdemRitual
  feature: string
  source: string
}

/** Os rituais que as características de trilha ensinam e o motor lista (sem os que já são um ritual do Ocultista). */
export function getTrilhaGrants(draft: OrdemCharacterDraft): TrilhaGrant[] {
  const features = getReachedTrilhaFeaturesWithSource(draft)
  return getTrilhaGrantedRituals(draft).map(({ ritual, source }) => ({
    ritual,
    source,
    feature: features.find(reached => reached.feature.grantsRitual === ritual.id)?.feature.name ?? ritual.name,
  }))
}

/** Todos os que conhecem um ritual na ficha, na ordem da etapa. */
export function getRitualHolders(draft: OrdemCharacterDraft): RitualHolder[] {
  const holders: RitualHolder[] = []
  const add = (slot: string, label: string, ritual: OrdemRitual | null | undefined, element: OrdemElement | null | undefined) => {
    const instance = ritual ? ritualInstance(ritual, element) : null
    if (instance) holders.push({ slot, label, instance })
  }
  if (draft.class === 'occultist') {
    draft.ritualChoices.slice(0, getRitualSlotsCount(draft.nex)).forEach((id, index) => {
      const ritual = id ? getRitualById(id) : undefined
      add(occultistSlotKey(index), occultistHolderLabel(index), ritual, ritual && ritual.elements.length > 1 ? draft.ritualElementChoices[String(index)] : ritual?.elements[0])
    })
  }
  for (const grant of getTrilhaGrants(draft)) {
    add(grantedSlotKey(grant.ritual.id), `${grant.feature} (${grant.source})`, grant.ritual, getGrantedRitualElement(grant.ritual, draft.ritualElementChoices))
  }
  for (const slot of getLearnRitualSlots(draft)) {
    add(learnSlotKey(slot.key), learnHolderLabel(slot.key), slot.ritual, slot.element)
  }
  for (const slot of getBonusRitualSlots(draft)) {
    const id = draft.bonusRitualChoices[slot.key]
    const ritual = id ? getRitualById(id) : undefined
    const element = ritual && ritual.elements.length > 1 ? draft.ritualElementChoices[bonusRitualElementKey(slot.key)] : ritual?.elements[0]
    add(bonusSlotKey(slot.key), slot.sourceLabel, ritual, element)
  }
  return holders
}

/** Quem mais conhece a instância, fora do espaço. */
export function otherHolders(holders: readonly RitualHolder[], instance: string | null, slot: string): RitualHolder[] {
  if (!instance) return []
  return holders.filter(holder => holder.instance === instance && holder.slot !== slot)
}

/** Quem já a conhecia antes do espaço, na ordem da etapa: é o espaço que a repete que diz o motivo. */
export function earlierHolder(holders: readonly RitualHolder[], instance: string | null, slot: string): RitualHolder | undefined {
  if (!instance) return undefined
  const position = holders.findIndex(holder => holder.slot === slot)
  const before = position === -1 ? holders : holders.slice(0, position)
  return before.find(holder => holder.instance === instance)
}

/** "Já conhecido: Ritual 1 do Ocultista." */
export const knownBy = (holder: RitualHolder) => `Já conhecido: ${holder.label}.`

/** "Amaldiçoar Arma de Sangue já é conhecido: Ritual 1 do Ocultista." */
export const elementKnownBy = (ritual: OrdemRitual, element: OrdemElement, holder: RitualHolder) =>
  `${ritual.name} de ${ELEMENT_NAMES[element]} já é conhecido: ${holder.label}.`
