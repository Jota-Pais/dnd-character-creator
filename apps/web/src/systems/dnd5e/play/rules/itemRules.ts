import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import type { ArmorCategory, WeaponCategory, WeaponType } from '@rpg/rules/systems/dnd5e/types/equipment'
import { getArmorById, getWeaponById } from '@rpg/rules/systems/dnd5e/utils/equipmentUtils'
import { getBagItemInfo } from '@rpg/rules/systems/dnd5e/utils/inventoryPlay'
import { formatSheetArmorSummary } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { formatWeaponSummary } from '@rpg/rules/systems/dnd5e/utils/weaponFormat'
import { flatSection } from './generalRules'
import { ruleExcerpt } from './ruleExcerpt'
import type { RuleEntry, RuleSection } from './ruleTypes'

/** A arma na folha, pela tabela de armas do livro: a categoria e o tipo. */
const WEAPON_KIND: Record<WeaponCategory, Record<WeaponType, string>> = {
  simple: { melee: 'Arma simples corpo a corpo', ranged: 'Arma simples à distância' },
  martial: { melee: 'Arma marcial corpo a corpo', ranged: 'Arma marcial à distância' },
}

/** A armadura na folha, pela tabela de armaduras do livro. */
const ARMOR_KIND: Record<ArmorCategory, string> = {
  light: 'Armadura leve',
  medium: 'Armadura média',
  heavy: 'Armadura pesada',
  shield: 'Escudo',
}

function itemEntry(id: string, name: string, kicker: string, text: string, line: string | null): RuleEntry {
  return { key: `item:${id}`, name, meta: null, line, detail: { kind: 'text', kicker, text, facts: [] } }
}

/**
 * Os itens com regra para ler, dos que o personagem carrega (`itemIds`, na ordem da bolsa): a arma com
 * o dano e as propriedades (`formatWeaponSummary`), a armadura e o escudo com a CA da ficha
 * (`formatSheetArmorSummary`, com a Maestria em Armadura Média, como a CA) e o item com o "Usar"
 * (a poção, o ácido, o kit de primeiros-socorros), com o resumo do livro. O resto da bolsa (a corda,
 * a munição, as ferramentas) não tem regra própria nos dados e fica só na bolsa da aba Estado.
 */
export function itemsSection(draft: CharacterDraft, itemIds: readonly string[]): RuleSection | null {
  const entries = [...new Set(itemIds)].flatMap(id => {
    const info = getBagItemInfo(id)
    const weapon = info?.kind === 'weapon' ? getWeaponById(id) : undefined
    if (info && weapon) {
      const summary = formatWeaponSummary(weapon)
      return [itemEntry(id, info.name, WEAPON_KIND[weapon.category][weapon.weaponType], summary, summary)]
    }
    const armor = info?.kind === 'armor' ? getArmorById(id) : undefined
    if (info && armor) {
      const summary = formatSheetArmorSummary(draft, armor)
      return [itemEntry(id, info.name, ARMOR_KIND[armor.category], summary, summary)]
    }
    if (info?.use) return [itemEntry(id, info.name, `Item · pág. ${info.use.page}`, info.use.summary, ruleExcerpt(info.use.summary))]
    return []
  })
  return entries.length > 0 ? flatSection('items', 'Itens', entries) : null
}
