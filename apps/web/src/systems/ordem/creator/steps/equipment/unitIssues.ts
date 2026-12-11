import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemEquipment } from '@rpg/rules/systems/ordem/types/equipment'
import type { OrdemElement } from '@rpg/rules/systems/ordem/types/ritual'
import {
  areOpposingElements,
  canApplyCurse,
  curseAppliesTo,
  getAppliedCurseElement,
  getCurse,
  getItemCurses,
} from '@rpg/rules/systems/ordem/utils/curseUtils'
import { getModification, getModificationIssues } from '@rpg/rules/systems/ordem/utils/modificationUtils'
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
 * As modificações da unidade que não valem como estão (`getModificationIssues`, do motor): a
 * desconhecida, a que não vale para o item e as que não combinam (Reforçada e Discreta, p. 62). É o
 * que o motor transforma em pendência (M19).
 */
export function getModIssues(draft: OrdemCharacterDraft, uid: string, item: OrdemEquipment): string[] {
  return getModificationIssues(item, draft.equipmentModifications[uid] ?? []).map(issue => {
    const name = getModification(issue.modId)?.name ?? issue.modId
    if (issue.issue === 'unknown') return `A modificação desconhecida (${issue.modId}) não vale: tire-a em Modificar.`
    if (issue.issue === 'notApplicable') return `A modificação ${name} não vale para esse item: tire-a em Modificar.`
    const other = getModification(issue.withId)?.name ?? issue.withId
    return `${name} e ${other} não combinam no mesmo item: tire uma em Modificar (p. 62).`
  })
}

/** O aviso do cartão da unidade acima de IV (`getUnitsAboveCategoryCap`, no motor). */
export const ABOVE_IV = 'Acima da categoria IV: o livro só deixa escolher o item se as reduções o trouxerem para IV ou menos (p. 53).'
