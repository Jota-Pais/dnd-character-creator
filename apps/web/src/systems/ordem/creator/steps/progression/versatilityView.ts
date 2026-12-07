import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemClass } from '@rpg/rules/systems/ordem/types/class'
import type { Trilha } from '@rpg/rules/systems/ordem/types/trilha'
import { getVersatilityTrilhaOptions } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { TRILHA_FEATURE_NEX, VERSATILITY_NEX } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import { getTrilha } from '@rpg/rules/systems/ordem/utils/trilhaUtils'
import type { ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import type { FeatureItem } from '../../../../../core/ui/content/FeatureList'
import { powerSlotView, type PowerPending, type PowerSlotView } from './powerView'
import {
  featureItem, featureViews, strayTrilhaOption, trilhaIssue, trilhaNotes, trilhaOption, type TrilhaIssue, type TrilhaOptionView,
} from './trilhaView'

/** O que a Versatilidade dá: um poder de classe ou o 1º poder de outra trilha. */
export type VersatilityMode = 'power' | 'trilha'

/** A trilha escolhida na Versatilidade, no lugar da lista. */
export interface VersatilityTrilhaView {
  id: string
  name: string
  lead: string
  requirement: string | null
  /** A habilidade do NEX 10%, a única que a Versatilidade dá. */
  feature: FeatureItem | null
  /** O nome dela sozinho, para o resumo da seção ("Negociador · Eloquência"). */
  featureName: string | null
  issue: TrilhaIssue | null
  /** É a trilha principal da ficha: o livro pede uma diferente, e o motor ainda não confere (lista de correções). */
  sameAsMain: string | null
  notes: string[]
}

export interface VersatilityView {
  nex: number
  /** O que a ficha guarda hoje; null sem escolha. */
  saved: VersatilityMode | null
  /** O modo do poder de classe, com a lista e o escolhido, como um espaço de poder. */
  power: PowerSlotView
  /** As trilhas da classe menos a principal, cada uma com a habilidade do NEX 10%. */
  trilhaOptions: TrilhaOptionView[]
  /** A trilha escolhida, quando a classe a conhece; a desconhecida e a de outra classe ficam marcadas na lista. */
  trilha: VersatilityTrilhaView | null
  counter: ChoiceCounter
  needsChange: boolean
  summary?: string
  pending: PowerPending | null
  help: string | null
  /** O que a Versatilidade dá hoje, para quem olha o outro modo: escolher nele troca a escolha. */
  savedNote: string | null
}

/** Só a habilidade do NEX 10%: a Versatilidade dá o 1º poder da trilha. */
function firstFeature(trilha: Trilha) {
  return featureViews(trilha.features.filter(feature => feature.nex === TRILHA_FEATURE_NEX[0]), VERSATILITY_NEX)
}

function trilhaView(draft: OrdemCharacterDraft, cls: OrdemClass, trilha: Trilha): VersatilityTrilhaView {
  const [feature] = firstFeature(trilha)
  return {
    id: trilha.id,
    name: trilha.name,
    lead: trilha.description,
    requirement: trilha.requirement,
    feature: feature ? featureItem(feature) : null,
    featureName: feature?.name ?? null,
    issue: trilhaIssue(draft, cls, trilha),
    sameAsMain: trilha.id === draft.trilha
      ? `${trilha.name} já é a sua trilha: a Versatilidade dá o 1º poder de uma trilha diferente da sua.`
      : null,
    notes: trilhaNotes(draft, trilha, trilha.features.filter(f => f.nex === TRILHA_FEATURE_NEX[0]), true),
  }
}

/** A lista das trilhas, com a guardada que não está nela marcada no topo, com o motivo. */
function trilhaOptions(draft: OrdemCharacterDraft, cls: OrdemClass, trilhaId: string | null): TrilhaOptionView[] {
  const options = getVersatilityTrilhaOptions(draft, cls).map(({ trilha, available, reasons }) =>
    trilhaOption(trilha, firstFeature(trilha), trilha.id === trilhaId, available, reasons))
  if (!trilhaId || options.some(option => option.checked)) return options
  const trilha = getTrilha(trilhaId)
  // A principal não está na lista do motor: marcada, ela diz por que não serve.
  const same = trilha && trilha.classId === cls.id && trilha.id === draft.trilha
  options.unshift(same
    ? { ...trilhaOption(trilha, firstFeature(trilha), true, true, []), reason: 'É a sua trilha: a Versatilidade dá o 1º poder de uma trilha diferente.' }
    : strayTrilhaOption(trilhaId, cls, firstFeature))
  return options
}

/**
 * A Versatilidade do NEX 50% (regras-classes.md): um poder da classe ou o 1º poder de uma trilha da
 * classe diferente da sua. O poder segue a regra de um espaço de poder, medido no NEX 50%.
 */
export function getVersatilityView(draft: OrdemCharacterDraft, cls: OrdemClass, help: boolean): VersatilityView {
  const choice = draft.versatilityChoice
  const power = powerSlotView(draft, cls, undefined, help)
  const trilhaId = choice?.kind === 'trilha' ? choice.trilhaId : null
  const known = trilhaId ? getTrilha(trilhaId) : undefined
  const trilha = known && known.classId === cls.id ? trilhaView(draft, cls, known) : null
  const base = {
    nex: VERSATILITY_NEX,
    saved: choice?.kind ?? null,
    power,
    trilhaOptions: trilhaOptions(draft, cls, trilhaId),
    trilha,
    help: help
      ? `A Versatilidade dá um poder do ${cls.name} ou o 1º poder de uma trilha do ${cls.name} diferente da sua.`
      : null,
  }

  if (choice?.kind === 'power') {
    return {
      ...base,
      counter: power.counter,
      needsChange: power.needsChange,
      summary: power.summary,
      pending: power.pending,
      savedNote: `Hoje a Versatilidade dá o poder ${power.summary ?? choice.powerId}. Escolher uma trilha troca a escolha.`,
    }
  }
  if (choice?.kind === 'trilha') {
    const name = trilha?.name ?? known?.name ?? choice.trilhaId
    const broken = !trilha || trilha.issue !== null
    return {
      ...base,
      counter: { chosen: 1, total: 1 },
      needsChange: broken || Boolean(trilha?.sameAsMain),
      summary: trilha?.featureName ? `${name} · ${trilha.featureName}` : name,
      pending: broken ? 'issue' : null,
      savedNote: `Hoje a Versatilidade dá o 1º poder da trilha ${name}. Escolher um poder troca a escolha.`,
    }
  }
  return { ...base, counter: { chosen: 0, total: 1 }, needsChange: false, pending: 'pick', savedNote: null }
}
