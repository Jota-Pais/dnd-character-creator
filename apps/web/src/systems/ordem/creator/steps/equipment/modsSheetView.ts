import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemEquipment } from '@rpg/rules/systems/ordem/types/equipment'
import type { OrdemElement } from '@rpg/rules/systems/ordem/types/ritual'
import {
  areOpposingElements,
  canApplyCurse,
  canPatenteUseCursedItems,
  curseAppliesTo,
  getAppliedCurseElement,
  getAvailableCurses,
  getCurse,
  getCursePriceNote,
  getItemCurses,
  isCursable,
} from '@rpg/rules/systems/ordem/utils/curseUtils'
import { MAX_ITEM_CATEGORY, getEquipmentByInstance, getInstanceLabel, getUncappedInstanceCategory } from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import {
  canApplyModification,
  countApplied,
  getAvailableModifications,
  getModification,
  isModifiable,
} from '@rpg/rules/systems/ordem/utils/modificationUtils'
import { getPatente } from '@rpg/rules/systems/ordem/utils/patenteUtils'
import { ELEMENT_NAMES } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { checkFit } from './equipmentFit'
import { SECOND_APRIMORADO, toggleCurse, toggleModification, type DraftPatch } from './equipmentPatches'
import { roman } from './equipmentText'
import { describeBreakdown } from './units'

/** Uma modificação ou maldição na folha: marcar sempre pode ser desfeito, e o que não cabe diz por quê. */
export interface ModsSheetItem {
  value: string
  name: string
  line: string
  element?: OrdemElement
  /** O preço da maldição (−2 SAN a cada falha em teste do atributo do elemento). */
  price?: string
  checked: boolean
  disabled?: boolean
  reason?: string
}

export interface ModsSheetView {
  uid: string
  label: string
  /** "Categoria II": a que a unidade tem agora, dita de novo a cada toque. */
  category: string
  breakdown: string | null
  modifiable: boolean
  mods: ModsSheetItem[]
  cursable: boolean
  curses: ModsSheetItem[]
  /** A patente que não libera item amaldiçoado (p. 144): a lista mostra só as aplicadas, para tirar. */
  cursesNote: string | null
}

/**
 * O que trava marcar mais uma: passar da categoria IV (p. 53), das vagas da patente ou do dobro da
 * carga. Cabendo com custo (a sobrecarga), o aviso vai no motivo, sem travar.
 */
function checkAdd(draft: OrdemCharacterDraft, uid: string, patch: DraftPatch): Pick<ModsSheetItem, 'disabled' | 'reason'> {
  const next = { ...draft, ...patch }
  if (getUncappedInstanceCategory(next, uid) > MAX_ITEM_CATEGORY && getUncappedInstanceCategory(draft, uid) <= MAX_ITEM_CATEGORY) {
    return { disabled: true, reason: 'Passaria da categoria IV (p. 53).' }
  }
  const fit = checkFit(draft, next)
  return fit.ok ? { reason: fit.note } : { disabled: true, reason: fit.reason }
}

function modItems(draft: OrdemCharacterDraft, uid: string, item: OrdemEquipment): ModsSheetItem[] {
  const applied = draft.equipmentModifications[uid] ?? []
  const available = getAvailableModifications(item)
  const items: ModsSheetItem[] = []
  for (const mod of available) {
    const count = countApplied(applied, mod.id)
    let state: Pick<ModsSheetItem, 'disabled' | 'reason'> = {}
    const rival = applied.map(getModification).find(other => other && (mod.excludes?.includes(other.id) || other.excludes?.includes(mod.id)))
    if (count === 0 && !canApplyModification(item, applied, mod.id)) {
      state = { disabled: true, reason: rival ? `Não combina com ${rival.name}.` : 'Não vale para esse item.' }
    } else if (count > 0 && rival) {
      // As duas marcadas (uma ficha de fora): ficam marcadas, para tirar uma (p. 62; M19).
      state = { reason: `Não combina com ${rival.name}: tire uma das duas (p. 62).` }
    } else if (count === 0) {
      state = checkAdd(draft, uid, toggleModification(draft, uid, mod.id))
    }
    items.push({ value: mod.id, name: mod.name, line: mod.effect, checked: count > 0, ...state })
    if (mod.id === 'aprimorado' && (applied.includes('funcao-adicional') || count >= 2)) {
      let second: Pick<ModsSheetItem, 'disabled' | 'reason'> = {}
      if (count === 0) second = { disabled: true, reason: 'Marque o Aprimorado antes.' }
      else if (!applied.includes('funcao-adicional')) second = { reason: 'Sem a Função Adicional, a 2ª vez não vale.' }
      else if (count === 1) second = checkAdd(draft, uid, toggleModification(draft, uid, SECOND_APRIMORADO))
      items.push({ value: SECOND_APRIMORADO, name: 'Aprimorado, 2ª vez', line: 'Para a perícia da Função Adicional (p. 64).', checked: count >= 2, ...second })
    }
  }
  // A aplicada que não está na lista (uma ficha de fora) fica marcada, para tirar.
  for (const id of new Set(applied)) {
    if (available.some(mod => mod.id === id)) continue
    const mod = getModification(id)
    items.push({ value: id, name: mod?.name ?? id, line: mod?.effect ?? '', checked: true, reason: mod ? 'Não vale para esse item.' : 'Modificação desconhecida.' })
  }
  return items
}

