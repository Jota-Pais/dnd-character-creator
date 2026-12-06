import { useMemo } from 'react'
import type { Background, BackgroundChoice, BackgroundToolChoice } from '@rpg/rules/systems/dnd5e/types/background'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import {
  BACKGROUNDS,
  getBackground,
  getBackgroundItemChoices,
  getChosenBackgroundItem,
  getSkillName,
  getToolName,
} from '@rpg/rules/systems/dnd5e/utils/backgroundUtils'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { toolWords } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { getItemName } from '@rpg/rules/systems/dnd5e/utils/equipmentUtils'
import { getBackgroundFixedOverlaps, getBackgroundSubstitutes } from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'
import { getQuickBuild } from '@rpg/rules/systems/dnd5e/utils/quickBuild'
import { getLanguageName } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import type { GainItem } from '../../../../../core/ui/content/GainList'
import { useCharacterStore } from '../../../stores/characterStore'
import type { ChangeQuestion } from '../../../../../core/ui/creator/changeQuestion'
import { describeChoicesByStep, type ChoicesInStep } from '../common/choicesByStep'
import { getCausedRepetitions } from '../common/repetitions'
import { firstSentence } from '../../../../../core/utils/firstSentence'

/** Um antecedente da lista. */
export interface BackgroundCatalogItem {
  id: string
  name: string
  /** A primeira frase do que o antecedente é. */
  line: string
  /** As perícias que ele dá, embaixo da linha. */
  note: string
  /** A sugestão do livro para a classe, em destaque, com a Ajuda ligada. */
  suggested: boolean
  badge: string | null
}

export interface BackgroundCatalogView {
  items: BackgroundCatalogItem[]
  /** A faixa da Ajuda ligada, com a página. */
  help: string | null
}

/** O antecedente escolhido, como a etapa o mostra no lugar da lista. */
export interface BackgroundFocusView {
  name: string
  lead: string
  /** Com a Ajuda, a faixa que diz que este é o que o livro sugere para a classe. */
  help: string | null
  gains: GainItem[]
  /** A característica e, quando o livro a dá, a variante, com o texto inteiro. */
  features: { name: string; text: string }[]
  /** A perícia ou a ferramenta fixa que outra fonte também dá, e a troca que o livro deixa fazer. */
  overlapNote: string | null
  /** Onde ficam as escolhas que o antecedente abre, pelas etapas donas delas. */
  choicesNote: string | null
}

export interface BackgroundStepView {
  backgroundId: string | null
  catalog: BackgroundCatalogView
  focus: BackgroundFocusView | null
  /** O que trocar de antecedente apaga: as escolhas que ele abriu nas outras etapas. */
  losses: string[]
  /** A escolha de outra fonte que o antecedente passou a repetir, com a frase pronta. */
  caused: string[]
}

/** A sugestão da Construção Rápida da classe da ficha: o antecedente e a página. */
interface Suggestion {
  className: string
  page: number
  backgroundId: string
}

function getSuggestion(draft: CharacterDraft): Suggestion | null {
  const cls = draft.class ? getClass(draft.class) : undefined
  const quickBuild = cls ? getQuickBuild(cls.id) : undefined
  return cls && quickBuild ? { className: cls.name, page: quickBuild.page, backgroundId: quickBuild.background } : null
}

const isToolChoice = (choice: BackgroundChoice): choice is BackgroundToolChoice => choice.kind === 'tool-choice'
const countOf = (choices: readonly BackgroundChoice[], kind: BackgroundChoice['kind']) =>
  choices.filter(choice => choice.kind === kind).reduce((sum, choice) => sum + choice.count, 0)

const NO_CLASS_HELP = 'Escolha a classe antes, e a Ajuda mostra o antecedente que o livro sugere para ela.'

/**
 * A lista dos antecedentes, na ordem do livro, cada um com as perícias que dá. Com a Ajuda e a
 * classe, o que a Construção Rápida dela sugere vem primeiro, em destaque, com "Sugestão do livro"
 * (fluxos F2, passo 5).
 */
