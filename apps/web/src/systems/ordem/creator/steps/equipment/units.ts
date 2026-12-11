import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemEquipment } from '@rpg/rules/systems/ordem/types/equipment'
import type { OrdemElement } from '@rpg/rules/systems/ordem/types/ritual'
import { formatDicePool } from '@rpg/rules/systems/ordem/utils/attributeUtils'
import {
  getFavoriteEquipmentReduction,
  getFavoriteWeaponReduction,
  getWeaponSkillOverride,
} from '@rpg/rules/systems/ordem/utils/characterUtils'
import {
  formatCurseChoiceDetail,
  formatUnitCursePrice,
  getAppliedCurseElement,
  getCurse,
  getCurseCategoryDelta,
  getCursesBlockedByPatente,
  getItemCurses,
  isCursable,
} from '@rpg/rules/systems/ordem/utils/curseUtils'
import {
  formatAccessorySkills,
  getEquipmentByInstance,
  getInstanceLabel,
  getLoadState,
  getModifiedDefenseBonus,
  getModifiedSpaces,
  getUncappedInstanceCategory,
  getWornVestimentas,
  hasProtectionProficiency,
  hasWeaponProficiency,
  isFavoriteEquipmentItem,
  isFavoriteWeaponItem,
  isUtilityBackpackItem,
  MAX_ITEM_CATEGORY,
  MAX_WORN_VESTIMENTAS,
  OVERLOAD_DEFENSE_PENALTY,
} from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { getEffectiveModIds, getModification, isModifiable } from '@rpg/rules/systems/ordem/utils/modificationUtils'
import { getOrdemWeaponAttack, type AttackSkillChoice } from '@rpg/rules/systems/ordem/utils/ordemWeaponUtils'
import { itemFacts, itemKind, roman, signed, spacesLabel } from './equipmentText'
import { describeUnitLosses } from './unitLosses'
import { ABOVE_IV, getCurseIssues, getModIssues } from './unitIssues'
import { getUnitChoices, type UnitChoiceView } from './unitChoiceViews'
import { getUnitPowers, type UnitPowerView } from './unitPowers'

export interface UnitCurseView {
  id: string
  name: string
  element: OrdemElement | null
  /** O que a escolha da maldição guardou ("ritual armazenado: Decadência"). */
  detail: string | null
}

/** Uma unidade da ficha, no cartão dela. */
export interface UnitView {
  uid: string
  label: string
  known: boolean
  kind: string
  /** "Categoria II", a efetiva, a que ocupa a vaga da patente. */
  category: string
  /** De onde ela vem, quando não é só a do item ("I do item, +I de modificação, −I (A Favorita)"). */
  breakdown: string | null
  spaces: string
  facts: string[]
  description: string | null
  /** Com a Ajuda: o ataque e o dano da arma, ou a Defesa da proteção, pelas contas do motor. */
  help: string | null
  warnings: string[]
  mods: string[]
  curses: UnitCurseView[]
  price: string | null
  /** Abre a folha das modificações e maldições. */
  modifiable: boolean
  choices: UnitChoiceView[]
  powers: UnitPowerView[]
  /** O que remover a unidade apaga (a pergunta antes de remover). */
  losses: string[]
}

/** As modificações aplicadas, como texto: a repetida que vale duas vezes leva o "×2". */
function describeMods(draft: OrdemCharacterDraft, uid: string): string[] {
  const applied = draft.equipmentModifications[uid] ?? []
  const counts = new Map<string, number>()
  for (const id of applied) counts.set(id, (counts.get(id) ?? 0) + 1)
  return [...counts].map(([id, count]) => {
    const name = getModification(id)?.name ?? id
    return count > 1 ? `${name} ×${count}` : name
  })
}

export function describeBreakdown(draft: OrdemCharacterDraft, uid: string, item: OrdemEquipment): string | null {
  const mods = getEffectiveModIds(draft.equipmentModifications[uid] ?? []).length
  const curses = getItemCurses(draft, uid).length
  const delta = getCurseCategoryDelta(curses)
  const parts = [`${roman(item.category)} do item`]
  if (mods > 0) parts.push(`+${roman(mods)} de ${mods === 1 ? 'modificação' : 'modificações'}`)
  if (delta > 0) parts.push(`+${roman(delta)} de ${curses === 1 ? 'maldição' : 'maldições'}`)
  // Sem teto: as reduções valem sobre a soma, e o item acima de IV só fica se elas o trouxerem de volta (p. 53).
  let category = item.category + mods + delta
  // As reduções na ordem do motor, cada uma com o que tira de fato: a categoria não desce de 0.
  const reduce = (amount: number, source: string) => {
    const cut = Math.min(amount, category)
    if (cut <= 0) return
    parts.push(`−${roman(cut)} (${source})`)
    category -= cut
  }
  if (isUtilityBackpackItem(draft, uid)) reduce(1, 'Mochila de Utilidades')
  if (isFavoriteEquipmentItem(draft, item)) reduce(getFavoriteEquipmentReduction(draft), 'Ferramentas Favoritas')
  if (isFavoriteWeaponItem(draft, item)) reduce(getFavoriteWeaponReduction(draft), 'A Favorita')
  return parts.length > 1 ? parts.join(', ') : null
}

/** A Defesa que a proteção dá, com as modificações e os poderes, sem a sobrecarga (que é da carga toda). */
export function getProtectionDefense(draft: OrdemCharacterDraft, uid: string): number {
  const single = { ...draft, equipmentChoices: [uid] }
  return getModifiedDefenseBonus(single) + (getLoadState(single).overloaded ? OVERLOAD_DEFENSE_PENALTY : 0)
}

