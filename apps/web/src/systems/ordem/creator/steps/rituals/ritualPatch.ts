import type { OrdemCharacterDraft, ParanormalPowerChoice, ParanormalSourceKey } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemElement } from '@rpg/rules/systems/ordem/types/ritual'
import { bonusRitualElementKey, grantedRitualElementKey } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { useOrdemStore } from '../../../stores/characterStore'
import type { RitualTarget } from './ritualSlots'

/*
 * O que cada toque da etapa grava. O store não tem ação de ritual: os rituais do Ocultista, os
 * espaços bônus, o elemento e o predileto vão pelo `updateDraft`, e o ritual do Aprender Ritual pelo
 * `setParanormalSubChoice`, como a etapa de hoje.
 */

export type RitualPatch =
  | { kind: 'draft'; partial: Partial<OrdemCharacterDraft> }
  | { kind: 'paranormal'; key: ParanormalSourceKey; sub: Partial<Omit<ParanormalPowerChoice, 'powerId'>> }

/** O elemento do ritual concedido pela trilha, fora de espaço. */
export type ElementTarget = RitualTarget | { kind: 'granted'; ritualId: string }

function withoutKey(record: Record<string, OrdemElement>, key: string): Record<string, OrdemElement> {
  const next = { ...record }
  delete next[key]
  return next
}

/** Marca o ritual no espaço; o elemento de antes sai, porque era do ritual de antes. */
export function chooseRitual(draft: OrdemCharacterDraft, target: RitualTarget, ritualId: string): RitualPatch {
  switch (target.kind) {
    case 'occultist': {
      const ritualChoices = [...draft.ritualChoices]
      while (ritualChoices.length < target.index) ritualChoices.push(null)
      ritualChoices[target.index] = ritualId
      return { kind: 'draft', partial: { ritualChoices, ritualElementChoices: withoutKey(draft.ritualElementChoices, String(target.index)) } }
    }
    case 'learn':
      return { kind: 'paranormal', key: target.key, sub: { ritualId, ritualElement: undefined } }
    case 'bonus':
      return {
        kind: 'draft',
        partial: {
          bonusRitualChoices: { ...draft.bonusRitualChoices, [target.key]: ritualId },
          ritualElementChoices: withoutKey(draft.ritualElementChoices, bonusRitualElementKey(target.key)),
        },
      }
  }
}

/** Marca o elemento do ritual de mais de um (Amaldiçoar Arma). */
export function chooseElement(draft: OrdemCharacterDraft, target: ElementTarget, element: OrdemElement): RitualPatch {
  if (target.kind === 'learn') return { kind: 'paranormal', key: target.key, sub: { ritualElement: element } }
  const key = target.kind === 'occultist'
    ? String(target.index)
    : target.kind === 'bonus'
      ? bonusRitualElementKey(target.key)
      : grantedRitualElementKey(target.ritualId)
  return { kind: 'draft', partial: { ritualElementChoices: { ...draft.ritualElementChoices, [key]: element } } }
}

export function chooseFavorite(ritualId: string): RitualPatch {
  return { kind: 'draft', partial: { favoriteRitual: ritualId } }
}

/** O draft depois do toque, como o store o deixa (para os testes da conta). */
export function applyRitualPatch(draft: OrdemCharacterDraft, patch: RitualPatch): OrdemCharacterDraft {
  if (patch.kind === 'draft') return { ...draft, ...patch.partial }
  const current = draft.paranormalPowerChoices[patch.key]
  if (!current) return draft
  return { ...draft, paranormalPowerChoices: { ...draft.paranormalPowerChoices, [patch.key]: { ...current, ...patch.sub } } }
}

/** Grava o toque pelo store. */
export function useApplyRitualPatch(): (patch: RitualPatch) => void {
  const updateDraft = useOrdemStore(state => state.updateDraft)
  const setParanormalSubChoice = useOrdemStore(state => state.setParanormalSubChoice)
  return patch => (patch.kind === 'draft' ? updateDraft(patch.partial) : setParanormalSubChoice(patch.key, patch.sub))
}
