import type { AbilityMethod, CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import type { QuickBuildAbility } from '@rpg/rules/systems/dnd5e/types/quickBuild'
import type { AbilityChoice, AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import { ABILITY_LABELS, getPointBuyCost } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getAbilityChoiceOptions, getAllChoices, getRace, getSubrace } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import type { ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import { formatSigned } from '../../../../../core/utils/formatSigned'
import { getHelpContext } from '../common/quickHelp'

/*
 * A Ajuda da etapa Atributos (fluxos F2, passo 6): só o que a Construção Rápida da classe diz, o maior
 * valor e o segundo, com a página. No arranjo e na rolagem, um toque põe os dois; os outros quatro
 * ficam para a pessoa. No bônus racial à escolha, os atributos do livro ficam em destaque.
 */

const abilityName = (ability: AbilityScore) => ABILITY_LABELS[ability].long

/** Um botão da sugestão: o maior valor em `first` e o segundo em `second`. */
export interface QuickSuggestion {
  first: AbilityScore
  second: AbilityScore
  /** O nome do botão: "Pôr 15 em Força e 14 em Constituição". */
  label: string
  /** A condição do livro, quando a classe tem mais de uma opção ("armas corpo-a-corpo"). */
  line: string | null
}

export interface AbilitiesHelpView {
  /** A faixa da Ajuda: onde o livro põe os dois maiores, com a página. */
  text: string
  /** Os botões que põem a sugestão (o arranjo e a rolagem depois de rolar); vazio nos outros métodos. */
  suggestions: QuickSuggestion[]
}

const NO_CLASS_HELP = 'Escolha a classe antes, e a Ajuda mostra onde o livro sugere pôr os maiores valores.'

/** A condição de uma opção, sem a da subclasse: com ela, a subclasse já foi escolhida. */
const condition = (option: QuickBuildAbility) => (option.subclass ? null : (option.when ?? null))

/** As combinações do maior com o segundo, cada uma com o que o livro diz dela. */
function getSuggestions(first: readonly QuickBuildAbility[], second: readonly QuickBuildAbility[], pool: readonly number[]): QuickSuggestion[] {
  if (pool.length < 2) return []
  return first.flatMap(top =>
    second
      .filter(next => next.ability !== top.ability)
      .map(next => {
        const conditions = [condition(top), condition(next)].filter((text): text is string => !!text)
        return {
          first: top.ability,
          second: next.ability,
          label: `Pôr ${pool[0]} em ${abilityName(top.ability)} e ${pool[1]} em ${abilityName(next.ability)}`,
          line: conditions.length > 0 ? conditions.join('; ') : null,
        }
      }),
  )
}

/** O que o método acrescenta à faixa, quando a sugestão não vira botão. */
function methodHint(method: AbilityMethod, pool: readonly number[]): string | null {
  if (method === 'roll' && pool.length === 0) return 'Depois de rolar, um toque põe nesses atributos os dois maiores valores.'
  if (method === 'point-buy') return `Na compra, o 15 custa ${getPointBuyCost(15)} pontos e o 14, ${getPointBuyCost(14)}.`
  return null
}

/**
 * A Ajuda ligada: sem a classe, o pedido da classe; com ela, onde o livro sugere os dois maiores
 * valores e, no arranjo e na rolagem, os botões que os põem.
 */
export function getAbilitiesHelp(draft: CharacterDraft, method: AbilityMethod, pool: readonly number[]): AbilitiesHelpView {
  const context = getHelpContext(draft)
  if (!context) return { text: NO_CLASS_HELP, suggestions: [] }
  const { options, page, quickBuild } = context
  const names = (list: readonly QuickBuildAbility[]) => joinPt([...new Set(list.map(option => abilityName(option.ability)))], 'ou')
  const text = [
    `O livro sugere o maior valor em ${names(options.first)} e o segundo em ${names(options.second)} (PHB p. ${page}).`,
    quickBuild.note,
    methodHint(method, pool),
  ]
    .filter(Boolean)
    .join(' ')
  return { text, suggestions: getSuggestions(options.first, options.second, pool) }
}

/** O bônus de atributo à escolha da raça (o meio-elfo, o humano variante). */
export interface RaceBonusView {
  /**
   * "Bônus da raça: +1 em 2 atributos". A raça é a da etapa Raça; o nome da sub-raça ("Humano
   * (Variante)") só alongaria o título.
   */
  title: string
  counter: ChoiceCounter
  /** Escolha de 1 é rádio; a de N, caixa. */
  kind: 'radio' | 'checkbox'
  count: number
  /** A faixa da Ajuda: os atributos da Construção Rápida em destaque. */
  help: string | null
  items: { value: AbilityScore; name: string; checked: boolean; suggested: boolean }[]
}

export function getRaceBonus(draft: CharacterDraft, help: boolean): RaceBonusView | null {
  const race = draft.race ? getRace(draft.race) : undefined
  if (!race) return null
  const subrace = draft.subrace ? (getSubrace(race, draft.subrace) ?? null) : null
  const choice = getAllChoices(race, subrace).find((item): item is AbilityChoice => item.kind === 'ability')
  if (!choice) return null
  const selected = draft.raceChoices.abilityBonuses ?? []
  const options = getAbilityChoiceOptions(choice)
  const context = help ? getHelpContext(draft) : null
  const marked = new Set<AbilityScore>(context ? [...context.quick.first, ...context.quick.second] : [])
  const anyMarked = options.some(ability => marked.has(ability))
  return {
    title: `Bônus da raça: ${formatSigned(choice.value)} em ${choice.count === 1 ? '1 atributo' : `${choice.count} atributos`}`,
    counter: { chosen: selected.length, total: choice.count },
    kind: choice.count === 1 ? 'radio' : 'checkbox',
    count: choice.count,
    help:
      context && anyMarked
        ? `Em destaque, os atributos que o livro põe em primeiro e em segundo para ${context.className} (PHB p. ${context.page}).`
        : null,
    items: options.map(ability => ({ value: ability, name: abilityName(ability), checked: selected.includes(ability), suggested: marked.has(ability) })),
  }
}
