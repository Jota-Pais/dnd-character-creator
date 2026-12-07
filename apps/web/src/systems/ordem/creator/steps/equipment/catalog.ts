import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemEquipment } from '@rpg/rules/systems/ordem/types/equipment'
import { getFavoriteEquipmentReduction, getFavoriteWeaponReduction } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { EQUIPMENTS, getCatalogCategory, instanceItemId } from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { getOrigin } from '@rpg/rules/systems/ordem/utils/originUtils'
import { getTrilha } from '@rpg/rules/systems/ordem/utils/trilhaUtils'
import { matchesSearch } from '../../../../../core/utils/searchText'
import { checkFit, type FitCheck } from './equipmentFit'
import { addUnit } from './equipmentPatches'
import { categoryName, itemFacts, itemKind, roman, spacesLabel } from './equipmentText'
import { describeWeaponAttack, getProtectionDefense } from './units'

export type CatalogFilter = 'all' | 'weapon' | 'ammo' | 'protection' | 'accessory' | 'explosive' | 'paranormal' | 'general'

/** Os tipos do catálogo, na ordem do capítulo 3. */
export const CATALOG_FILTERS: readonly { value: CatalogFilter; name: string }[] = [
  { value: 'all', name: 'Todos' },
  { value: 'weapon', name: 'Armas' },
  { value: 'ammo', name: 'Munições' },
  { value: 'protection', name: 'Proteções' },
  { value: 'accessory', name: 'Acessórios' },
  { value: 'explosive', name: 'Explosivos' },
  { value: 'paranormal', name: 'Paranormais' },
  { value: 'general', name: 'Gerais' },
]

const KIND_FILTER: Record<string, CatalogFilter> = {
  Arma: 'weapon',
  Munição: 'ammo',
  Proteção: 'protection',
  Acessório: 'accessory',
  Explosivo: 'explosive',
  'Item paranormal': 'paranormal',
  'Item geral': 'general',
}

/** O "Adicionar como" do poder que reduz a categoria: o item que só cabe na patente com a redução. */
export interface CatalogFavorite {
  power: 'favoriteWeapon' | 'favoriteEquipment'
  label: string
}

export interface CatalogRow {
  id: string
  name: string
  filter: CatalogFilter
  /** "Arma · categoria I · 1 espaço". O livro não dá preço aos itens: a patente é que os libera. */
  line: string
  facts: string[]
  description: string | null
  owned: number
  /** Com a Ajuda: o ataque e o dano da arma, ou a Defesa da proteção, como a unidade nova teria. */
  help: string | null
  add: FitCheck
  favorite: CatalogFavorite | null
}

function favoriteFor(draft: OrdemCharacterDraft, item: OrdemEquipment): CatalogFavorite | null {
  if (item.type === 'weapon') {
    if (getFavoriteWeaponReduction(draft) === 0 || draft.favoriteWeapon === item.id) return null
    const name = getTrilha('annihilator')?.features.find(feature => feature.nex === 10)?.name ?? 'A Favorita'
    return { power: 'favoriteWeapon', label: `Adicionar como ${name}` }
  }
  if (getFavoriteEquipmentReduction(draft) === 0 || draft.favoriteEquipment === item.id) return null
  const name = (draft.origin && getOrigin(draft.origin)?.power.name) || 'Ferramentas Favoritas'
  return { power: 'favoriteEquipment', label: `Adicionar com ${name}` }
}

function describeCategory(draft: OrdemCharacterDraft, item: OrdemEquipment): string {
  const category = getCatalogCategory(draft, item)
  const reduced = category !== item.category ? ` (${roman(item.category)} do item, com a redução do poder)` : ''
  return `${categoryName(category)}${reduced}`
}

function getRow(draft: OrdemCharacterDraft, item: OrdemEquipment, help: boolean): CatalogRow {
  const { patch, uid } = addUnit(draft, item.id)
  const next = { ...draft, ...patch }
  const add = checkFit(draft, next)
  const favorite = add.ok ? null : favoriteFor(draft, item)
  const favoriteFits = favorite !== null && checkFit(draft, { ...draft, ...addUnit(draft, item.id, favorite.power).patch }).ok
  const kind = itemKind(item)
  let rowHelp: string | null = null
  if (help && item.type === 'weapon') rowHelp = describeWeaponAttack(next, uid, item)
  if (help && item.type === 'protection') rowHelp = `Defesa: +${getProtectionDefense(next, uid)} com ela.`
  return {
    id: item.id,
    name: item.name,
    filter: KIND_FILTER[kind] ?? 'general',
    line: `${kind} · ${describeCategory(draft, item)} · ${spacesLabel(item.spaces)}`,
    facts: itemFacts(item),
    description: item.description ?? null,
    owned: draft.equipmentChoices.filter(choice => instanceItemId(choice) === item.id).length,
    help: rowHelp,
    add,
    favorite: favoriteFits ? favorite : null,
  }
}

/** O catálogo inteiro, com o que cada item é e se cabe agora na patente e na carga. */
export function getCatalogRows(draft: OrdemCharacterDraft, help: boolean): CatalogRow[] {
  return EQUIPMENTS.map(item => getRow(draft, item, help))
}

/** O que o catálogo mostra: os do tipo que a busca acha, na ordem dos dados, até o limite. */
export function getShownRows(
  rows: readonly CatalogRow[],
  filter: CatalogFilter,
  query: string,
  limit: number,
): { shown: CatalogRow[]; found: number; more: number } {
  const matches = rows.filter(row => (filter === 'all' || row.filter === filter) && matchesSearch(`${row.name} ${row.line}`, query))
  return { shown: matches.slice(0, limit), found: matches.length, more: Math.max(0, matches.length - limit) }
}
