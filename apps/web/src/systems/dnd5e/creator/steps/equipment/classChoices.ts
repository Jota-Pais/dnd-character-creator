import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import type {
  ChoiceResolution, ClassStartingEquipment, EquipmentChoice, EquipmentChoiceItem, EquipmentOption, ToolCategory, Weapon,
} from '@rpg/rules/systems/dnd5e/types/equipment'
import type { FinalScores } from '@rpg/rules/systems/dnd5e/utils/classResourceUtils'
import {
  FOCUS_GROUP_LABEL, describeEquipmentOption, formatPackContents, getArmorById, getEquippedArmor, getFocusGroupItems, getItemName,
  getPackById, getToolById, getToolsForCategory, getWeaponById, getWeaponsForFilter, resolveOptionItems,
} from '@rpg/rules/systems/dnd5e/utils/equipmentUtils'
import {
  describeToolWithoutProficiency, getAllGrantedTools, getEquipmentOptionAvailability, hasArmorProficiency,
  hasInstrumentSpellcastingFocus, hasWeaponProficiency,
} from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'
import { formatSheetArmorSummary } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { formatWeaponSummary, hasProperty } from '@rpg/rules/systems/dnd5e/utils/weaponFormat'
import type { ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import { describeArmorClassHelp, describeAttackHelp, withClassOption } from './equipmentHelp'

/** O item da opção que pede escolha: a arma "à escolha", o instrumento, o foco. */
export type FilterItem = Extract<EquipmentChoiceItem, { kind: 'weapon-filter' | 'tool-filter' | 'focus-group' }>
type SpecificItem = Extract<EquipmentChoiceItem, { kind: 'specific' }>

const isFilter = (item: EquipmentChoiceItem): item is FilterItem => item.kind !== 'specific'

/** Quantos itens a opção pede para escolher (a arma marcial, as duas armas, o símbolo sagrado). */
export function requiredPicks(option: EquipmentOption): number {
  return option.filter(isFilter).reduce((sum, item) => sum + item.picks, 0)
}

/** Uma opção da escolha da classe: o nome, o que cada item dela é e, com a Ajuda, a conta. */
export interface OptionView {
  value: string
  name: string
  /** Uma linha por item que tem o que dizer: o dano e as propriedades, a CA, o conteúdo do pacote. */
  details: string[]
  /** A conta da Ajuda: a CA, quando a escolha mexe nela, e o ataque de cada arma. Vazia sem a Ajuda. */
  help: string[]
  checked: boolean
  /**
   * O item "se for proficiente" sem a proficiência (o martelo de guerra do clérigo, p. 64): o motivo.
   * A opção fica travada; a já escolhida fica marcada, com o aviso, até a troca.
   */
  unavailable?: string
}

/** Um item da lista do que se escolhe dentro da opção. */
export interface PickerItemView {
  value: string
  name: string
  /** O que o item é (a arma: o dano e as propriedades), embaixo do nome, na lista. */
  line?: string
  /** O que vem ao lado do nome, na pílula ("sem proficiência"). */
  meta?: string
  /** O aviso do item (a arma de duas mãos com o escudo). */
  warning?: string
  /** A conta da Ajuda (o ataque da arma). */
  help?: string
  checked: boolean
}

/** O que se escolhe dentro da opção: a arma "à escolha", o instrumento, o foco. */
export interface PickerView {
  title: string
  kind: 'radio' | 'checkbox'
  /** `list` para as armas, com o dano embaixo; `picks` para os nomes curtos. */
  layout: 'list' | 'picks'
  counter: ChoiceCounter
  /** A de N cheia: o motivo do bloqueio das livres. */
  limitReason?: string
  /** A nota em cima das opções: a ordem das armas com o escudo, o que é usar sem proficiência. */
  note?: string
  items: PickerItemView[]
  /** Os marcados, na ordem da ficha. */
  chosen: string[]
}

/** Uma escolha do equipamento inicial da classe ("(a) uma cota de malha ou (b) …", PHB p. 145). */
export interface ClassChoiceView {
  key: string
  index: number
  title: string
  counter: ChoiceCounter
  /** O escolhido, com a seção fechada. */
  summary?: string
  /** As opções; null na escolha de uma opção só, que já é ela (o símbolo sagrado do clérigo). */
  options: OptionView[] | null
  /** A opção marcada (ou a única); -1 sem nenhuma. */
  optionIndex: number
  /** O que se escolhe dentro da opção marcada. */
  picker: PickerView | null
  /** O que falta primeiro: a opção ou o que vem dentro dela. */
  missing: 'option' | 'pick' | null
  /** A opção marcada não está disponível ("se for proficiente", sem a proficiência): a seção pede a troca. */
  needsChange: boolean
}

/** O que a etapa precisa saber da ficha para descrever cada item, de uma vez. */
interface ChoiceContext {
  draft: CharacterDraft
  equipment: ClassStartingEquipment
  /** Os atributos finais para a conta da Ajuda; null com ela desligada ou sem os seis valores. */
  scores: FinalScores | null
  grantedTools: Set<string>
  instrumentFocus: boolean
}

const WEAPON_CATEGORY: Record<string, readonly [string, string]> = { simple: ['simples', 'simples'], martial: ['marcial', 'marciais'] }
const WEAPON_RANGE: Record<string, string> = { melee: 'corpo a corpo', ranged: 'à distância' }
const TOOL_CATEGORY: Record<ToolCategory, string> = {
  'musical-instrument': 'Instrumento musical',
  artisan: 'Ferramenta de artesão',
  'gaming-set': 'Conjunto de jogos',
  other: 'Ferramenta',
  vehicle: 'Veículo',
}
const TWO_HANDED_NOTE = 'Não dá para atacar com ela usando o escudo.'
const NOT_PROFICIENT = 'sem proficiência'

/** "Arma marcial", "Armas simples corpo a corpo", "Instrumento musical", "Símbolo Sagrado". */
function pickerTitle(item: FilterItem): string {
  if (item.kind === 'tool-filter') return TOOL_CATEGORY[item.category]
  if (item.kind === 'focus-group') return FOCUS_GROUP_LABEL[item.group]
  const plural = item.picks > 1 ? 1 : 0
  const category = item.filter.category ? [WEAPON_CATEGORY[item.filter.category][plural]] : []
  const range = item.filter.weaponType ? [WEAPON_RANGE[item.filter.weaponType]] : []
  return [plural ? `${item.picks} armas` : 'Arma', ...category, ...range].join(' ')
}

const proficiency = (has: boolean) => (has ? '' : ` · ${NOT_PROFICIENT}`)

/** O que um item fixo da opção é: a arma, a armadura, o pacote e a ferramenta sem proficiência. */
function describeItem(context: ChoiceContext, item: SpecificItem): { name: string; text: string } | null {
  const { draft } = context
  const weapon = getWeaponById(item.id)
  if (weapon) return { name: weapon.name, text: `${formatWeaponSummary(weapon)}${proficiency(hasWeaponProficiency(draft, weapon))}` }
  const armor = getArmorById(item.id)
  if (armor) return { name: armor.name, text: `${formatSheetArmorSummary(draft, armor)}${proficiency(hasArmorProficiency(draft, armor))}` }
  const pack = getPackById(item.id)
  if (pack) return { name: pack.name, text: formatPackContents(pack) }
  const tool = getToolById(item.id)
  if (tool && !context.grantedTools.has(tool.id)) {
    const focus = context.instrumentFocus && tool.category === 'musical-instrument'
    return { name: tool.name, text: `${NOT_PROFICIENT} — ${describeToolWithoutProficiency(focus)}` }
  }
  return null
}

/** Uma linha por item, com o nome dele; na opção de um item só, o nome da opção já é o dele. */
function describeItems(context: ChoiceContext, option: EquipmentOption): string[] {
  const lines = option.flatMap(item => (item.kind === 'specific' ? describeItem(context, item) ?? [] : []))
  return option.length === 1 ? lines.map(line => line.text) : lines.map(line => `${line.name}: ${line.text}`)
}

/** A opção tem armadura ou escudo: a escolha mexe na CA, e a Ajuda mostra a CA de cada opção dela. */
const changesArmor = (option: EquipmentOption) => option.some(item => item.kind === 'specific' && getArmorById(item.id) !== undefined)

/** As armas que a opção dá com a escolha feita: as fixas e as marcadas. */
function optionWeapons(option: EquipmentOption, pickedIds: readonly string[]): Weapon[] {
  return resolveOptionItems(option, [...pickedIds]).flatMap(item => getWeaponById(item.id) ?? [])
}

function optionView(context: ChoiceContext, choice: EquipmentChoice, index: number, optionIndex: number, resolution: ChoiceResolution | undefined): OptionView {
  const option = choice.options[optionIndex]
  const checked = resolution?.optionIndex === optionIndex
  const picked = resolution && checked ? resolution.pickedIds : []
  const help: string[] = []
  if (context.scores) {
    const draft = withClassOption(context.draft, index, optionIndex, picked)
    if (choice.options.some(changesArmor)) help.push(describeArmorClassHelp(draft, context.scores))
    for (const weapon of optionWeapons(option, picked)) {
      const attack = describeAttackHelp(draft, context.scores, weapon.id)
      if (attack) help.push(attack)
    }
  }
  const availability = getEquipmentOptionAvailability(context.draft, option)
  return {
    value: String(optionIndex),
    name: describeEquipmentOption(option),
    details: describeItems(context, option),
    help,
    checked,
    unavailable: availability.available ? undefined : availability.reason,
  }
}

/**
 * A arma "à escolha": com o escudo (o da opção, o fixo da classe, o de outra escolha), as de uma mão
 * vêm primeiro, e as de duas mãos ficam no fim, com a nota (fluxos F2, passo 9; Duas Mãos, p. 149).
 */
function weaponItems(context: ChoiceContext, item: Extract<FilterItem, { kind: 'weapon-filter' }>, index: number, optionIndex: number, chosen: readonly string[]) {
  const { draft, scores } = context
  const shield = getEquippedArmor({ ...draft.equipment, method: 'standard' }, context.equipment).hasShield
  const weapons = getWeaponsForFilter(item.filter)
  const twoHanded = (weapon: Weapon) => hasProperty(weapon, 'two-handed')
  const ordered = shield ? [...weapons.filter(weapon => !twoHanded(weapon)), ...weapons.filter(twoHanded)] : weapons
  const items = ordered.map((weapon): PickerItemView => ({
    value: weapon.id,
    name: weapon.name,
    line: `${formatWeaponSummary(weapon)}${proficiency(hasWeaponProficiency(draft, weapon))}`,
    warning: shield && twoHanded(weapon) ? TWO_HANDED_NOTE : undefined,
    help: scores ? describeAttackHelp(withClassOption(draft, index, optionIndex, [weapon.id]), scores, weapon.id) ?? undefined : undefined,
    checked: chosen.includes(weapon.id),
  }))
  const note = shield && weapons.some(twoHanded)
    ? 'Com o escudo, as de uma mão vêm primeiro: a de duas mãos pede as duas para atacar (PHB p. 149).'
    : undefined
  return { items, note }
}

function pickerView(context: ChoiceContext, item: FilterItem, index: number, optionIndex: number, pickedIds: readonly string[]): PickerView {
  const chosen = pickedIds.slice(0, item.picks)
  let items: PickerItemView[]
  let note: string | undefined
  if (item.kind === 'weapon-filter') {
    ({ items, note } = weaponItems(context, item, index, optionIndex, chosen))
  } else if (item.kind === 'tool-filter') {
    const tools = getToolsForCategory(item.category)
    items = tools.map(tool => ({
      value: tool.id,
      name: tool.name,
      meta: context.grantedTools.has(tool.id) ? undefined : NOT_PROFICIENT,
      checked: chosen.includes(tool.id),
    }))
    const focus = context.instrumentFocus && item.category === 'musical-instrument'
    if (items.some(tool => tool.meta)) note = `Sem proficiência, você ${describeToolWithoutProficiency(focus)} (PHB p. 156).`
  } else {
    items = getFocusGroupItems(item.group).map(focus => ({ value: focus.id, name: focus.name, checked: chosen.includes(focus.id) }))
  }
  return {
    title: pickerTitle(item),
    kind: item.picks > 1 ? 'checkbox' : 'radio',
    layout: item.kind === 'weapon-filter' ? 'list' : 'picks',
    counter: { chosen: chosen.length, total: item.picks },
    limitReason: item.picks > 1 ? `Já são ${item.picks}: desmarque uma para trocar.` : undefined,
    note,
    items,
    chosen,
  }
}

/** "Espada Longa + Escudo": a opção com o que foi escolhido dentro dela, quando está completa. */
function describeChosen(option: EquipmentOption, pickedIds: readonly string[]): string {
  if (pickedIds.length < requiredPicks(option)) return describeEquipmentOption(option)
  return resolveOptionItems(option, [...pickedIds])
    .map(item => (item.quantity > 1 ? `${item.quantity}× ${getItemName(item.id)}` : getItemName(item.id)))
    .join(' + ')
}

function classChoiceView(context: ChoiceContext, choice: EquipmentChoice, index: number, total: number): ClassChoiceView {
  const resolution = context.draft.equipment.classResolutions[index] ?? undefined
  const single = choice.options.length === 1
  const optionIndex = single ? 0 : resolution && resolution.optionIndex >= 0 && choice.options[resolution.optionIndex] ? resolution.optionIndex : -1
  const option = optionIndex >= 0 ? choice.options[optionIndex] : undefined
  // A escolha de uma opção só guarda os itens dela mesmo antes de a ficha ter a resolução.
  const pickedIds = option && (single || resolution?.optionIndex === optionIndex) ? resolution?.pickedIds ?? [] : []
  const filter = option?.find(isFilter)
  const required = option ? requiredPicks(option) : 0
  const picked = Math.min(pickedIds.length, required)
  const counter = single ? { chosen: picked, total: required } : { chosen: option ? 1 + picked : 0, total: 1 + required }
  const complete = option !== undefined && picked >= required
  const options = single ? null : choice.options.map((_, i) => optionView(context, choice, index, i, resolution))
  const needsChange = options?.some(o => o.checked && o.unavailable !== undefined) ?? false
  return {
    key: `class:${index}`,
    index,
    title: `Escolha ${index + 1} de ${total}`,
    counter,
    summary: option && (complete || !single) ? describeChosen(option, pickedIds) : undefined,
    options,
    optionIndex,
    picker: option && filter ? pickerView(context, filter, index, optionIndex, pickedIds) : null,
    missing: !option || needsChange ? 'option' : complete ? null : 'pick',
    needsChange,
  }
}

/**
 * As escolhas do equipamento inicial da classe (PHB p. 145; o de cada classe no capítulo dela): uma
 * seção por escolha, com as opções e, na opção que pede, o que se escolhe dentro dela.
 */
export function getClassChoiceViews(draft: CharacterDraft, equipment: ClassStartingEquipment, scores: FinalScores | null): ClassChoiceView[] {
  const context: ChoiceContext = {
    draft,
    equipment,
    scores,
    grantedTools: new Set(getAllGrantedTools(draft)),
    instrumentFocus: hasInstrumentSpellcastingFocus(draft),
  }
  return equipment.choices.map((choice, index) => classChoiceView(context, choice, index, equipment.choices.length))
}