/**
 * O ataque da arma pela conta da ficha, numa linha: "Ataque: Luta 2d20 +5 · dano 1d4+3 · crítico 19".
 * Com a perícia de ataque da Lâmina Maldita, o Ocultismo vem depois, com a condição: ele só vale com a
 * arma amaldiçoada pelo ritual (p. 35), e a linha da arma fica, como na ficha (M25).
 */
export function describeWeaponAttack(draft: OrdemCharacterDraft, uid: string, item: OrdemEquipment): string | null {
  if (item.type !== 'weapon') return null
  const line = (skillOverride?: AttackSkillChoice) => {
    const attack = getOrdemWeaponAttack(item, draft, draft.equipmentModifications[uid] ?? [], draft.equipmentCurses[uid] ?? [], skillOverride)
    const penalty = attack.dicePenaltyNotes.length > 0 ? ` (${joinPt(attack.dicePenaltyNotes)})` : ''
    const pool = formatDicePool({ dice: attack.rollDice, mode: attack.rollMode })
    return `${attack.skill} ${pool} ${signed(attack.attackBonus)}${penalty} · dano ${attack.damage} · crítico ${attack.critical}`
  }
  const cursed = getWeaponSkillOverride(draft, uid)
  return cursed ? `Ataque: ${line()}. Com Amaldiçoar Arma: ${line(cursed)}` : `Ataque: ${line()}`
}

function describeHelp(draft: OrdemCharacterDraft, uid: string, item: OrdemEquipment): string | null {
  if (item.type === 'protection') return `Defesa: +${getProtectionDefense(draft, uid)} com ela.`
  return describeWeaponAttack(draft, uid, item)
}

function describeWarnings(draft: OrdemCharacterDraft, uid: string, item: OrdemEquipment): string[] {
  const warnings: string[] = []
  if (item.type === 'weapon' && !hasWeaponProficiency(draft, item)) {
    warnings.push('Sem proficiência: −2d20 nos testes de ataque com ela (p. 54).')
  }
  if (item.type === 'protection' && !hasProtectionProficiency(draft, item)) {
    warnings.push('Sem proficiência: −2d20 nos testes de Força e Agilidade enquanto a usa (p. 62).')
  }
  if (getWornVestimentas(draft).inactive.includes(uid)) {
    warnings.push(`Inativa: você recebe o bônus de no máximo ${MAX_WORN_VESTIMENTAS} vestimentas ao mesmo tempo (p. 63).`)
  }
  if (getCursesBlockedByPatente(draft).includes(uid)) warnings.push('Item amaldiçoado só vai a Agente Especial ou acima (p. 144).')
  warnings.push(...getCurseIssues(draft, uid, item), ...getModIssues(draft, uid, item))
  if (getUncappedInstanceCategory(draft, uid) > MAX_ITEM_CATEGORY) warnings.push(ABOVE_IV)
  return warnings
}

function describeCurses(draft: OrdemCharacterDraft, uid: string): UnitCurseView[] {
  return getItemCurses(draft, uid).map(id => {
    const curse = getCurse(id)
    if (!curse) return { id, name: id, element: null, detail: null }
    const detail = formatCurseChoiceDetail(curse, uid, draft.equipmentCurseChoices)
    return {
      id,
      name: curse.name,
      element: getAppliedCurseElement(curse, uid, draft.equipmentCurseChoices),
      detail: detail === 'escolha pendente' ? null : detail,
    }
  })
}

/** O cartão da unidade que o catálogo não conhece mais (uma ficha de fora): só o "Remover". */
function unknownUnit(draft: OrdemCharacterDraft, uid: string): UnitView {
  return {
    uid,
    label: uid,
    known: false,
    kind: 'Item desconhecido',
    category: '',
    breakdown: null,
    spaces: '',
    facts: [],
    description: null,
    help: null,
    warnings: [`O app não conhece o item ${uid}: remova-o.`],
    mods: [],
    curses: [],
    price: null,
    modifiable: false,
    choices: [],
    powers: [],
    losses: describeUnitLosses(draft, uid),
  }
}

export function getUnitView(draft: OrdemCharacterDraft, uid: string, help: boolean): UnitView {
  const item = getEquipmentByInstance(uid)
  if (!item) return unknownUnit(draft, uid)
  const accessory = formatAccessorySkills(draft, uid)
  return {
    uid,
    label: getInstanceLabel(draft, uid),
    known: true,
    kind: itemKind(item),
    category: `Categoria ${roman(getUncappedInstanceCategory(draft, uid))}`,
    breakdown: describeBreakdown(draft, uid, item),
    spaces: spacesLabel(getModifiedSpaces({ ...draft, equipmentChoices: [uid] })),
    facts: [...itemFacts(item), ...(accessory ? [`Bônus: ${accessory}`] : [])],
    description: item.description ?? null,
    help: help ? describeHelp(draft, uid, item) : null,
    warnings: describeWarnings(draft, uid, item),
    mods: describeMods(draft, uid),
    curses: describeCurses(draft, uid),
    price: formatUnitCursePrice(draft, uid),
    // A unidade com modificação aplicada abre a folha mesmo sem nenhuma que valha para ela: é lá que se tira.
    modifiable: isModifiable(item) || isCursable(item) || (draft.equipmentModifications[uid] ?? []).length > 0,
    choices: getUnitChoices(draft, uid, item),
    powers: getUnitPowers(draft, uid, item),
    losses: describeUnitLosses(draft, uid),
  }
}
