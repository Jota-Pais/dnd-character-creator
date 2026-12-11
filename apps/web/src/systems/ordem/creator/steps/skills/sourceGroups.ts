import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemClass } from '@rpg/rules/systems/ordem/types/class'
import type { Origin } from '@rpg/rules/systems/ordem/types/origin'
import { GM_SKILL_COUNT, describeFreeSkillCount, describeSkillGradeCount } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import {
  EXPERT_FORBIDDEN_SKILLS, EXPERT_SKILL_COUNT, POWER_PARAM_SPECS, SKILL_TRAINING_EXPERT_NEX, SKILL_TRAINING_VETERAN_NEX,
  getAvailableChoiceGroupOptions, getAvailableFreeSkillOptions, getExpertDie, getExpertSkillOptions, getInvalidClassSkillPicks,
  getInvalidExpertPicks, getInvalidOriginSkillPicks, getOriginSkills, getPowerParamSlots, getRequiredFreeSkillCount, getSkillGradeCount,
  getSkillGradeSteps, hasExpertAbility, isOpenChoiceGroup, type InvalidClassSkillPick, type SkillGradeStep,
} from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { POWER_SLOT_NEX, VERSATILITY_NEX, getReachedSkillGradeSlots } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import { getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'
import { replaceAt } from './skillPatch'
import { SKILL_IDS, describeGiven, type GroupInput } from './skillGroups'

/**
 * As escolhas de perícia de cada fonte, na ordem das pendências do motor (`creatorSteps.ts`): a
 * origem, os grupos da classe, as livres, o Perito, os graus e os Treinamentos em Perícia. Cada uma
 * diz se o motor a cobra (`pending`), com a mesma conta dele.
 */

/** Quem já dá a perícia, com a ordem da ficha (a origem, as fixas da classe, os grupos). */
function givenBy(draft: OrdemCharacterDraft, origin: Origin | undefined, cls: OrdemClass, id: string): { from: string; rank: number } {
  if (origin && getOriginSkills(draft).includes(id)) return { from: `da origem ${origin.name}`, rank: 0 }
  if (cls.skills.fixed.includes(id)) return { from: `da classe ${cls.name}`, rank: 1 }
  const index = draft.classChoiceGroupPicks.indexOf(id)
  const group = cls.skills.choiceGroups[index]
  if (group) return { from: `da escolha ${joinPt(group.from.map(getSkillName), 'ou')}`, rank: 2 + index }
  return { from: `das escolhas de grupo a mais da classe ${cls.name}`, rank: 99 }
}

/** "Perícia desconhecida (alquimia): troque por outra.": a marcada que o app não conhece. */
function unknownReason(id: string): string {
  return `Perícia desconhecida (${id}): troque por outra.`
}

/** "Luta já vem da origem Lutador: troque por outra.": a escolhida na classe que não vale, pelo motor. */
function classPickReason(draft: OrdemCharacterDraft, origin: Origin | undefined, cls: OrdemClass, pick: InvalidClassSkillPick): string {
  const name = getSkillName(pick.skillId)
  switch (pick.issue) {
    case 'unknown':
      return unknownReason(pick.skillId)
    case 'notInGroup':
      return `${name} não é opção desta escolha: troque por outra.`
    case 'free':
      return `${name} está marcada duas vezes: troque por outra.`
    default:
      return `${name} já vem ${givenBy(draft, origin, cls, pick.skillId).from}: troque por outra.`
  }
}

/** O motivo da perícia de uma escolha de grau que não sobe, pelo motor (`getSkillGradeSteps`). */
function gradePickReason(pick: SkillGradeStep['invalid'][number]): string {
  const name = getSkillName(pick.skillId)
  switch (pick.issue) {
    case 'unknown':
      return unknownReason(pick.skillId)
    case 'repeated':
      return `${name} está marcada duas vezes: troque por outra.`
    case 'untrained':
      return `${name} não é uma perícia treinada: troque por outra.`
    case 'expert':
      return `${name} já é expert: troque por outra.`
    case 'needsNex35':
      return `${name} já é treinada, e este poder só a sobe a partir do NEX ${SKILL_TRAINING_VETERAN_NEX}%: troque por outra.`
    case 'needsNex70':
      return `${name} já é veterana, e este poder só a sobe a partir do NEX ${SKILL_TRAINING_EXPERT_NEX}%: troque por outra.`
  }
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
  // A desconhecida e a marcada duas vezes, que o motor cobra (M8 da sexta auditoria).
  const invalid = getInvalidOriginSkillPicks(draft)
  return [{
    key: 'origin',
    title: `${origin.name}: escolha do Mestre`,
    label: `Perícias da origem ${origin.name}`,
    description: `O Mestre escolhe ${GM_SKILL_COUNT} perícias treinadas para a origem. Marque as que ele escolher.`,
    total: GM_SKILL_COUNT,
    chosen,
    available: SKILL_IDS,
    reasons: Object.fromEntries(invalid.map(pick => [pick.skillId, pick.issue === 'unknown'
      ? unknownReason(pick.skillId)
      : `${getSkillName(pick.skillId)} está marcada duas vezes: troque por outra.`])),
    hidden: null,
    pending: chosen.length !== GM_SKILL_COUNT || invalid.length > 0,
    sortNex: 0,
    patch: next => ({ to: 'origin', skills: next }),
  }]
}

/**
 * Uma escolha por grupo da classe ("Luta ou Pontaria"), sem o que a origem, as fixas ou o outro grupo
 * já dão. O grupo que a ficha já tem inteiro (o Amnésico com Luta e Pontaria) vira escolha livre:
 * "escolha outra" (p. 22; decisão do dono de 2026-12-10).
 */
export function classChoiceGroups(draft: OrdemCharacterDraft, origin: Origin | undefined, cls: OrdemClass): GroupInput[] {
  const picks = draft.classChoiceGroupPicks
  const invalidPicks = getInvalidClassSkillPicks(draft, cls)
  return cls.skills.choiceGroups.map((group, index): GroupInput => {
    const pick = picks[index] ?? null
    const available = getAvailableChoiceGroupOptions(draft, cls, index)
    const names = joinPt(group.from.map(getSkillName), 'ou')
    // A marcada que repete outra fonte ou não vale (p. 22), que o motor cobra.
    const invalid = invalidPicks.find(item => item.source === 'group' && item.index === index)
    const reasons: Record<string, string> = invalid ? { [invalid.skillId]: classPickReason(draft, origin, cls, invalid) } : {}
    const open = isOpenChoiceGroup(draft, cls, index)
    // O que não aparece: no grupo aberto, toda perícia que a ficha já tem; no outro, as opções dele.
    const notShown = (open ? SKILL_IDS : group.from).filter(id => !available.includes(id) && id !== pick)
    return {
      key: `group:${index}`,
      title: `${names} (${cls.name})`,
      label: names,
      description: open
        ? `A classe ${cls.name} treina ${names}, e você já tem ${group.from.length === 2 ? 'as duas' : 'todas'}: escolha 1 outra perícia.`
        : `A classe ${cls.name} treina uma destas perícias: escolha 1.`,
      // A ficha guarda uma perícia por grupo, como o motor confere.
      total: 1,
      chosen: pick ? [pick] : [],
      available,
      reasons,
      hidden: hiddenGiven(draft, origin, cls, notShown),
      pending: !pick || invalid !== undefined,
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

/** As perícias livres da classe, sem o que a origem, as fixas e os grupos já dão. */
export function freeGroup(draft: OrdemCharacterDraft, origin: Origin | undefined, cls: OrdemClass): GroupInput {
  const required = getRequiredFreeSkillCount(draft, cls)
  const chosen = draft.classFreeSkillChoices
  const available = getAvailableFreeSkillOptions(draft, cls, [...SKILL_IDS])
  const given = SKILL_IDS.filter(id => !available.includes(id))
  // A marcada que repete outra fonte, a marcada duas vezes e a desconhecida (p. 22), que o motor cobra.
  const invalid = getInvalidClassSkillPicks(draft, cls).filter(pick => pick.source === 'free')
  const reasons = Object.fromEntries(invalid.map(pick => [pick.skillId, classPickReason(draft, origin, cls, pick)]))
  return {
    key: 'free',
    title: `Perícias livres (${cls.name})`,
    label: 'Perícias livres',
    description: `Escolha ${required} ${required === 1 ? 'perícia' : 'perícias'}: ${describeFreeSkillCount(draft, cls)}.`,
    total: required,
    chosen,
    available,
    reasons,
    hidden: hiddenGiven(draft, origin, cls, given.filter(id => !chosen.includes(id))),
    pending: chosen.length !== required || invalid.length > 0,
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
  // A marcada que não vale, pelo motor: fica marcada, com o motivo, mesmo com as duas válidas (M11).
  const invalid = getInvalidExpertPicks(draft)
  const reasons = Object.fromEntries(invalid.map(pick => [pick.skillId, {
    unknown: unknownReason(pick.skillId),
    forbidden: `${forbidden} não valem no Perito: troque por outra.`,
    untrained: `${getSkillName(pick.skillId)} não é uma perícia treinada: troque por outra.`,
    repeated: `${getSkillName(pick.skillId)} está marcada duas vezes: troque por outra.`,
  }[pick.issue]]))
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
    pending: chosen.length !== required || invalid.length > 0,
    sortNex: 0,
    patch: next => ({ to: 'expert', skills: next }),
  }]
}

/**
 * Um Grau de Treinamento por NEX alcançado (35% e 70%): as treinadas sobem um grau. As opções e os
 * motivos são os do motor, pelo grau de cada perícia logo antes do NEX do grau (`getSkillGradeSteps`).
 */
export function gradeGroups(draft: OrdemCharacterDraft, cls: OrdemClass): GroupInput[] {
  const count = getSkillGradeCount(draft, cls)
  const from = describeSkillGradeCount(draft, cls)
  const steps = getSkillGradeSteps(draft)
  return getReachedSkillGradeSlots(draft.nex).map((nex, index): GroupInput => {
    const slot = draft.skillGradeChoices[index]
    const chosen = Array.isArray(slot) ? slot : []
    const step = steps.find(item => item.kind === 'grade' && item.key === String(index))
    const invalid = step?.invalid ?? []
    const experts = SKILL_IDS.filter(id => step?.before[id] === 'expert' && !chosen.includes(id))
    const plural = experts.length > 1
    return {
      key: `grade:${index}`,
      title: `Grau de Treinamento, NEX ${nex}%`,
      label: `Grau de Treinamento, NEX ${nex}%`,
      description: `Escolha ${count} ${count === 1 ? 'perícia treinada' : 'perícias treinadas'} para subir um grau, de treinado para veterano ou de veterano para expert (${from}).`,
      total: count,
      chosen,
      available: step?.options ?? [],
      reasons: Object.fromEntries(invalid.map(pick => [pick.skillId, gradePickReason(pick)])),
      hidden: experts.length > 0
        ? `${joinPt(experts.map(getSkillName))} não ${plural ? 'aparecem' : 'aparece'}: já ${plural ? 'são' : 'é'} expert.`
        : null,
      pending: !Array.isArray(slot) || slot.length !== count || invalid.length > 0,
      sortNex: nex,
      patch: next => ({ to: 'grade', index, skills: next }),
    }
  })
}

/**
 * Um Treinamento em Perícia por poder escolhido num espaço alcançado ou na Versatilidade (NEX 50%):
 * o de um espaço acima do NEX fica guardado, e o motor não o lista (`getPowerParamSlots`). As opções
 * são as do motor no NEX do espaço do poder (M34): a destreinada; a treinada, a partir do NEX 35%; a
 * veterana, a partir do 70%.
 */
export function trainingGroups(draft: OrdemCharacterDraft): GroupInput[] {
  const steps = getSkillGradeSteps(draft)
  return getPowerParamSlots(draft).flatMap(({ key, powerId }): GroupInput[] => {
    const spec = POWER_PARAM_SPECS[powerId]
    if (spec.kind !== 'skills') return []
    const versatility = key === 'versatility'
    const index = versatility ? -1 : Number(key.slice('slot-'.length))
    const nex = versatility ? VERSATILITY_NEX : POWER_SLOT_NEX[index]
    const power = getPower(powerId)
    const title = `${power?.name ?? powerId} ${versatility ? '(Versatilidade)' : `(NEX ${nex}%)`}`
    const chosen = (draft.powerParams[key] ?? []).filter(Boolean)
    const step = steps.find(item => item.kind === 'training' && item.key === key)
    const available = step?.options ?? []
    const invalid = step?.invalid ?? []
    const hiddenSome = SKILL_IDS.some(id => !available.includes(id) && !chosen.includes(id))
    return [{
      key: `power:${key}`,
      title,
      label: title,
      description: power?.description ?? '',
      total: spec.count,
      chosen,
      available,
      reasons: Object.fromEntries(invalid.map(pick => [pick.skillId, gradePickReason(pick)])),
      hidden: hiddenSome ? `Só aparecem as perícias que o poder pode treinar ou subir de grau no NEX ${nex}%.` : null,
      pending: chosen.length !== spec.count || invalid.length > 0,
      sortNex: nex,
      patch: next => ({ to: 'power', key, skills: next }),
    }]
  })
}