export function getBackgroundCatalog(draft: CharacterDraft, help: boolean): BackgroundCatalogView {
  const items = BACKGROUNDS.map(
    (background): BackgroundCatalogItem => ({
      id: background.id,
      name: background.name,
      line: firstSentence(background.description),
      note: `Perícias: ${joinPt(background.skillProficiencies.map(getSkillName))}`,
      suggested: false,
      badge: null,
    }),
  )
  if (!help) return { items, help: null }
  if (!draft.class) return { items, help: NO_CLASS_HELP }
  const suggestion = getSuggestion(draft)
  const suggested = suggestion ? items.find(item => item.id === suggestion.backgroundId) : undefined
  if (!suggestion || !suggested) return { items, help: null }
  return {
    items: [{ ...suggested, suggested: true, badge: 'Sugestão do livro' }, ...items.filter(item => item !== suggested)],
    help: `O livro sugere ${suggested.name} para ${suggestion.className} (PHB p. ${suggestion.page}).`,
  }
}

/** O "Você ganha" do antecedente: as perícias sempre; as ferramentas e os idiomas, quando ele os dá. */
export function getBackgroundGains(background: Background): GainItem[] {
  const toolChoices = background.choices.filter(isToolChoice).map(choice => {
    const [one, many] = toolWords(choice.from)
    return `${choice.count} ${choice.count === 1 ? one : many} à sua escolha`
  })
  const tools = [...background.toolProficiencies.map(getToolName), ...toolChoices]
  const languages = countOf(background.choices, 'language-choice')
  const rows: (GainItem | null)[] = [
    { label: 'Perícias', value: joinPt(background.skillProficiencies.map(getSkillName)) },
    tools.length > 0 ? { label: 'Ferramentas', value: joinPt(tools) } : null,
    languages > 0 ? { label: 'Idiomas', value: `${languages} à sua escolha` } : null,
  ]
  return rows.filter((row): row is GainItem => row !== null)
}

/** "Na etapa Perícias e idiomas, você escolhe a ferramenta e o idioma. Na etapa Equipamento, o item." */
export function describeBackgroundChoices(background: Background): string | null {
  const tools = countOf(background.choices, 'tool-choice')
  const languages = countOf(background.choices, 'language-choice')
  const items = getBackgroundItemChoices(background).length
  const entries: (ChoicesInStep | null)[] = [
    tools > 0 ? { step: 'proficiencies', words: [tools === 1 ? 'a ferramenta' : 'as ferramentas'] } : null,
    languages > 0 ? { step: 'proficiencies', words: [languages === 1 ? 'o idioma' : 'os idiomas'] } : null,
    items > 0 ? { step: 'equipment', words: [items === 1 ? 'o item' : 'os itens'] } : null,
  ]
  return describeChoicesByStep(entries.filter((entry): entry is ChoicesInStep => entry !== null))
}

/**
 * A perícia ou a ferramenta fixa do antecedente que a raça ou a classe também dá fixa: "O antecedente
 * repete Intimidação, que você já tem da raça Meio-Orc." O livro deixa escolher outra do mesmo tipo
 * no lugar (PHB p. 127), e a escolha, opcional, fica na etapa Perícias e idiomas.
 */
export function describeOverlaps(draft: CharacterDraft): string | null {
  const { skills, tools } = getBackgroundFixedOverlaps(draft)
  if (skills.length === 0 && tools.length === 0) return null
  // O "que você já tem" serve a qualquer nome: "Ferramentas de Ladrão vem" não concordaria.
  const repeated = [
    ...skills.map(overlap => `${getSkillName(overlap.id)}, que você já tem ${overlap.source}`),
    ...tools.map(overlap => `${getToolName(overlap.id)}, que você já tem ${overlap.source}`),
  ]
  const other = (count: number, one: string, many: string) => (count === 0 ? [] : [count === 1 ? `outra ${one}` : `outras ${count} ${many}`])
  const instead = joinPt([...other(skills.length, 'perícia', 'perícias'), ...other(tools.length, 'ferramenta', 'ferramentas')])
  return `O antecedente repete ${repeated.join(', e ')}. Pelo livro, você pode escolher ${instead} no lugar, na etapa Perícias e idiomas (PHB p. 127).`
}

