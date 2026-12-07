import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemClass } from '@rpg/rules/systems/ordem/types/class'
import type { Origin } from '@rpg/rules/systems/ordem/types/origin'
import { GM_SKILL_COUNT } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import {
  EXPERT_FORBIDDEN_SKILLS, EXPERT_SKILL_COUNT, POWER_PARAM_SPECS, getAvailableChoiceGroupOptions, getAvailableFreeSkillOptions,
  getEligibleSkillGradeOptions, getExpertDie, getExpertSkillOptions, getFixedSkillOverlapWithOrigin, getOriginSkills,
  getPowerParamSlots, getRequiredFreeSkillCount, getRequiredPowerSlots, getSkillGrade, getTrainedSkills, hasExpertAbility,
} from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { POWER_SLOT_NEX, VERSATILITY_NEX, getReachedSkillGradeSlots, hasVersatility } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import { getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'
import { replaceAt } from './skillPatch'
import { SKILL_IDS, describeGiven, type GroupInput } from './skillGroups'

/**
 * As escolhas de perícia de cada fonte, na ordem das pendências do motor (`creatorSteps.ts`): a
 * origem, os grupos da classe, as livres, o Perito, os graus e os Treinamentos em Perícia. Cada uma
 * diz se o motor a cobra (`pending`), com a mesma conta dele.
 */

/**
 * A partir de que NEX o Treinamento em Perícia sobe o grau de uma perícia treinada (para veterano) e de
 * uma veterana (para expert): o texto do poder (`class-powers.json`), como a tela antiga o aplicava.
 */
const TRAINING_VETERAN_NEX = 35
const TRAINING_EXPERT_NEX = 70

/** Quem já dá a perícia, com a ordem da ficha (a origem, as fixas da classe, os grupos). */
function givenBy(draft: OrdemCharacterDraft, origin: Origin | undefined, cls: OrdemClass, id: string): { from: string; rank: number } {
  if (origin && getOriginSkills(draft).includes(id)) return { from: `da origem ${origin.name}`, rank: 0 }
  if (cls.skills.fixed.includes(id)) return { from: `da classe ${cls.name}`, rank: 1 }
  const index = draft.classChoiceGroupPicks.indexOf(id)
  const group = cls.skills.choiceGroups[index]
  if (group) return { from: `da escolha ${joinPt(group.from.map(getSkillName), 'ou')}`, rank: 2 + index }
  return { from: `das escolhas de grupo a mais da classe ${cls.name}`, rank: 99 }
}

/** A nota do que não aparece porque outra fonte já dá, na ordem da ficha. */
function hiddenGiven(draft: OrdemCharacterDraft, origin: Origin | undefined, cls: OrdemClass, ids: readonly string[]): string | null {
  const entries = ids.map(id => ({ id, ...givenBy(draft, origin, cls, id) }))
  return describeGiven(entries.sort((a, b) => a.rank - b.rank))
}

/** As 2 perícias do Amnésico, que o Mestre escolhe e o jogador marca. */
export function originGroups(draft: OrdemCharacterDraft, origin: Origin): GroupInput[] {
  if (origin.skillProficiencies.length > 0) return []
  const chosen = draft.originGmSkillChoices
  return [{
    key: 'origin',
    title: `${origin.name}: escolha do Mestre`,
    label: `Perícias da origem ${origin.name}`,
    description: `O Mestre escolhe ${GM_SKILL_COUNT} perícias treinadas para a origem. Marque as que ele escolher.`,
    total: GM_SKILL_COUNT,
    chosen,
    available: SKILL_IDS,
    reasons: {},
    hidden: null,
    pending: chosen.length !== GM_SKILL_COUNT,
    sortNex: 0,
    patch: next => ({ to: 'origin', skills: next }),
  }]
}

/** Uma escolha por grupo da classe ("Luta ou Pontaria"), sem o que a origem ou as fixas já dão. */
export function classChoiceGroups(draft: OrdemCharacterDraft, origin: Origin | undefined, cls: OrdemClass): GroupInput[] {
  const picks = draft.classChoiceGroupPicks
  return cls.skills.choiceGroups.map((group, index): GroupInput => {
    const pick = picks[index] ?? null
    const available = getAvailableChoiceGroupOptions(draft, cls, index)
    const names = joinPt(group.from.map(getSkillName), 'ou')
    const reasons: Record<string, string> = {}
    if (pick && !available.includes(pick)) {
      reasons[pick] = group.from.includes(pick)
        ? `${getSkillName(pick)} já vem ${givenBy(draft, origin, cls, pick).from}: troque por outra.`
        : `${getSkillName(pick)} não é opção desta escolha: troque por outra.`
    }
    return {
      key: `group:${index}`,
      title: `${names} (${cls.name})`,
      label: names,
      description: `A classe ${cls.name} treina uma destas perícias: escolha 1.`,
      // A ficha guarda uma perícia por grupo, como o motor confere.
      total: 1,
      chosen: pick ? [pick] : [],
      available,
      reasons,
      hidden: hiddenGiven(draft, origin, cls, group.from.filter(id => !available.includes(id) && id !== pick)),
      pending: !pick,
      sortNex: 0,
      patch: next => (next[0] ? { to: 'group', index, skill: next[0] } : { to: 'groupPicks', picks: replaceAt(picks, index, null) }),
    }
  })
}

/** As escolhas de grupo além dos grupos da classe (a ficha de outra classe, a importada): só para desmarcar. */
export function extraGroupPicks(draft: OrdemCharacterDraft, cls: OrdemClass): GroupInput[] {
  const picks = draft.classChoiceGroupPicks
  const count = cls.skills.choiceGroups.length
  if (picks.length <= count) return []
  const extras = picks.slice(count).filter((id): id is string => Boolean(id))
  const reason = `Não vale na classe ${cls.name}: desmarque.`
  return [{
    key: 'group:extra',
    title: `Perícias de grupo a mais (${cls.name})`,
    label: 'Perícias de grupo a mais',
    description: count === 0
      ? `A classe ${cls.name} não tem grupos de perícia.`
      : `Estas passam dos grupos de perícia da classe ${cls.name}.`,
    total: 0,
    chosen: extras,
    available: [],
    reasons: Object.fromEntries(extras.map(id => [id, reason])),
    hidden: null,
    pending: true,
    sortNex: 0,
    patch: next => ({ to: 'groupPicks', picks: [...Array.from(picks.slice(0, count), id => id ?? null), ...next] }),
  }]
}

/** "1 da classe, 2 do Intelecto e 1 da perícia fixa que a origem já dá": de onde vem a quantidade, como o motor a diz. */
function describeFreeCount(draft: OrdemCharacterDraft, cls: OrdemClass): string {
  const overlap = getFixedSkillOverlapWithOrigin(draft, cls).length
  const parts = [`${cls.skills.freeChoiceBase} da classe`]
  if (draft.attributes.intellect !== 0) parts.push(`${draft.attributes.intellect} do Intelecto`)
  if (overlap > 0) parts.push(`${overlap} ${overlap === 1 ? 'da perícia fixa' : 'das perícias fixas'} que a origem já dá`)
  return joinPt(parts)
}

/** As perícias livres da classe, sem o que a origem, as fixas e os grupos já dão. */
export function freeGroup(draft: OrdemCharacterDraft, origin: Origin | undefined, cls: OrdemClass): GroupInput {
  const required = getRequiredFreeSkillCount(draft, cls)
  const chosen = draft.classFreeSkillChoices
  const available = getAvailableFreeSkillOptions(draft, cls, [...SKILL_IDS])
  const given = SKILL_IDS.filter(id => !available.includes(id))
  const reasons = Object.fromEntries(chosen.filter(id => given.includes(id)).map(id => [
    id, `${getSkillName(id)} já vem ${givenBy(draft, origin, cls, id).from}: troque por outra.`,
  ]))
  return {
    key: 'free',
    title: `Perícias livres (${cls.name})`,
    label: 'Perícias livres',
    description: `Escolha ${required} ${required === 1 ? 'perícia' : 'perícias'}: ${describeFreeCount(draft, cls)}.`,
    total: required,
    chosen,
    available,
    reasons,
    hidden: hiddenGiven(draft, origin, cls, given.filter(id => !chosen.includes(id))),
    pending: chosen.length !== required,
    sortNex: 0,
    patch: next => ({ to: 'free', skills: next }),
  }
}

/** O Perito do Especialista: 2 perícias treinadas, menos Luta e Pontaria; sem nenhuma treinada que valha, ainda não aparece. */
export function expertGroups(draft: OrdemCharacterDraft, cls: OrdemClass): GroupInput[] {
  if (!hasExpertAbility(draft)) return []
  const eligible = getExpertSkillOptions(draft)
  const required = Math.min(EXPERT_SKILL_COUNT, eligible.length)
  const chosen = draft.expertSkillChoices
  if (required === 0 && chosen.length === 0) return []
  const forbidden = joinPt(EXPERT_FORBIDDEN_SKILLS.map(getSkillName))
  const reasons = Object.fromEntries(chosen.filter(id => !eligible.includes(id)).map(id => [id, EXPERT_FORBIDDEN_SKILLS.includes(id)
    ? `${forbidden} não valem no Perito: troque por outra.`
    : `${getSkillName(id)} não é uma perícia treinada: troque por outra.`]))
  const { pe, die } = getExpertDie(draft.nex)
  return [{
    key: 'expert',
    title: `Perito (${cls.name})`,
    label: 'Perito',
    description: `Escolha ${EXPERT_SKILL_COUNT} perícias treinadas, exceto ${forbidden}: no teste delas, você pode gastar ${pe} PE para somar +${die}. O dado cresce com o NEX.`,
    total: required,
    chosen,
    available: eligible,
    reasons,
    hidden: null,
    pending: chosen.filter(id => eligible.includes(id)).length !== required,
    sortNex: 0,
    patch: next => ({ to: 'expert', skills: next }),
  }]
}

/** Um Grau de Treinamento por NEX alcançado (35% e 70%): as treinadas sobem um grau. */
export function gradeGroups(draft: OrdemCharacterDraft, cls: OrdemClass): GroupInput[] {
  const intellect = draft.attributes.intellect
  const count = cls.skillGradeCount + intellect
  const from = `${cls.skillGradeCount} da classe${intellect !== 0 ? ` e ${intellect} do Intelecto` : ''}`
  const trained = getTrainedSkills(draft)
  const eligible = getEligibleSkillGradeOptions(draft)
  return getReachedSkillGradeSlots(draft.nex).map((nex, index): GroupInput => {
    const slot = draft.skillGradeChoices[index]
    const chosen = Array.isArray(slot) ? slot : []
    const experts = trained.filter(id => !eligible.includes(id) && !chosen.includes(id))
    const plural = experts.length > 1
    return {
      key: `grade:${index}`,
      title: `Grau de Treinamento, NEX ${nex}%`,
      label: `Grau de Treinamento, NEX ${nex}%`,
      description: `Escolha ${count} ${count === 1 ? 'perícia treinada' : 'perícias treinadas'} para subir um grau, de treinado para veterano ou de veterano para expert (${from}).`,
      total: count,
      chosen,
      available: eligible,
      reasons: Object.fromEntries(chosen.filter(id => !trained.includes(id)).map(id => [
        id, `${getSkillName(id)} não é uma perícia treinada: troque por outra.`,
      ])),
      hidden: experts.length > 0
        ? `${joinPt(experts.map(getSkillName))} não ${plural ? 'aparecem' : 'aparece'}: já ${plural ? 'são' : 'é'} expert.`
        : null,
      pending: !Array.isArray(slot) || slot.length !== count,
      sortNex: nex,
      patch: next => ({ to: 'grade', index, skills: next }),
    }
  })
}

/**
 * As perícias que o Treinamento em Perícia pode receber, como a tela antiga as oferecia (o motor não
 * tem essa lista): a destreinada; a treinada, a partir do NEX 35%; a veterana, a partir do 70%. O grau
 * é o da ficha inteira, pelo motor.
 */
function trainingOptions(draft: OrdemCharacterDraft): string[] {
  return SKILL_IDS.filter(id => {
    const grade = getSkillGrade(draft, id)
    if (grade === 'destreinado') return true
    if (grade === 'treinado') return draft.nex >= TRAINING_VETERAN_NEX
    if (grade === 'veterano') return draft.nex >= TRAINING_EXPERT_NEX
    return false
  })
}

/** Um Treinamento em Perícia por poder escolhido num espaço alcançado ou na Versatilidade (NEX 50%). */
export function trainingGroups(draft: OrdemCharacterDraft): GroupInput[] {
  const reached = getRequiredPowerSlots(draft.nex)
  return getPowerParamSlots(draft).flatMap(({ key, powerId }): GroupInput[] => {
    const spec = POWER_PARAM_SPECS[powerId]
    if (spec.kind !== 'skills') return []
    const versatility = key === 'versatility'
    const index = versatility ? -1 : Number(key.slice('slot-'.length))
    // Como o motor: o poder de um espaço acima do NEX fica guardado e não é cobrado.
    if (versatility ? !hasVersatility(draft.nex) : index >= reached) return []
    const nex = versatility ? VERSATILITY_NEX : POWER_SLOT_NEX[index]
    const power = getPower(powerId)
    const title = `${power?.name ?? powerId} ${versatility ? '(Versatilidade)' : `(NEX ${nex}%)`}`
    const chosen = (draft.powerParams[key] ?? []).filter(Boolean)
    const available = trainingOptions(draft)
    const hiddenSome = SKILL_IDS.some(id => !available.includes(id) && !chosen.includes(id))
    return [{
      key: `power:${key}`,
      title,
      label: title,
      description: power?.description ?? '',
      total: spec.count,
      chosen,
      available,
      reasons: {},
      hidden: hiddenSome ? `Só aparecem as perícias que o poder pode treinar ou subir de grau no NEX ${draft.nex}%.` : null,
      pending: chosen.length !== spec.count,
      sortNex: nex,
      patch: next => ({ to: 'power', key, skills: next }),
    }]
  })
}
