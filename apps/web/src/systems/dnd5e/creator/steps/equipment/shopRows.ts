import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import type { InventoryItem } from '@rpg/rules/systems/dnd5e/types/equipment'
import {
  formatCoins, formatPackContents, getArmorById, getPackById, getShopCatalog, getWeaponById, type ShopCategory,
} from '@rpg/rules/systems/dnd5e/utils/equipmentUtils'
import { hasArmorProficiency, hasWeaponProficiency } from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'
import { formatSheetArmorSummary } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { formatWeaponSummary } from '@rpg/rules/systems/dnd5e/utils/weaponFormat'
import { getVisibleChoices, type VisibleChoices } from '../../../../../core/ui/creator/searchChoices'
import type { StepOption } from '../../../../../core/ui/creator/stepOption'

/** O tipo de item que a loja mostra: um do capítulo 5 ou todos. */
export type ShopFilter = ShopCategory | 'all'

export const SHOP_FILTERS: readonly { value: ShopFilter; name: string }[] = [
  { value: 'all', name: 'Todos' },
  { value: 'Armas', name: 'Armas' },
  { value: 'Armaduras', name: 'Armaduras' },
  { value: 'Equipamento', name: 'Equipamento' },
  { value: 'Ferramentas', name: 'Ferramentas' },
  { value: 'Pacotes', name: 'Pacotes' },
  { value: 'Montarias', name: 'Montarias' },
]

/** Um item da loja: o preço em `line` e o que ele é em `note`; `checked` com algum comprado. */
export interface ShopRow extends StepOption {
  category: ShopCategory
  /** O preço de um, em cobre. */
  cost: number
  quantity: number
  /** Até onde o "+" vai: os comprados e os que o ouro que sobra paga. */
  max: number
}

const CATALOG = getShopCatalog()
const NOT_PROFICIENT = 'sem proficiência'

/** O que o item é, como nas opções da classe: a arma, a armadura e o conteúdo do pacote. */
function describeShopItem(draft: CharacterDraft, id: string): string | undefined {
  const weapon = getWeaponById(id)
  if (weapon) return `${formatWeaponSummary(weapon)}${hasWeaponProficiency(draft, weapon) ? '' : ` · ${NOT_PROFICIENT}`}`
  const armor = getArmorById(id)
  if (armor) return `${formatSheetArmorSummary(draft, armor)}${hasArmorProficiency(draft, armor) ? '' : ` · ${NOT_PROFICIENT}`}`
  const pack = getPackById(id)
  return pack ? formatPackContents(pack) : undefined
}

/**
 * O catálogo da compra (os itens com preço no capítulo 5), com o que já foi comprado e até onde o ouro
 * paga: o "+" de cada item só vai até onde o que sobra cobre o preço, como o criador antigo fazia. O
 * preço sai em moedas, como na tabela do livro e no ouro que sobra ("10 po", não "1 ppt").
 */
export function getShopRows(draft: CharacterDraft, remainingCopper: number): ShopRow[] {
  const quantities = new Map(draft.equipment.purchasedItems.map(item => [item.itemId, item.quantity]))
  return CATALOG.map(item => {
    const quantity = quantities.get(item.id) ?? 0
    const room = item.costCopper > 0 ? Math.max(0, Math.floor(remainingCopper / item.costCopper)) : 1
    return {
      value: item.id,
      name: item.name,
      line: formatCoins(item.costCopper),
      note: describeShopItem(draft, item.id),
      checked: quantity > 0,
      category: item.category,
      cost: item.costCopper,
      quantity,
      max: quantity + room,
    }
  })
}

/**
 * O que a loja mostra: os comprados no topo (fixados quando a busca ou o tipo mudou pela última vez,
 * para a linha tocada não pular) e, depois, os do tipo que a busca acha, até o limite.
 */
export function getShownShopRows(
  rows: readonly ShopRow[],
  filter: ShopFilter,
  query: string,
  pinned: ReadonlySet<string>,
  limit: number,
): VisibleChoices<ShopRow> {
  const inFilter = filter === 'all' ? rows : rows.filter(row => row.category === filter || pinned.has(row.value))
  return getVisibleChoices(inFilter, query, pinned, limit)
}

/** Os comprados agora: os que ficam no topo da loja. */
export function pinPurchased(purchased: readonly InventoryItem[]): Set<string> {
  return new Set(purchased.filter(item => item.quantity > 0).map(item => item.itemId))
}
