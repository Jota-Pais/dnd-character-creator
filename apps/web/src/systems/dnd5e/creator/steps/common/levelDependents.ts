import type { AsiChoice, HpMethod, SpellChoices } from '@rpg/rules/systems/dnd5e/types/character'

/** O que depende do nível numa classe da ficha: a primeira (os campos do draft) ou uma adicionada. */
interface LevelDependents {
  spellChoices: SpellChoices
  asiChoices: readonly AsiChoice[]
  hpRolls: readonly number[]
}

/**
 * O que a store apaga quando o nível numa classe muda, por extenso: as magias escolhidas, os
 * aprimoramentos e os pontos de vida rolados (no método de rolagem; no da média, eles não aparecem).
 */
export function describeLevelDependents({ spellChoices, asiChoices, hpRolls }: LevelDependents, hpMethod: HpMethod): string[] {
  const out: string[] = []
  if (spellChoices.cantrips.length + spellChoices.spells.length > 0) out.push('as magias escolhidas')
  if (asiChoices.some(Boolean)) out.push('os aprimoramentos')
  if (hpMethod === 'roll' && hpRolls.length > 0) out.push('os pontos de vida rolados')
  return out
}
