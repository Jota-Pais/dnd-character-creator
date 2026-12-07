import { countLabel, joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemClass } from '@rpg/rules/systems/ordem/types/class'
import type { Trilha, TrilhaFeature } from '@rpg/rules/systems/ordem/types/trilha'
import { getFavoriteWeaponReduction, getTrilhaOptions, isTrilhaChoiceValid } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getOrdemClass } from '@rpg/rules/systems/ordem/utils/classUtils'
import { TRILHA_FEATURE_NEX, hasTrilha } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import { getRitualById } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'
import { getTrilha } from '@rpg/rules/systems/ordem/utils/trilhaUtils'
import type { FeatureItem } from '../../../../../core/ui/content/FeatureList'
import { sentence, withPeriod } from '../common/powerOption'
import type { ReadingView } from '../common/reading'

/** Uma habilidade da trilha, com o NEX em que chega e se a ficha já chegou nele. */
export interface TrilhaFeatureView {
  nex: number
  name: string
  text: string
  reached: boolean
}

/** Uma trilha do catálogo, com o que ela dá em cada NEX (playtest F8 e F28). */
export interface TrilhaOptionView {
  value: string
  name: string
  line?: string
  requirement: string | null
  features: TrilhaFeatureView[]
  checked: boolean
  disabled: boolean
  reason?: string
}

/** A trilha que não vale com a ficha de agora: o requisito de perícia que falta. */
export interface TrilhaIssue {
  text: string
  /** A perícia que falta treinar, para o "Ir para Perícias"; null sem perícia a treinar. */
  skill: string | null
}

/** A trilha escolhida, no lugar do catálogo. */
export interface TrilhaFocusView {
  id: string
  name: string
  lead: string
  requirement: string | null
  reached: FeatureItem[]
  later: FeatureItem[]
  issue: TrilhaIssue | null
  /** Onde ficam as escolhas que a trilha abre em outra etapa (os rituais, a arma favorita). */
  notes: string[]
}

export type TrilhaPending = 'pick' | 'issue'

export interface TrilhaView {
  options: TrilhaOptionView[]
  /** null sem trilha, ou com uma que não está no catálogo (desconhecida, de outra classe): ela fica marcada nele. */
  focus: TrilhaFocusView | null
  pending: TrilhaPending | null
  lead: string
  help: string | null
}

function percents(nexes: readonly number[]): string {
  return joinPt(nexes.map(nex => `${nex}%`))
}

export function featureViews(features: readonly TrilhaFeature[], nex: number): TrilhaFeatureView[] {
  return features.map(feature => ({ nex: feature.nex, name: feature.name, text: feature.description, reached: feature.nex <= nex }))
}

export function featureItem(feature: TrilhaFeatureView): FeatureItem {
  return { name: `NEX ${feature.nex}% · ${feature.name}`, text: feature.text }
}

export function trilhaOption(trilha: Trilha, features: TrilhaFeatureView[], checked: boolean, available: boolean, reasons: readonly string[]): TrilhaOptionView {
  return {
    value: trilha.id,
    name: trilha.name,
    line: trilha.description,
    requirement: trilha.requirement,
    features,
    checked,
    disabled: !checked && !available,
    reason: available || reasons.length === 0 ? undefined : sentence(reasons),
  }
}

/** A trilha guardada que não está no catálogo da classe: a desconhecida, ou a de outra classe. */
export function strayTrilhaOption(trilhaId: string, cls: OrdemClass, features: (trilha: Trilha) => TrilhaFeatureView[]): TrilhaOptionView {
  const trilha = getTrilha(trilhaId)
  if (!trilha) {
    return { value: trilhaId, name: trilhaId, requirement: null, features: [], checked: true, disabled: false, reason: 'O app não conhece esta trilha: escolha uma da lista.' }
  }
  const owner = getOrdemClass(trilha.classId)?.name ?? trilha.classId
  return { ...trilhaOption(trilha, features(trilha), true, true, []), reason: `É uma trilha do ${owner}, não do ${cls.name}: escolha uma da lista.` }
}

/** O requisito de perícia que a trilha pede e a ficha não tem; null quando ela vale. */
export function trilhaIssue(draft: OrdemCharacterDraft, cls: OrdemClass, trilha: Trilha): TrilhaIssue | null {
  if (isTrilhaChoiceValid(draft, cls, trilha.id)) return null
  const skill = trilha.requiredTrainedSkill ? getSkillName(trilha.requiredTrainedSkill) : null
  return skill
    ? { text: `${trilha.name} pede treino em ${skill}: troque de trilha ou treine ${skill} na etapa Perícias.`, skill }
    : { text: 'Esta trilha não vale nesta ficha: troque de trilha.', skill: null }
}