/** O antecedente escolhido. */
export function getBackgroundFocus(draft: CharacterDraft, background: Background, help: boolean): BackgroundFocusView {
  const suggestion = help ? getSuggestion(draft) : null
  return {
    name: background.name,
    lead: background.description,
    help:
      suggestion?.backgroundId === background.id
        ? `É o antecedente que o livro sugere para ${suggestion.className} (PHB p. ${suggestion.page}).`
        : null,
    gains: getBackgroundGains(background),
    features: [
      { name: background.feature.name, text: background.feature.description },
      ...(background.variant ? [{ name: 'Variante', text: background.variant }] : []),
    ],
    overlapNote: describeOverlaps(draft),
    choicesNote: describeBackgroundChoices(background),
  }
}

/** "as ferramentas (Ferramentas de Ferreiro)", ou nada sem o escolhido. */
function named(one: string, many: string, names: readonly string[]): string | null {
  return names.length > 0 ? `${names.length === 1 ? one : many} (${joinPt(names)})` : null
}

/**
 * O que o `setBackground` da store apaga e a pessoa não veria sumir: as escolhas que o antecedente
 * abriu nas outras etapas (a ferramenta, os idiomas, a troca da repetida e os itens), cada uma com o
 * escolhido, até o que ele deixa escolher.
 */
export function getBackgroundChoiceLosses(draft: CharacterDraft): string[] {
  const background = draft.background ? getBackground(draft.background) : undefined
  if (!background) return []
  const choices = draft.backgroundChoices
  const substitutes = getBackgroundSubstitutes(draft)
  const items = getBackgroundItemChoices(background).flatMap(item => {
    const id = getChosenBackgroundItem(item, choices)
    return id ? [getItemName(id)] : []
  })
  const losses = [
    named('a ferramenta', 'as ferramentas', (choices.tools ?? []).slice(0, countOf(background.choices, 'tool-choice')).map(getToolName)),
    named('o idioma', 'os idiomas', (choices.languages ?? []).slice(0, countOf(background.choices, 'language-choice')).map(getLanguageName)),
    named('a perícia no lugar da repetida', 'as perícias no lugar das repetidas', substitutes.skills.map(getSkillName)),
    named('a ferramenta no lugar da repetida', 'as ferramentas no lugar das repetidas', substitutes.tools.map(getToolName)),
    named('o item', 'os itens', items),
  ]
  return losses.filter((loss): loss is string => loss !== null)
}

/** A pergunta antes de trocar de antecedente, com o que se perde. */
export function describeBackgroundChange(from: string, to: string, losses: readonly string[]): ChangeQuestion {
  return {
    title: `Trocar ${from} por ${to}?`,
    text: `Trocar de antecedente apaga as escolhas que ele abriu nas outras etapas: ${joinPt(losses)}.`,
    confirmLabel: `Trocar por ${to}`,
    cancelLabel: `Manter ${from}`,
  }
}

export function getBackgroundStepView(draft: CharacterDraft, help: boolean): BackgroundStepView {
  const background = draft.background ? getBackground(draft.background) : undefined
  return {
    backgroundId: background?.id ?? null,
    catalog: getBackgroundCatalog(draft, help),
    focus: background ? getBackgroundFocus(draft, background, help) : null,
    losses: getBackgroundChoiceLosses(draft),
    caused: background ? getCausedRepetitions(draft, { kind: 'background' }) : [],
  }
}

/** A vista da etapa Antecedente, sobre o draft aberto e a Ajuda. */
export function useBackgroundStepView(help: boolean): BackgroundStepView {
  const draft = useCharacterStore(state => state.draft)
  return useMemo(() => getBackgroundStepView(draft, help), [draft, help])
}