/** A maldição aplicada cujo elemento se opõe ao desta (p. 144). */
function opposingRival(draft: OrdemCharacterDraft, uid: string, curseId: string, others: string[]) {
  const curse = getCurse(curseId)
  if (!curse) return undefined
  const element = getAppliedCurseElement(curse, uid, draft.equipmentCurseChoices)
  return others.map(getCurse).find(other => other && areOpposingElements(element, getAppliedCurseElement(other, uid, draft.equipmentCurseChoices)))
}

function curseItems(draft: OrdemCharacterDraft, uid: string, item: OrdemEquipment, blocked: boolean): ModsSheetItem[] {
  const applied = getItemCurses(draft, uid)
  const listed = blocked ? [] : getAvailableCurses(item).map(curse => curse.id)
  const ids = [...listed, ...new Set(applied.filter(id => !listed.includes(id)))]
  return ids.map(id => {
    const curse = getCurse(id)
    const checked = applied.includes(id)
    if (!curse) return { value: id, name: id, line: '', checked, reason: 'Maldição desconhecida.' }
    const element = getAppliedCurseElement(curse, uid, draft.equipmentCurseChoices) ?? undefined
    const base = { value: id, name: curse.name, line: curse.effect, element, price: getCursePriceNote(curse, uid, draft.equipmentCurseChoices) ?? undefined, checked }
    const others = applied.filter(other => other !== id)
    const rival = opposingRival(draft, uid, id, others)
    if (checked) {
      if (blocked) return base
      if (!curseAppliesTo(curse, item)) return { ...base, reason: 'Não vale para esse item.' }
      if (applied.filter(other => other === id).length > 1) return { ...base, reason: 'Repetida: tire e marque de novo.' }
      return rival ? { ...base, reason: `Oposta a ${rival.name} (p. 144).` } : base
    }
    if (!canApplyCurse(item, applied, id, draft.equipmentCurseChoices, uid)) {
      const rivalElement = rival ? getAppliedCurseElement(rival, uid, draft.equipmentCurseChoices) : null
      const reason = rival
        ? `Oposta a ${rival.name}${rivalElement ? `, de ${ELEMENT_NAMES[rivalElement]}` : ''}: elementos opostos não ficam no mesmo item (p. 144).`
        : 'Não vale para esse item.'
      return { ...base, disabled: true, reason }
    }
    return { ...base, ...checkAdd(draft, uid, toggleCurse(draft, uid, id)) }
  })
}

/** A folha "Modificar" da unidade: as modificações e as maldições que valem para o item, com o porquê de cada trava. */
export function getModsSheetView(draft: OrdemCharacterDraft, uid: string): ModsSheetView | null {
  const item = getEquipmentByInstance(uid)
  if (!item || !draft.equipmentChoices.includes(uid)) return null
  const cursable = isCursable(item)
  const blocked = !canPatenteUseCursedItems(draft.patente) && (cursable || getItemCurses(draft, uid).length > 0)
  return {
    uid,
    label: getInstanceLabel(draft, uid),
    category: `Categoria ${roman(getUncappedInstanceCategory(draft, uid))}`,
    breakdown: describeBreakdown(draft, uid, item),
    modifiable: isModifiable(item) || (draft.equipmentModifications[uid] ?? []).length > 0,
    mods: modItems(draft, uid, item),
    cursable,
    curses: cursable || getItemCurses(draft, uid).length > 0 ? curseItems(draft, uid, item, blocked) : [],
    cursesNote: blocked
      ? `Item amaldiçoado só vai a Agente Especial ou acima (p. 144). Sua patente é ${getPatente(draft.patente).name}.`
      : null,
  }
}
