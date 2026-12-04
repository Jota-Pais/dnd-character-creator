import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import type { QuickBuild, QuickBuildAbility } from '@rpg/rules/systems/dnd5e/types/quickBuild'
import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { getPrimaryLevel } from '@rpg/rules/systems/dnd5e/utils/multiclassUtils'
import { getQuickBuild, getQuickBuildOptions } from '@rpg/rules/systems/dnd5e/utils/quickBuild'

/*
 * A Construção Rápida da classe na Ajuda das etapas Raça e Atributos (PHB p. 11 e a seção de cada
 * classe): onde o livro põe o maior valor de habilidade e o segundo. Tudo sai do livro, com a página.
 */

/**
 * As opções do livro que valem para a ficha, no maior valor (`first`) e no segundo (`second`), com a
 * condição de cada uma. A opção que o livro liga a uma subclasse ("se você planeja adotar o arquétipo
 * marcial Cavaleiro Arcano") só conta com ela escolhida: sem ela, a Ajuda mediria um plano que a
 * ficha não fez.
 */
export interface QuickOptions {
  first: QuickBuildAbility[]
  second: QuickBuildAbility[]
}

export function getQuickOptions(quickBuild: QuickBuild, subclassId: string | null): QuickOptions {
  const pick = (rank: 'highest' | 'second') => {
    const options = getQuickBuildOptions(quickBuild, rank, subclassId)
    return subclassId ? options : options.filter(option => !option.subclass)
  }
  return { first: pick('highest'), second: pick('second') }
}

/** Só os atributos das opções, sem repetir. */
export interface QuickAbilities {
  first: AbilityScore[]
  second: AbilityScore[]
}

export function getQuickAbilities(quickBuild: QuickBuild, subclassId: string | null): QuickAbilities {
  const { first, second } = getQuickOptions(quickBuild, subclassId)
  const abilities = (options: readonly QuickBuildAbility[]) => [...new Set(options.map(option => option.ability))]
  return { first: abilities(first), second: abilities(second) }
}

/** A classe da ficha, para a Ajuda: o nome, a Construção Rápida dela e as opções que valem. */
export interface HelpContext {
  className: string
  page: number
  quickBuild: QuickBuild
  options: QuickOptions
  quick: QuickAbilities
}

/** A Ajuda da classe da ficha; sem a classe, nada. */
export function getHelpContext(draft: CharacterDraft): HelpContext | null {
  const cls = draft.class ? getClass(draft.class) : undefined
  const quickBuild = cls ? getQuickBuild(cls.id) : undefined
  if (!cls || !quickBuild) return null
  // A subclasse só conta já alcançada: abaixo do nível dela, a escolha guardada ainda não vale.
  const subclassId = draft.classChoices.subclass && getPrimaryLevel(draft) >= cls.subclassLevel ? draft.classChoices.subclass : null
  return {
    className: cls.name,
    page: quickBuild.page,
    quickBuild,
    options: getQuickOptions(quickBuild, subclassId),
    quick: getQuickAbilities(quickBuild, subclassId),
  }
}
