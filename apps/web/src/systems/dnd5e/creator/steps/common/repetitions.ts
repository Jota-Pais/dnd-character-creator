import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { formatRepetitionCaused, getRepetitionsCausedBy, type ProficiencyOwner } from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'

/**
 * O que a raça ou o antecedente repetiu numa escolha de outra fonte (o antecedente trocado para o
 * Marinheiro, com Atletismo escolhido nas perícias da classe), com a frase pronta. A pendência é da
 * etapa Perícias e idiomas, onde mora toda escolha de perícia, ferramenta e idioma; a etapa da fonte
 * avisa, para quem acabou de trocar ver o que mudou lá (CLAUDE.md, "Proficiência repetida").
 */
export function getCausedRepetitions(draft: CharacterDraft, source: ProficiencyOwner): string[] {
  return getRepetitionsCausedBy(draft, source).map(repetition => formatRepetitionCaused(draft, repetition))
}
