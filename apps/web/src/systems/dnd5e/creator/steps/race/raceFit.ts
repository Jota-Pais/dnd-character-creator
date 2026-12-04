import type { QuickBuild } from '@rpg/rules/systems/dnd5e/types/quickBuild'
import type { AbilityChoice, AbilityScore, Race, Subrace } from '@rpg/rules/systems/dnd5e/types/race'
import { ABILITY_LABELS, formatBonus } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getQuickBuildOptions } from '@rpg/rules/systems/dnd5e/utils/quickBuild'
import { getAbilityChoiceOptions, getAllChoices, getEffectiveAbilityBonuses } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'

/*
 * A Ajuda da etapa Raça (fluxos F2, passo 4): o que cada raça soma nos atributos que a Construção
 * Rápida da classe põe no maior valor e no segundo. Tudo sai de número do livro, os bônus da raça e a
 * Construção Rápida (PHB p. 11 e a seção de cada classe), e a tela mostra a conta, nunca uma opinião.
 */

/**
 * Os atributos que a Construção Rápida da classe põe no maior valor (`first`) e no segundo
 * (`second`). A opção que o livro liga a uma subclasse ("se você planeja adotar o arquétipo marcial
 * Cavaleiro Arcano") só conta com ela escolhida: sem ela, a Ajuda mediria um plano que a ficha não fez.
 */
export interface QuickAbilities {
  first: AbilityScore[]
  second: AbilityScore[]
}

export function getQuickAbilities(quickBuild: QuickBuild, subclassId: string | null): QuickAbilities {
  const pick = (rank: 'highest' | 'second') => {
    const options = getQuickBuildOptions(quickBuild, rank, subclassId)
    const usable = subclassId ? options : options.filter(option => !option.subclass)
    return [...new Set(usable.map(option => option.ability))]
  }
  return { first: pick('highest'), second: pick('second') }
}

/** O quanto a raça soma num atributo da Construção Rápida, e se é pelo bônus à escolha. */
export interface FitPart {
  ability: AbilityScore
  value: number
  viaChoice: boolean
}

export interface RaceFit {
  first: FitPart | null
  second: FitPart | null
  /** Para ordenar a lista: o maior atributo pesa mais que o segundo. */
  score: number
}

/**
 * O quanto a raça, com a sub-raça (ou a opção de base, `null`), soma no maior atributo e no segundo
 * da Construção Rápida. O bônus fixo conta onde está; o à escolha (o meio-elfo, o humano variante)
 * conta onde ele pode ir, um atributo por ponto da escolha, primeiro no maior.
 */
export function getAbilityFit(race: Race, subrace: Subrace | null, quick: QuickAbilities): RaceFit {
  const fixed = new Map<AbilityScore, number>()
  for (const bonus of getEffectiveAbilityBonuses(race, subrace, {})) fixed.set(bonus.ability, (fixed.get(bonus.ability) ?? 0) + bonus.value)
  const choice = getAllChoices(race, subrace).find((c): c is AbilityChoice => c.kind === 'ability')
  const choosable = choice ? getAbilityChoiceOptions(choice) : []
  let free = choice?.count ?? 0

  const best = (abilities: readonly AbilityScore[], skip?: AbilityScore): FitPart | null => {
    let top: FitPart | null = null
    for (const ability of abilities) {
      if (ability === skip) continue
      const viaChoice = free > 0 && choosable.includes(ability)
      const value = (fixed.get(ability) ?? 0) + (viaChoice && choice ? choice.value : 0)
      if (!top || value > top.value) top = { ability, value, viaChoice }
    }
    if (top?.viaChoice) free--
    return top
  }

  const first = best(quick.first)
  const second = best(quick.second, first?.ability)
  return { first, second, score: (first?.value ?? 0) * 10 + (second?.value ?? 0) }
}

/** As escolhas da raça: a opção de base (`null`) e cada sub-raça, cada sub-raça, ou a raça sozinha. */
export function getRaceCandidates(race: Race): (Subrace | null)[] {
  if (race.baseOption) return [null, ...race.subraces]
  return race.subraces.length > 0 ? race.subraces : [null]
}

/**
 * O melhor que a raça soma, e o nome da escolha que dá esse número quando ela muda a conta ("como
 * Anão da Montanha"). Quando todas as sub-raças somam o mesmo (o draconato), não cita nenhuma.
 */
export function getRaceFit(race: Race, quick: QuickAbilities): RaceFit & { as: string | null } {
  const all = getRaceCandidates(race).map(subrace => ({ subrace, fit: getAbilityFit(race, subrace, quick) }))
  const top = all.reduce((best, next) => (next.fit.score > best.fit.score ? next : best))
  const differs = all.some(candidate => candidate.fit.score !== top.fit.score)
  return { ...top.fit, as: differs ? (top.subrace?.name ?? race.baseOption?.name ?? null) : null }
}

const longName = (ability: AbilityScore) => ABILITY_LABELS[ability].long

/**
 * A linha da Ajuda: "+2 em Força e +2 em Constituição, como Anão da Montanha.", "+2 em Carisma e +1
 * em Destreza (à sua escolha)." ou "Não aumenta Força nem Constituição.".
 */
export function describeFit(fit: RaceFit, quick: QuickAbilities, as: string | null = null): string {
  const parts = [fit.first, fit.second].filter((part): part is FitPart => part != null && part.value > 0)
  if (parts.length === 0) return `Não aumenta ${joinPt([...new Set([...quick.first, ...quick.second])].map(longName), 'nem')}.`
  const amount = (part: FitPart) => `${formatBonus(part.value)} em ${longName(part.ability)}`
  const text =
    parts.length > 1 && parts.every(part => part.viaChoice)
      ? `${parts.map(amount).join(' e ')}, os dois à sua escolha`
      : parts.map(part => `${amount(part)}${part.viaChoice ? ' (à sua escolha)' : ''}`).join(' e ')
  return `${text}${as ? `, como ${as}` : ''}.`
}
