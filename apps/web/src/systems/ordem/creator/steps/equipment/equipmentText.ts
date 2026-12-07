import { countLabel } from '@rpg/rules/core/utils/text'
import type { OrdemEquipment } from '@rpg/rules/systems/ordem/types/equipment'
import { CATEGORY_ROMAN } from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { formatWeaponSummary } from '@rpg/rules/systems/ordem/utils/ordemWeaponUtils'

/** O número em romano, como o livro escreve categoria e ajuste de categoria ("+II"). */
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']

export function roman(n: number): string {
  return ROMAN[n] ?? String(n)
}

/** A categoria como a tela a diz: "categoria II". */
export function categoryName(category: number): string {
  return `categoria ${CATEGORY_ROMAN[category] ?? roman(category)}`
}

export function signed(n: number): string {
  return n >= 0 ? `+${n}` : `−${-n}`
}

export function spacesLabel(n: number): string {
  return countLabel(n, 'espaço', 'espaços')
}

/**
 * Os tipos de dano das armas, da letra para o nome. É o mapa do motor (`ordemWeaponUtils`), que não
 * o exporta: a tela repete as quatro letras da Tabela 3.2, e o "Fogo" do lança-chamas segue escrito.
 */
const DAMAGE_TYPES: Record<string, string> = { B: 'balístico', C: 'corte', I: 'impacto', P: 'perfuração' }

export function damageTypeName(type: string): string {
  return DAMAGE_TYPES[type] ?? type.toLowerCase()
}

/** O tipo de item, como a tela o separa (o catálogo e o cartão da unidade). */
export function itemKind(item: OrdemEquipment): string {
  if (item.type === 'weapon') return 'Arma'
  if (item.type === 'protection') return 'Proteção'
  if (item.type === 'accessory') return 'Acessório'
  if (item.type === 'explosive') return 'Explosivo'
  if (item.id.startsWith('municao-')) return 'Munição'
  if (item.paranormal) return 'Item paranormal'
  return 'Item geral'
}

/**
 * O que o item é, numa linha cada (os números da tabela, sem as modificações): o dano e o crítico da
 * arma com o resumo dela, a Defesa da proteção, a resistência a dano, o dano e a área do explosivo e o
 * que o item soma na carga.
 */
export function itemFacts(item: OrdemEquipment): string[] {
  const facts: string[] = []
  if (item.type === 'weapon') {
    facts.push(`Dano ${item.damage} ${damageTypeName(item.damageType)} · crítico ${item.critical}`)
    facts.push(formatWeaponSummary(item))
  }
  if (item.type === 'protection') facts.push(`Defesa +${item.defenseBonus}`)
  if (item.type === 'explosive') {
    const damage = item.damage ? `Dano ${item.damage}${item.damageType ? ` ${item.damageType}` : ''} · ` : ''
    facts.push(`${damage}área ${item.area} · alcance ${item.range}`)
    if (item.resistance) facts.push(`${item.resistance.skill}: ${item.resistance.effect}`)
  }
  if (item.damageResistance) {
    const against = item.damageResistanceLabel ? ` (${item.damageResistanceLabel})` : ''
    facts.push(`Resistência a dano ${item.damageResistance}${against}`)
  }
  if (item.carryBonus) facts.push(`+${spacesLabel(item.carryBonus)} na carga`)
  return facts
}
