import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { ALL_ABILITY_SCORES, formatMeters } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { formatArmorClassBreakdown } from '@rpg/rules/systems/dnd5e/utils/armorClassUtils'
import { getFinalAbilityScores } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { getSheetAttacks } from '@rpg/rules/systems/dnd5e/utils/attackUtils'
import type { FinalScores } from '@rpg/rules/systems/dnd5e/utils/classResourceUtils'
import { getArmorSpeedPenalty, getSheetArmorClass } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { formatAttackDamage } from '@rpg/rules/systems/dnd5e/utils/weaponFormat'

/** Os atributos finais, que a conta da Ajuda usa; null sem os seis valores, quando ela só pede que se distribuam. */
export function helpScoresOf(draft: CharacterDraft): FinalScores | null {
  if (!ALL_ABILITY_SCORES.every(ability => draft.abilityScores[ability] !== null)) return null
  return getFinalAbilityScores(draft)
}

/**
 * A ficha como ficaria com a opção `optionIndex` na escolha `index` da classe, no equipamento
 * inicial: é sobre ela que a Ajuda faz a conta, com as funções da ficha (a CA da Revisão, as linhas de
 * ataque). O resto do que já foi escolhido continua: a CA da armadura leva o escudo de outra escolha.
 */
export function withClassOption(draft: CharacterDraft, index: number, optionIndex: number, pickedIds: readonly string[]): CharacterDraft {
  const classResolutions = [...draft.equipment.classResolutions]
  classResolutions[index] = { optionIndex, pickedIds: [...pickedIds] }
  return { ...draft, equipment: { ...draft.equipment, method: 'standard', classResolutions } }
}

/**
 * A CA da ficha, com a conta aberta ("CA 18: 16 (Cota de Malha) + 2 (Escudo)") e, quando a armadura
 * pede uma Força que o personagem não tem, o que acontece com o deslocamento (p. 146).
 */
export function describeArmorClassHelp(draft: CharacterDraft, scores: FinalScores): string {
  const armorClass = getSheetArmorClass(draft, scores)
  const breakdown = formatArmorClassBreakdown(armorClass)
  const text = armorClass.components.length > 1 ? `CA ${armorClass.value}: ${breakdown}` : `CA ${breakdown}`
  const penalty = getArmorSpeedPenalty(draft, scores)
  if (!penalty) return text
  const why = `${penalty.armor} pede Força ${penalty.strengthRequirement}, e você tem ${penalty.strength}`
  return penalty.ignoredBy
    ? `${text}; ${why}, mas ${penalty.ignoredBy} ignora a redução do deslocamento`
    : `${text}; ${why}: o deslocamento cai ${formatMeters(penalty.value)}`
}

/** O ataque da arma na ficha: "Espada Longa: +5 para acertar, 1d8+3 cortante (1d10+3 a duas mãos)". */
export function describeAttackHelp(draft: CharacterDraft, scores: FinalScores, weaponId: string): string | null {
  const attack = getSheetAttacks(draft, scores).find(line => line.key === weaponId)
  return attack ? `${attack.name}: ${attack.attackBonus} para acertar, ${formatAttackDamage(attack)}` : null
}
