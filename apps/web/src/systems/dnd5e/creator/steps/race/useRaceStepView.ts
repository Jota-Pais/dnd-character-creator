import { useMemo } from 'react'
import type { CharacterDraft, RaceChoiceSelections } from '@rpg/rules/systems/dnd5e/types/character'
import type { Race, RaceChoice, Subrace } from '@rpg/rules/systems/dnd5e/types/race'
import { ABILITY_LABELS } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getToolName } from '@rpg/rules/systems/dnd5e/utils/backgroundUtils'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { getFeat } from '@rpg/rules/systems/dnd5e/utils/featUtils'
import { getPrimaryLevel } from '@rpg/rules/systems/dnd5e/utils/multiclassUtils'
import { getQuickBuild } from '@rpg/rules/systems/dnd5e/utils/quickBuild'
import { RACES, getAllChoices, getLanguageName, getRace, getSubrace } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { getSpell } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import type { ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import { BEGINNER_RACES } from '../../../presentation/beginner'
import { useCharacterStore } from '../../../stores/characterStore'
import type { ChangeQuestion } from '../common/changeQuestion'
import { getCausedRepetitions } from '../common/repetitions'
import type { StepOption } from '../common/stepOption'
import { firstSentence } from '../common/text'
import { describeSubraceNote, getRaceFocus, skillName, type RaceFocusView } from './raceGains'
import { describeFit, getAbilityFit, getQuickAbilities, getRaceCandidates, getRaceFit, type QuickAbilities } from './raceFit'

export type { RaceFocusView, RaceGain } from './raceGains'

/** O que a Ajuda ligada mostra, além da linha e do nome: o destaque, o selo e a conta. */
interface HelpMarks {
  /** Em destaque (a borda e o fundo dourados). */
  suggested: boolean
  /** O selo: "Boa para começar", sem a classe, ou "Combina com Guerreiro". */
  badge: string | null
  /** O que a opção soma nos atributos da Construção Rápida da classe. */
  fit: string | null
}

/** Uma raça da lista. */
export interface RaceCatalogItem extends HelpMarks {
  id: string
  name: string
  /** A primeira frase do que a raça é. */
  line: string
}

export interface RaceCatalogView {
  items: RaceCatalogItem[]
  /** A faixa da Ajuda ligada, com o critério e a página. */
  help: string | null
}

/** Uma opção da sub-raça (ou da variação do humano), com o que ela acrescenta em `note`. */
export type SubraceOption = StepOption & HelpMarks

/** A escolha da sub-raça, embaixo do "Você ganha". */
export interface SubraceChoiceView {
  /** "Sub-raça", ou "Variação" na raça que vale sozinha (o humano, com o Padrão marcado). */
  title: string
  /** O mesmo no meio da frase, para a pergunta antes da troca: "a sub-raça", "a variação". */
  noun: string
  counter: ChoiceCounter
  help: string | null
  options: SubraceOption[]
}

export interface RaceStepView {
  raceId: string | null
  catalog: RaceCatalogView
  focus: RaceFocusView | null
  subrace: SubraceChoiceView | null
  /** O que trocar de raça ou de sub-raça apaga: as escolhas que ela abriu nas outras etapas. */
  losses: string[]
  /** A escolha de outra fonte que a raça passou a repetir ("Percepção, que a raça também dá, …"). */
  caused: string[]
}

/** A classe da ficha, para a Ajuda: o nome, a página da Construção Rápida e os atributos dela. */
export interface HelpContext {
  className: string
  page: number
  quick: QuickAbilities
}

function getHelpContext(draft: CharacterDraft): HelpContext | null {
  const cls = draft.class ? getClass(draft.class) : undefined
  const quickBuild = cls ? getQuickBuild(cls.id) : undefined
  if (!cls || !quickBuild) return null
  // A subclasse só conta já alcançada: abaixo do nível dela, a escolha guardada ainda não vale.
  const subclassId = draft.classChoices.subclass && getPrimaryLevel(draft) >= cls.subclassLevel ? draft.classChoices.subclass : null
  return { className: cls.name, page: quickBuild.page, quick: getQuickAbilities(quickBuild, subclassId) }
}

const NO_HELP: HelpMarks = { suggested: false, badge: null, fit: null }

const BEGINNER_HELP = 'As raças destacadas são as mais simples para começar. Escolha a classe antes, e a Ajuda mostra as que combinam com ela.'

/**
 * A lista das raças, na ordem do livro. Com a Ajuda e sem a classe, as mais simples para começar
 * vêm primeiro, com o selo. Com a classe, cada raça diz o que soma nos atributos que a Construção
 * Rápida põe em primeiro e em segundo, a lista vem nessa ordem, e as que mais somam no primeiro ficam
 * em destaque, com "Combina com Guerreiro" (fluxos F2, passo 4).
 */
export function getRaceCatalog(draft: CharacterDraft, help: boolean): RaceCatalogView {
  const base = (race: Race) => ({ id: race.id, name: race.name, line: firstSentence(race.description) })
  if (!help) return { items: RACES.map(race => ({ ...base(race), ...NO_HELP })), help: null }

  const context = getHelpContext(draft)
  if (!context) {
    const items = RACES.map(race => {
      const suggested = BEGINNER_RACES.has(race.id)
      return { ...base(race), suggested, badge: suggested ? 'Boa para começar' : null, fit: null }
    })
    return { items: [...items.filter(item => item.suggested), ...items.filter(item => !item.suggested)], help: BEGINNER_HELP }
  }

  const { className, page, quick } = context
  // A ordenação é estável: no empate, a ordem do livro.
  const fits = RACES.map(race => ({ race, fit: getRaceFit(race, quick) })).sort((a, b) => b.fit.score - a.fit.score)
  const maxFirst = Math.max(0, ...fits.map(({ fit }) => fit.first?.value ?? 0))
  const items = fits.map(({ race, fit }) => {
    const strong = maxFirst > 0 && fit.first?.value === maxFirst
    return { ...base(race), suggested: strong, badge: strong ? `Combina com ${className}` : null, fit: describeFit(fit, quick, fit.as) }
  })
  const first = joinPt(quick.first.map(ability => ABILITY_LABELS[ability].long), 'ou')
  return {
    items,
    help:
      maxFirst > 0
        ? `Em destaque, as raças que mais aumentam ${first}, o atributo que o livro põe em primeiro para ${className} (PHB p. ${page}). Embaixo de cada raça, o que ela soma nos atributos de ${className}.`
        : `Embaixo de cada raça, o que ela soma nos atributos que o livro sugere para ${className} (PHB p. ${page}).`,
  }
}

/**
 * A sub-raça, ou a variação do humano (a opção de base vale sozinha e vem marcada, p. 31). Com a
 * Ajuda e a classe, cada opção diz o que soma nos atributos da Construção Rápida, e a que soma mais
 * fica em destaque; quando todas somam o mesmo (o draconato), a faixa diz para escolher pelos traços.
 */
export function getSubraceChoice(race: Race, subrace: Subrace | null, context: HelpContext | null): SubraceChoiceView | null {
  if (race.subraces.length === 0) return null
  const candidates = getRaceCandidates(race)
  const fits = context ? candidates.map(candidate => getAbilityFit(race, candidate, context.quick)) : null
  const top = fits ? Math.max(...fits.map(fit => fit.score)) : 0
  const differs = !!fits && fits.some(fit => fit.score !== top)
  const options = candidates.map((candidate, index): SubraceOption => {
    const fit = fits?.[index]
    const strong = differs && fit?.score === top
    const marks: HelpMarks = context && fit
      ? { suggested: strong, badge: strong ? `Combina com ${context.className}` : null, fit: describeFit(fit, context.quick) }
      : NO_HELP
    return candidate
      ? { value: candidate.id, name: candidate.name, line: candidate.description, note: describeSubraceNote(candidate), checked: candidate.id === subrace?.id, ...marks }
      : // A opção de base leva o id da raça: nenhuma sub-raça o tem.
        { value: race.id, name: race.baseOption?.name ?? race.name, line: race.baseOption?.description, checked: !subrace, ...marks }
  })
  let help: string | null = null
  if (context) {
    const book = `o livro sugere para ${context.className} (PHB p. ${context.page})`
    help = differs ? `Em destaque, a que mais soma nos atributos que ${book}.` : `As opções somam o mesmo nos atributos que ${book}: escolha pelos traços.`
  }
  return {
    title: race.baseOption ? 'Variação' : 'Sub-raça',
    noun: race.baseOption ? 'a variação' : 'a sub-raça',
    counter: { chosen: options.some(option => option.checked) ? 1 : 0, total: 1 },
    help,
    options,
  }
}

/** O que se perde de uma escolha da raça, com o escolhido: "a perícia (Persuasão)". */
function describeChoiceLoss(choice: RaceChoice, selections: RaceChoiceSelections): string | null {
  const take = <T,>(ids: readonly T[] | undefined): T[] => (ids ?? []).slice(0, choice.count)
  const named = (one: string, many: string, names: string[]) => (names.length > 0 ? `${names.length === 1 ? one : many} (${joinPt(names)})` : null)
  switch (choice.kind) {
    case 'ability':
      return named(`o bônus de +${choice.value}`, `o bônus de +${choice.value}`, take(selections.abilityBonuses).map(a => ABILITY_LABELS[a].long))
    case 'skill':
      return named('a perícia', 'as perícias', take(selections.skills).map(skillName))
    case 'language':
      return named('o idioma', 'os idiomas', take(selections.languages).map(getLanguageName))
    case 'tool':
      return named('a ferramenta', 'as ferramentas', take(selections.tools).map(getToolName))
    case 'cantrip':
      return selections.cantrip ? `o truque (${getSpell(selections.cantrip)?.name ?? selections.cantrip})` : null
    case 'feat':
      return selections.feat ? `o talento (${getFeat(selections.feat)?.name ?? selections.feat})` : null
  }
}

/**
 * O que o `setRace` e o `setSubrace` da store apagam e a pessoa não veria sumir: as escolhas que a
 * raça abriu, que moram nas outras etapas (o bônus à escolha, a perícia, o idioma, o truque, o
 * talento). A sub-raça não entra: ela está na tela, e vai junto com a raça.
 */
export function getRaceChoiceLosses(draft: CharacterDraft): string[] {
  const race = draft.race ? getRace(draft.race) : undefined
  if (!race) return []
  const subrace = draft.subrace ? (getSubrace(race, draft.subrace) ?? null) : null
  return getAllChoices(race, subrace).flatMap(choice => describeChoiceLoss(choice, draft.raceChoices) ?? [])
}

/** A pergunta antes de trocar de raça, com o que se perde. */
export function describeRaceChange(from: string, to: string, losses: readonly string[]): ChangeQuestion {
  return {
    title: `Trocar ${from} por ${to}?`,
    text: `Trocar de raça apaga as escolhas que ela abriu nas outras etapas: ${joinPt(losses)}.`,
    confirmLabel: `Trocar por ${to}`,
    cancelLabel: `Manter ${from}`,
  }
}

/**
 * A pergunta antes de trocar a sub-raça (ou de escolher a primeira, quando a raça já abriu escolhas
 * nas outras etapas): a store apaga as escolhas da raça inteira, não só as da sub-raça.
 */
export function describeSubraceChange(what: string, from: string | null, to: string, losses: readonly string[]): ChangeQuestion {
  const text = `${from ? 'Trocar' : 'Escolher'} ${what} apaga as escolhas da raça nas outras etapas: ${joinPt(losses)}.`
  return from
    ? { title: `Trocar ${from} por ${to}?`, text, confirmLabel: `Trocar por ${to}`, cancelLabel: `Manter ${from}` }
    : { title: `Escolher ${to}?`, text, confirmLabel: `Escolher ${to}`, cancelLabel: 'Manter as escolhas' }
}

export function getRaceStepView(draft: CharacterDraft, help: boolean): RaceStepView {
  const race = draft.race ? getRace(draft.race) : undefined
  const subrace = race && draft.subrace ? (getSubrace(race, draft.subrace) ?? null) : null
  return {
    raceId: race?.id ?? null,
    catalog: getRaceCatalog(draft, help),
    focus: race ? getRaceFocus(race, subrace) : null,
    subrace: race ? getSubraceChoice(race, subrace, help ? getHelpContext(draft) : null) : null,
    losses: getRaceChoiceLosses(draft),
    caused: race ? getCausedRepetitions(draft, { kind: 'race' }) : [],
  }
}

/** A vista da etapa Raça, sobre o draft aberto e a Ajuda. */
export function useRaceStepView(help: boolean): RaceStepView {
  const draft = useCharacterStore(state => state.draft)
  return useMemo(() => getRaceStepView(draft, help), [draft, help])
}
