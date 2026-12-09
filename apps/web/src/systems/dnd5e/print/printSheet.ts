import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import { getRace, getSubrace } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { allClassEntries, formatClassLevelLabel } from '@rpg/rules/systems/dnd5e/utils/multiclassUtils'
import { getBackground } from '@rpg/rules/systems/dnd5e/utils/backgroundUtils'
import { calculateModifier } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getFinalAbilityScores } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { getKnownSpells, type KnownSpells } from '@rpg/rules/systems/dnd5e/utils/sheetModel'
import { getCasterEntries, type CasterEntry } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { getTotalHp } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'

/**
 * O que mais de uma seção da ficha impressa lê, contado uma vez só: os atributos finais (raça e
 * aprimoramentos), a multiclasse, os pontos de vida (o número em caixa e o "PV Atual: ___ / N" do
 * controle de sessão), as magias conhecidas por via e as classes que conjuram. Cada seção tira o
 * resto das funções do motor, as mesmas da Revisão e do jogo.
 */
export interface PrintSheet {
  draft: CharacterDraft
  /** O nível de personagem. */
  level: number
  finalScores: Record<AbilityScore, number>
  /** Mais de uma classe: cada bloco por classe leva o nome dela. */
  isMulticlass: boolean
  /** Sem classe, não há pontos de vida a contar. */
  hp: number | null
  known: KnownSpells
  casters: CasterEntry[]
}

export function buildPrintSheet(draft: CharacterDraft): PrintSheet {
  const finalScores = getFinalAbilityScores(draft)
  return {
    draft,
    level: draft.level ?? 1,
    finalScores,
    isMulticlass: allClassEntries(draft).length > 1,
    hp: draft.class && getClass(draft.class) ? getTotalHp(draft, calculateModifier(finalScores.CON)) : null,
    known: getKnownSpells(draft, finalScores),
    casters: getCasterEntries(draft),
  }
}

/** A linha de baixo do nome: a raça (ou a sub-raça), a classe com o nível e o antecedente. */
export function describeIdentity(draft: CharacterDraft): string {
  const race = draft.race ? getRace(draft.race) : undefined
  const subrace = race && draft.subrace ? getSubrace(race, draft.subrace) : undefined
  const background = draft.background ? getBackground(draft.background) : undefined
  return [
    subrace ? subrace.name : race?.name,
    formatClassLevelLabel(draft) ?? `Nível ${draft.level ?? 1}`,
    background?.name,
  ].filter(Boolean).join(' · ')
}
