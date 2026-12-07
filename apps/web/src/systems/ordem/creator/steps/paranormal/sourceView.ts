import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft, ParanormalPowerChoice, ParanormalSourceKey } from '@rpg/rules/systems/ordem/types/character'
import type { ParanormalPower } from '@rpg/rules/systems/ordem/types/paranormalPower'
import type { OrdemElement, ParanormalElement } from '@rpg/rules/systems/ordem/types/ritual'
import { getOrdemClass } from '@rpg/rules/systems/ordem/utils/classUtils'
import { getOrigin } from '@rpg/rules/systems/ordem/utils/originUtils'
import {
  getAvailableParanormalPowers,
  getLearnRitualMaxCircle,
  getParanormalPower,
  isParanormalElement,
  type ParanormalInstance,
  type ParanormalPowerOption,
} from '@rpg/rules/systems/ordem/utils/paranormalPowerUtils'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { ELEMENT_NAMES, getRitualById } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import type { ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import { describeElementCounts, elementChoice, type ElementChoiceView } from '../progression/elementChoice'
import { elementName, sentence, withPeriod, type PowerOptionView } from '../progression/powerView'
import type { ReadingLine, ReadingView } from '../progression/reading'
import { getExpansionView, targetLosses, targetProblem, type ExpansionPending, type ExpansionView } from './expansionView'

/** Um poder paranormal da lista de uma fonte: a `line` (o elemento e o texto) é o que a busca procura. */
export interface ParanormalOptionView extends PowerOptionView {
  /** O elemento do poder; null nos dois gerais, que contam como o do elemento escolhido. */
  element: ParanormalElement | null
  /** Escolhê-lo aqui é a 2ª vez, com a linha Afinidade. */
  secondPick: boolean
}

/** A linha Afinidade do poder escolhido: a que ele já dá (a 2ª escolha que vale) ou a que vem depois. */
export interface AffinityLineView {
  text: string
  received: boolean
  /** Quando ela vem, ou por que ainda não vale. */
  note: string
}

/** O poder paranormal escolhido numa fonte, no lugar da lista. */
export interface ChosenParanormalView {
  id: string
  name: string
  text: string
  prerequisite: string | null
  /** O elemento do poder: o fixo, ou o que a escolha dele resolve; null enquanto não resolve. */
  element: OrdemElement | null
  /** Por que ele não vale aqui (o pré-requisito, a 2ª escolha sem afinidade); null quando vale. */
  issue: string | null
  affinity: AffinityLineView | null
  /** O elemento do Resistir a Elemento. */
  resist: ElementChoiceView | null
  /** O poder de outra classe da Expansão de Conhecimento. */
  expansion: ExpansionView | null
  /** O Aprender Ritual: o ritual se escolhe na etapa Rituais. */
  ritualNote: string | null
}

/**
 * O que falta na fonte, na ordem das pendências do motor: escolher o poder (também trocar o que o app
 * não conhece, que fica marcado na lista), o elemento do Resistir a Elemento, o poder de outra classe
 * da Expansão (`ExpansionPending`) ou trocar o que não vale.
 */
export type SourcePending = 'pick' | 'element' | ExpansionPending | 'issue'

/** Uma fonte de poder paranormal: os Traços do Outro Lado da origem, um Transcender ou o da Versatilidade. */
export interface SourceView {
  key: ParanormalSourceKey
  title: string
  meta: string
  /** O NEX em que a fonte chega (a origem, no 5%). */
  nex: number
  options: ParanormalOptionView[]
  chosen: ChosenParanormalView | null
  counter: ChoiceCounter
  needsChange: boolean
  summary?: string
  pending: SourcePending | null
  /** Com a Ajuda ligada: o que o pré-requisito de elemento conta aqui e o custo do Transcender. */
  help: string | null
  /** O texto do poder da origem que dá a escolha (os Traços do Outro Lado). */
  originNote: string | null
}

/** "o Transcender do NEX 60%": a fonte, no meio de uma frase. */
export function sourcePhrase(key: ParanormalSourceKey, nex: number): string {
  if (key === 'origin') return 'a origem'
  if (key === 'versatility') return 'o Transcender da Versatilidade'
  return `o Transcender do NEX ${nex}%`
}

function paranormalOption(option: ParanormalPowerOption, checked: boolean): ParanormalOptionView {
  const { power, available, reasons, isSecondPick } = option
  return {
    value: power.id,
    name: power.name,
    // A busca acha também pelo elemento ("Sangue") e pelos gerais.
    line: `${power.element ? ELEMENT_NAMES[power.element] : 'Geral'} ${power.description}`,
    text: power.description,
    prerequisite: power.prerequisite,
    note: power.prerequisite ? `Pré-requisito: ${withPeriod(power.prerequisite)}` : undefined,
    element: power.element,
    secondPick: isSecondPick && available,
    checked,
    disabled: !checked && !available,
    reason: available ? undefined : sentence(reasons),
  }
}

/** A linha Afinidade do poder (p. 114): só a 2ª escolha, com afinidade com o elemento dele, a recebe. */
function affinityLine(power: ParanormalPower, instance: ParanormalInstance): AffinityLineView | null {
  if (!power.affinityDescription) return null
  if (instance.isAffinityCopy) {
    return instance.valid
      ? { text: power.affinityDescription, received: true, note: 'É a 2ª escolha deste poder: você recebe a linha Afinidade.' }
      : { text: power.affinityDescription, received: false, note: 'É a 2ª escolha deste poder: a linha Afinidade vale quando o aviso acima se resolver.' }
  }
  const element = isParanormalElement(instance.element) ? ELEMENT_NAMES[instance.element] : 'o elemento dele'
  return {
    text: power.affinityDescription,
    received: false,
    note: `A linha Afinidade vem na 2ª escolha deste poder, com afinidade com ${element}.`,
  }
}

/** O Aprender Ritual (p. 114): o ritual se escolhe e se troca na etapa Rituais, até o círculo do NEX da fonte. */
function ritualNote(choice: ParanormalPowerChoice, instance: ParanormalInstance): string {
  const ritual = choice.ritualId ? getRitualById(choice.ritualId) : undefined
  const parts = [
    ritual
      ? `O ritual deste poder, ${ritual.name} (${ritual.circle}º círculo), se troca na etapa Rituais.`
      : choice.ritualId
        ? 'O ritual deste poder se troca na etapa Rituais.'
        : `O ritual deste poder se escolhe na etapa Rituais, até o ${getLearnRitualMaxCircle(instance.acquisitionNex)}º círculo. `
          + 'Até lá, ele não conta para o pré-requisito de elemento.',
  ]
  if (instance.ritualProblems.length > 0) parts.push(`Na etapa Rituais: ${sentence(instance.ritualProblems)}`)
  return parts.join(' ')
}

/** A Ajuda do elemento do Resistir a Elemento: a resistência do livro e os elementos que você já resiste. */
function resistHelp(power: ParanormalPower, key: ParanormalSourceKey, instances: readonly ParanormalInstance[]): string {
  const value = power.effects?.chosenElementResistance
  const others = [...new Set(instances.flatMap(other =>
    other.key !== key && other.power?.id === power.id && other.choice?.element ? [other.choice.element] : []))]
  const parts = [
    value
      ? `Resistência ${value} contra o elemento escolhido, e o poder conta como um poder dele no pré-requisito dos poderes seguintes.`
      : 'O poder conta como um poder do elemento escolhido no pré-requisito dos poderes seguintes.',
  ]
  if (others.length > 0) {
    parts.push(`Você já resiste a ${joinPt(others.map(element => ELEMENT_NAMES[element]))} por outro ${power.name}: `
      + 'o mesmo elemento de novo é a 2ª escolha do poder, que pede afinidade com ele.')
  }
  return parts.join(' ')
}

/** A Ajuda da fonte: o NEX em que o poder chega, o que o pré-requisito de elemento conta ali e o custo do Transcender. */
function sourceHelp(draft: OrdemCharacterDraft, instance: ParanormalInstance, before: readonly ParanormalInstance[]): string {
  const counts: Partial<Record<OrdemElement, number>> = {}
  for (const other of before) {
    if (other.valid && isParanormalElement(other.element)) counts[other.element] = (counts[other.element] ?? 0) + 1
  }
  const described = describeElementCounts(counts)
  const parts = [
    `Este poder chega no NEX ${instance.acquisitionNex}%, e o pré-requisito de elemento conta os poderes paranormais escolhidos antes dele: `
      + (described ? `${described}.` : 'por enquanto, nenhum.'),
  ]
  const cls = draft.class ? getOrdemClass(draft.class) : undefined
  if (instance.key !== 'origin' && cls) {
    parts.push(`Com o Transcender, você não ganha os ${cls.sanity.perNex} de Sanidade do NEX ${instance.acquisitionNex}%.`)
  }
  parts.push('O livro não sugere poder: escolha pelo que você quer fazer em jogo, que o texto de cada um diz.')
  return parts.join(' ')
}

function sourceSummary(choice: ParanormalPowerChoice | null, power: ParanormalPower | null, expansion: ExpansionView | null): string | undefined {
  if (!choice) return undefined
  if (!power) return choice.powerId
  if (power.choice?.kind === 'element' && choice.element) return `${power.name} (${elementName(choice.element)})`
  if (power.choice?.kind === 'ritual' && choice.ritualId) return `${power.name} (${getRitualById(choice.ritualId)?.name ?? choice.ritualId})`
  if (expansion?.summary) return `${power.name} · ${expansion.summary}`
  return power.name
}

/**
 * Uma fonte de poder paranormal: a lista com o motivo de cada bloqueio (`getAvailableParanormalPowers`,
 * medido no NEX da fonte) e o escolhido, com o elemento, a linha Afinidade e a escolha que ele abre.
 * `instances`: as do motor, na ordem; `index`: a desta fonte nelas.
 */
export function sourceView(
  draft: OrdemCharacterDraft,
  instances: readonly ParanormalInstance[],
  index: number,
  help: boolean,
): SourceView {
  const instance = instances[index]
  const { key, choice, power } = instance
  const options = getAvailableParanormalPowers(draft, key).map(option => paranormalOption(option, option.power.id === choice?.powerId))
  if (choice && !power) {
    options.unshift({
      value: choice.powerId,
      name: choice.powerId,
      text: '',
      prerequisite: null,
      element: null,
      secondPick: false,
      checked: true,
      reason: 'O app não conhece este poder paranormal: escolha outro.',
    })
  }

  const expansion = choice && power?.choice?.kind === 'class-power'
    ? getExpansionView(draft, key, choice, instance.problems, help)
    : null
  const target = expansion && choice?.classPowerId ? getPower(choice.classPowerId) : undefined
  const ownIssues = instance.problems.filter(problem =>
    !instance.ritualProblems.includes(problem) && !(expansion && targetProblem(problem, target) !== null))
  const resist = choice && power?.choice?.kind === 'element'
    ? elementChoice('Elemento', choice.element ? [choice.element] : [], help ? resistHelp(power, key, instances) : null)
    : null
  const chosen: ChosenParanormalView | null = choice && power
    ? {
        id: power.id,
        name: power.name,
        text: power.description,
        prerequisite: power.prerequisite,
        element: instance.element,
        issue: ownIssues.length > 0 ? sentence(ownIssues) : null,
        affinity: affinityLine(power, instance),
        resist,
        expansion,
        ritualNote: power.choice?.kind === 'ritual' ? ritualNote(choice, instance) : null,
      }
    : null

  const pending: SourcePending | null = !choice || !power
    ? 'pick'
    : resist && !choice.element
      ? 'element'
      : expansion?.pending ?? (ownIssues.length > 0 ? 'issue' : null)
  const origin = key === 'origin' && draft.origin ? getOrigin(draft.origin) : undefined
  return {
    key,
    title: key === 'origin' ? origin?.power.name ?? 'Poder da origem' : key === 'versatility' ? 'Transcender da Versatilidade' : 'Transcender',
    meta: key === 'origin' ? 'Origem' : `NEX ${instance.acquisitionNex}%`,
    nex: instance.acquisitionNex,
    options,
    chosen,
    counter: {
      chosen: (choice ? 1 : 0) + (resist ? Math.min(resist.counter.chosen, 1) : 0) + (expansion?.parts.chosen ?? 0),
      total: 1 + (resist ? 1 : 0) + (expansion?.parts.total ?? 0),
    },
    needsChange: Boolean(choice && (!power || ownIssues.length > 0 || expansion?.needsChange)),
    summary: sourceSummary(choice, power, expansion),
    pending,
    help: help ? sourceHelp(draft, instance, instances.slice(0, index)) : null,
    originNote: origin ? origin.power.description : null,
  }
}

/**
 * O que trocar o poder de uma fonte apaga (o `setParanormalPowerChoice` grava só o poder novo): o
 * elemento do Resistir a Elemento, o ritual do Aprender Ritual e o poder de outra classe da Expansão.
 */
export function sourceLosses(choice: ParanormalPowerChoice | null | undefined, next: string): string[] {
  if (!choice || choice.powerId === next) return []
  const name = getParanormalPower(choice.powerId)?.name ?? choice.powerId
  const losses: string[] = []
  if (choice.element) losses.push(`o elemento de ${name} (${elementName(choice.element)})`)
  if (choice.ritualId) {
    const ritual = getRitualById(choice.ritualId)?.name ?? choice.ritualId
    losses.push(`o ritual do ${name} (${choice.ritualElement ? `${ritual}, ${elementName(choice.ritualElement)}` : ritual})`)
  }
  if (choice.classPowerId) {
    losses.push(`o poder de classe da ${name} (${getPower(choice.classPowerId)?.name ?? choice.classPowerId})`, ...targetLosses(choice, ''))
  }
  return losses
}

/** O texto inteiro de um poder paranormal, para a folha do "Ler": o elemento, o pré-requisito, o texto e a linha Afinidade. */
export function paranormalReading(powerId: string): ReadingView | null {
  const power = getParanormalPower(powerId)
  if (!power) return null
  const lines: ReadingLine[] = []
  if (power.element) lines.push({ label: 'Elemento:', element: power.element })
  if (power.prerequisite) lines.push({ label: 'Pré-requisito:', text: withPeriod(power.prerequisite) })
  lines.push({ text: power.description })
  if (power.affinityDescription) lines.push({ label: 'Afinidade:', text: power.affinityDescription })
  return { title: power.name, lines }
}
