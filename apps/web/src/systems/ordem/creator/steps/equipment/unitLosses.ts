import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { ChangeQuestion } from '../../../../../core/ui/creator/changeQuestion'
import { getCurse } from '@rpg/rules/systems/ordem/utils/curseUtils'
import { getModification } from '@rpg/rules/systems/ordem/utils/modificationUtils'
import { ELEMENT_NAMES } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { getSkillKitName, getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'

/** "a modificação Certeira", "as modificações Certeira e Cruel". */
function named(names: string[], singular: string, plural: string): string | null {
  if (names.length === 0) return null
  return `${names.length === 1 ? singular : plural} ${joinPt(names)}`
}

/**
 * O que remover a unidade apaga, por extenso, para a pergunta antes de remover: as modificações, as
 * maldições (com o que elas guardavam), a perícia do acessório, o kit, o elemento, a perícia de
 * ataque e a Mochila de Utilidades. Vazio, a unidade sai sem perguntar.
 */
export function describeUnitLosses(draft: OrdemCharacterDraft, uid: string): string[] {
  const mods = [...new Set(draft.equipmentModifications[uid] ?? [])].map(id => getModification(id)?.name ?? id)
  const curses = (draft.equipmentCurses[uid] ?? []).map(id => getCurse(id)?.name ?? id)
  const skills = (draft.accessorySkillChoices[uid] ?? []).filter(Boolean).map(getSkillName)
  const kit = draft.kitSkillChoices[uid]
  const element = draft.equipmentElementChoices[uid]
  const losses = [
    named(mods, 'a modificação', 'as modificações'),
    named(curses, 'a maldição', 'as maldições'),
    named(skills, 'a perícia', 'as perícias'),
    kit ? `o ${(getSkillKitName(kit) || `kit de ${getSkillName(kit)}`).toLowerCase()}` : null,
    element ? `o elemento ${ELEMENT_NAMES[element]}` : null,
    draft.weaponSkillChoices[uid] === 'occultism' ? 'a perícia de ataque Ocultismo' : null,
    draft.utilityBackpackItem === uid ? 'a Mochila de Utilidades' : null,
  ]
  return losses.filter((loss): loss is string => loss !== null)
}

/** A pergunta antes de remover a unidade com escolhas: o que ela apaga, por extenso. */
export function describeRemoval(label: string, losses: readonly string[]): ChangeQuestion {
  return {
    title: `Remover ${label}?`,
    text: `Remover apaga o que você escolheu no item: ${joinPt(losses)}.`,
    confirmLabel: `Remover ${label}`,
    cancelLabel: `Manter ${label}`,
  }
}
