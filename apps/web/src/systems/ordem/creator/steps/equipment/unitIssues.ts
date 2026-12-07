import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemEquipment } from '@rpg/rules/systems/ordem/types/equipment'
import type { OrdemElement } from '@rpg/rules/systems/ordem/types/ritual'
import { getFavoriteEquipmentReduction, getFavoriteWeaponReduction } from '@rpg/rules/systems/ordem/utils/characterUtils'
import {
  areOpposingElements,
  canApplyCurse,
  curseAppliesTo,
  getAppliedCurseElement,
  getCurse,
  getCurseCategoryDelta,
  getItemCurses,
} from '@rpg/rules/systems/ordem/utils/curseUtils'
import { isFavoriteEquipmentItem, isFavoriteWeaponItem, isUtilityBackpackItem } from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { getEffectiveModIds, getModification, modAppliesTo } from '@rpg/rules/systems/ordem/utils/modificationUtils'
import { ELEMENT_NAMES } from '@rpg/rules/systems/ordem/utils/ritualUtils'

/**
 * As maldições da unidade que não valem como estão (pág. 144): a desconhecida, a que não vale para o
 * item, a repetida e a de elemento oposto a outra. É o que o motor transforma em pendência.
 */
export function getCurseIssues(draft: OrdemCharacterDraft, uid: string, item: OrdemEquipment): string[] {
  const curses = getItemCurses(draft, uid)
  const issues: string[] = []
  curses.forEach((curseId, i) => {
    const others = curses.filter((_, j) => j !== i)
    if (canApplyCurse(item, others, curseId, draft.equipmentCurseChoices, uid)) return
    const curse = getCurse(curseId)
    let text: string
    if (!curse) text = `A maldição desconhecida (${curseId}) não vale: tire-a em Modificar.`
    else if (!curseAppliesTo(curse, item)) text = `A maldição ${curse.name} não vale para esse item: tire-a em Modificar.`
    else if (others.includes(curseId)) text = `A maldição ${curse.name} não se repete no item: tire uma em Modificar.`
    else {
      const element = getAppliedCurseElement(curse, uid, draft.equipmentCurseChoices)
      const rival = others.map(getCurse).find(other => other && areOpposingElements(element, getAppliedCurseElement(other, uid, draft.equipmentCurseChoices)))
      if (!rival || !element) return
      const rivalElement = getAppliedCurseElement(rival, uid, draft.equipmentCurseChoices) as OrdemElement
      const names = [curse.name, rival.name].sort((a, b) => a.localeCompare(b, 'pt-BR'))
      const elements = [ELEMENT_NAMES[element], ELEMENT_NAMES[rivalElement]].sort((a, b) => a.localeCompare(b, 'pt-BR'))
      text = `${names[0]} e ${names[1]} são de elementos opostos, ${elements[0]} e ${elements[1]}: tire uma em Modificar (p. 144).`
    }
    if (!issues.includes(text)) issues.push(text)
  })
  return issues
}

/**
 * As modificações da unidade que não valem como estão: a desconhecida, a que não vale para o item e
 * as que não combinam (Reforçada e Discreta). O motor não as acusa (ele só descarta a repetida), e
 * por isso a tela avisa, sem travar a etapa.
 */
export function getModIssues(draft: OrdemCharacterDraft, uid: string, item: OrdemEquipment): string[] {
  const applied = [...new Set(draft.equipmentModifications[uid] ?? [])]
  const issues: string[] = []
  for (const id of applied) {
    const mod = getModification(id)
    if (!mod) issues.push(`A modificação desconhecida (${id}) não vale.`)
    else if (!modAppliesTo(mod, item)) issues.push(`A modificação ${mod.name} não vale para esse item.`)
  }
  applied.forEach((id, i) => {
    const mod = getModification(id)
    for (const otherId of applied.slice(i + 1)) {
      const other = getModification(otherId)
      if (mod && other && (mod.excludes?.includes(otherId) || other.excludes?.includes(id))) {
        issues.push(`${mod.name} e ${other.name} não combinam no mesmo item.`)
      }
    }
  })
  return issues
}

/**
 * A categoria do item sem o teto: o livro deixa o item passar de IV só quando as reduções o trazem
 * de volta a IV ou menos ("Categorias Acima de IV", p. 53). O motor põe o teto IV antes das reduções.
 */
export function getUncappedCategory(draft: OrdemCharacterDraft, uid: string, item: OrdemEquipment): number {
  const mods = getEffectiveModIds(draft.equipmentModifications[uid] ?? []).length
  let category = item.category + mods + getCurseCategoryDelta(getItemCurses(draft, uid).length)
  if (isUtilityBackpackItem(draft, uid)) category -= 1
  if (isFavoriteEquipmentItem(draft, item)) category -= getFavoriteEquipmentReduction(draft)
  if (isFavoriteWeaponItem(draft, item)) category -= getFavoriteWeaponReduction(draft)
  return category
}

export const ABOVE_IV = 'Acima da categoria IV: o livro só deixa escolher o item se as reduções o trouxerem para IV ou menos (p. 53).'