/**
 * Onde ficam as escolhas que as habilidades alcançadas abrem: os rituais (os ensinados e os espaços
 * extras) na etapa Rituais, a arma favorita na Equipamento. `asVersatility`: a trilha dada pela
 * Versatilidade, que só dá a habilidade do NEX 10%.
 */
export function trilhaNotes(draft: OrdemCharacterDraft, trilha: Trilha, reached: readonly TrilhaFeature[], asVersatility = false): string[] {
  const rituals = reached.flatMap(feature => {
    if (feature.grantsRitual) return [`o ritual ${getRitualById(feature.grantsRitual)?.name ?? feature.grantsRitual} (${feature.name})`]
    return feature.effects?.grantsRitualSlots ? [`os rituais extras do ${feature.name}`] : []
  })
  const notes = rituals.length > 0 ? [`Na etapa Rituais: ${joinPt(rituals)}.`] : []
  const probe: OrdemCharacterDraft = asVersatility
    ? { ...draft, trilha: null, versatilityChoice: { kind: 'trilha', trilhaId: trilha.id } }
    : { ...draft, trilha: trilha.id, versatilityChoice: null }
  if (getFavoriteWeaponReduction(probe) > 0) notes.push('A arma favorita se escolhe na etapa Equipamento.')
  return notes
}

function trilhaFocus(draft: OrdemCharacterDraft, cls: OrdemClass, trilha: Trilha): TrilhaFocusView {
  const features = featureViews(trilha.features, draft.nex)
  return {
    id: trilha.id,
    name: trilha.name,
    lead: trilha.description,
    requirement: trilha.requirement,
    reached: features.filter(f => f.reached).map(featureItem),
    later: features.filter(f => !f.reached).map(featureItem),
    issue: trilhaIssue(draft, cls, trilha),
    notes: trilhaNotes(draft, trilha, trilha.features.filter(f => f.nex <= draft.nex)),
  }
}

/** A Ajuda da trilha: quantas habilidades o NEX da ficha já dá, e quando chegam as outras. */
function trilhaHelp(nex: number): string {
  const reached = TRILHA_FEATURE_NEX.filter(n => n <= nex)
  const later = TRILHA_FEATURE_NEX.filter(n => n > nex)
  const now = reached.length === 1 ? `a habilidade do NEX ${percents(reached)}` : `as ${countLabel(reached.length, 'habilidade', 'habilidades')} do NEX ${percents(reached)}`
  const when = later.length > 0 ? `; as outras chegam no NEX ${percents(later)}` : ''
  return `No NEX ${nex}%, a trilha já dá ${now}${when}. O livro não sugere trilha: escolha pelo que você quer fazer em jogo, que o texto de cada habilidade diz.`
}

/** O catálogo das trilhas da classe e a escolhida, com o requisito de cada uma. */
export function getTrilhaView(draft: OrdemCharacterDraft, cls: OrdemClass, help: boolean): TrilhaView {
  const features = (trilha: Trilha) => featureViews(trilha.features, draft.nex)
  const options = getTrilhaOptions(draft, cls).map(({ trilha, available, reasons }) =>
    trilhaOption(trilha, features(trilha), trilha.id === draft.trilha, available, reasons))
  const listed = options.some(option => option.checked)
  if (draft.trilha && !listed) options.unshift(strayTrilhaOption(draft.trilha, cls, features))
  const trilha = draft.trilha && listed ? getTrilha(draft.trilha) : undefined
  const focus = trilha ? trilhaFocus(draft, cls, trilha) : null
  return {
    options,
    focus,
    pending: !hasTrilha(draft.nex) ? null : !focus ? 'pick' : focus.issue ? 'issue' : null,
    lead: `A trilha dá uma habilidade no NEX ${percents(TRILHA_FEATURE_NEX)}.`,
    help: help ? trilhaHelp(draft.nex) : null,
  }
}

/**
 * O texto inteiro de uma trilha, para a folha do "Ler": as quatro habilidades ou, na Versatilidade
 * (`firstOnly`), só a do NEX 10%, a única que ela dá.
 */
export function trilhaReading(trilhaId: string, firstOnly = false): ReadingView | null {
  const trilha = getTrilha(trilhaId)
  if (!trilha) return null
  const features = firstOnly ? trilha.features.filter(feature => feature.nex === TRILHA_FEATURE_NEX[0]) : trilha.features
  return {
    title: trilha.name,
    lines: [
      { text: trilha.description },
      ...(trilha.requirement ? [{ label: 'Requisito:', text: withPeriod(trilha.requirement) }] : []),
      ...features.map(feature => ({ label: `NEX ${feature.nex}% · ${feature.name}.`, text: feature.description })),
    ],
  }
}
