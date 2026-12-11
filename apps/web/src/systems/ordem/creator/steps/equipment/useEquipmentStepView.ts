import { useMemo } from 'react'
import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemElement } from '@rpg/rules/systems/ordem/types/ritual'
import { canApplyCurse, curseChoiceKey, getCurse, getCursesBlockedByPatente, getItemCurses } from '@rpg/rules/systems/ordem/utils/curseUtils'
import {
  fitsPatenteSlots,
  getAccessorySkillSlots,
  getEffectiveCategoryCounts,
  getElementChoiceSlots,
  getEquipmentByInstance,
  getInvalidModifications,
  getKitSkillOptions,
  getKitSlots,
  getLoadState,
  getMissingRitualComponentElements,
  getNonCumulativeSkillConflicts,
  getUnitsAboveCategoryCap,
  getUnknownStoredRituals,
  isAccessorySkillAllowed,
} from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { getPatente } from '@rpg/rules/systems/ordem/utils/patenteUtils'
import { getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'
import { useOrdemStore } from '../../../stores/characterStore'
import { getPatenteView, type PatenteView } from './limits'
import { getUnitView, type UnitView } from './units'

/** Um aviso da etapa inteira, que não trava a ficha. */
export interface EquipmentNotice {
  key: string
  title: string
  text: string
  /** Os elementos que o aviso cita, com o ícone de cada um. */
  elements?: OrdemElement[]
}

export interface EquipmentStepView {
  patente: PatenteView
  units: UnitView[]
  notices: EquipmentNotice[]
  /** A faixa da Ajuda ligada; desligada, `null`. */
  help: string | null
  /**
   * O primeiro item que falta, na ordem das pendências do motor (`equipmentPending`): a carga acima
   * do dobro (`units`), a patente (`patente`), a unidade acima da categoria IV (`modify:<unidade>`), a
   * unidade desconhecida com maldição (`remove:<unidade>`), a maldição que não vale (`curses:<unidade>`),
   * a escolha da maldição, o ritual armazenado que a ficha não conhece (`stored:<unidade>`, M21), a
   * modificação que não vale (`modify:<unidade>`, M19), a perícia do acessório, o kit (a que falta
   * e a que não vale, M21) e o elemento do item.
   */
  firstPending: string | null
}

const HELP = 'Cada arma mostra o ataque e o dano, e cada proteção a Defesa que dá, pelas contas da sua ficha.'

export function getFirstPending(draft: OrdemCharacterDraft): string | null {
  if (getLoadState(draft).impossible) return 'units'
  if (!fitsPatenteSlots(getEffectiveCategoryCounts(draft), getPatente(draft.patente))) return 'patente'
  const above = getUnitsAboveCategoryCap(draft)[0]
  if (above) return `modify:${above}`
  if (getCursesBlockedByPatente(draft).length > 0) return 'patente'
  for (const uid of draft.equipmentChoices) {
    const curses = getItemCurses(draft, uid)
    if (curses.length === 0) continue
    const item = getEquipmentByInstance(uid)
    if (!item) return `remove:${uid}`
    for (let i = 0; i < curses.length; i++) {
      const others = curses.filter((_, j) => j !== i)
      if (!canApplyCurse(item, others, curses[i], draft.equipmentCurseChoices, uid)) return `curses:${uid}`
      const curse = getCurse(curses[i])
      if (curse?.choice && !draft.equipmentCurseChoices[curseChoiceKey(uid, curse.id)]) return `curseChoice:${uid}:${curse.id}`
    }
  }
  const stored = getUnknownStoredRituals(draft)[0]
  if (stored) return `stored:${stored.uid}`
  const mods = getInvalidModifications(draft)[0]
  if (mods) return `modify:${mods.uid}`
  const accessory = getAccessorySkillSlots(draft).find(slot => !slot.skillId || !isAccessorySkillAllowed(slot.skillId))
  if (accessory) return `accessory:${accessory.uid}:${accessory.index}`
  const kits = getKitSkillOptions()
  const kit = getKitSlots(draft).find(slot => !slot.skillId || !kits.includes(slot.skillId))
  if (kit) return `kit:${kit.uid}`
  const element = getElementChoiceSlots(draft).find(slot => !slot.element)
  if (element) return `element:${element.uid}`
  return null
}

function getNotices(draft: OrdemCharacterDraft): EquipmentNotice[] {
  const notices: EquipmentNotice[] = []
  const missing = getMissingRitualComponentElements(draft)
  if (missing.length > 0) {
    notices.push({
      key: 'components',
      title: 'Faltam componentes ritualísticos.',
      text: 'Sem os do elemento, você não conjura os rituais dele que conhece (p. 119). Faltam os de:',
      elements: missing,
    })
  }
  for (const conflict of getNonCumulativeSkillConflicts(draft)) {
    notices.push({
      key: `skill:${conflict.skillId}`,
      title: `Bônus repetido em ${getSkillName(conflict.skillId)}.`,
      text: `${joinPt(conflict.sources)} dão bônus nela, e só o maior vale (+${conflict.applied}): bônus de itens não se acumulam (p. 63).`,
    })
  }
  return notices
}

export function getEquipmentStepView(draft: OrdemCharacterDraft, help: boolean): EquipmentStepView {
  return {
    patente: getPatenteView(draft),
    units: draft.equipmentChoices.map(uid => getUnitView(draft, uid, help)),
    notices: getNotices(draft),
    help: help ? HELP : null,
    firstPending: getFirstPending(draft),
  }
}

/** A vista da etapa Equipamento e patente, sobre o draft aberto. */
export function useEquipmentStepView(help: boolean): EquipmentStepView {
  const draft = useOrdemStore(state => state.draft)
  return useMemo(() => getEquipmentStepView(draft, help), [draft, help])
}
