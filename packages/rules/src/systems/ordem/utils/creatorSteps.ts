import type { OrdemCharacterDraft, ParanormalSourceKey, WizardStep } from '../types/character'
import { WIZARD_STEPS } from '../types/character'
import type { OrdemClass } from '../types/class'
import type { InvalidClassSkillPick, InvalidExpertPick, SkillGradeStep } from './characterUtils'
import type { OrdemElement, OrdemRitualCircle } from '../types/ritual'
import type { AttributeId } from '../types/attribute'
import { ATTRIBUTE_MAX, ATTRIBUTE_MIN, ATTRIBUTE_POINTS_TOTAL, getAttribute, getAttributeSum } from './attributeUtils'
import { getOrigin } from './originUtils'
import { getOrdemClass } from './classUtils'
import { getSkill, getSkillName } from './skillUtils'
import { CLASS_POWERS, getPower } from './powerUtils'
import { getTrilha } from './trilhaUtils'
import {
  ATTRIBUTE_INCREASE_CAP, ATTRIBUTE_INCREASE_NEX, POWER_SLOT_NEX, VERSATILITY_NEX, getReachedSkillGradeSlots, hasTrilha, hasVersatility,
} from './progressionUtils'
import {
  EXPERT_FORBIDDEN_SKILLS, EXPERT_SKILL_COUNT, POWER_PARAM_SPECS, getBonusRitualSlots, getClassPowerOptions, getEffectiveAttributes,
  getExpertSkillOptions, getFixedSkillOverlapWithOrigin, getGrantedRituals, getInvalidAttributeIncreases, getInvalidClassSkillPicks,
  getInvalidExpertPicks,
  getInvalidOriginSkillPicks, getMismatchedPowerElements, isOpenChoiceGroup, getPowerParamSlots, getRequiredAttributeIncreaseSlots,
  getInvalidFavoriteRitual, getRequiredFreeSkillCount, getRequiredPowerSlots, getSkillGradeCount, getSkillGradeSteps, getTrilhaRitualElementIssues,
  getTrilhaRitualGrants, hasExpertAbility, isTrilhaChoiceValid, SKILL_TRAINING_EXPERT_NEX, SKILL_TRAINING_VETERAN_NEX,
} from './characterUtils'
import {
  PARANORMAL_POWERS, getActiveParanormalSources, getLearnRitualSlots, getParanormalInstances, getSourceAcquisitionNex,
} from './paranormalPowerUtils'
import {
  ELEMENT_NAMES, getRitualById, getRitualSlotMaxCircle, getRitualSlotNex, getRitualSlotsCount, ritualNeedsElementChoice,
} from './ritualUtils'
import {
  CATEGORY_ROMAN, getAccessorySkillSlots, getEffectiveCategoryCounts, getElementChoiceSlots, getEquipmentByInstance,
  getInstanceLabel, getInvalidModifications, getKitSkillOptions, getKitSlots, getLoadState, getUnitsAboveCategoryCap,
  getUnknownStoredRituals, isAccessorySkillAllowed,
} from './equipmentUtils'
import { getModification } from './modificationUtils'
import { getCategoryLimit, getPatente } from './patenteUtils'
import {
  areOpposingElements, canApplyCurse, curseAppliesTo, curseChoiceKey, getAppliedCurseElement, getCurse,
  getCursesBlockedByPatente, getItemCurses,
} from './curseUtils'

/**
 * As etapas do criador do Ordem Paranormal (o redesenho Grimório, C5) e o que falta em cada uma,
 * no molde do criador do D&D (`systems/dnd5e/utils/creatorSteps.ts`).
 *
 * Por baixo, a validação continua por área do draft: as áreas são as etapas do criador antigo
 * (`WizardStep`), cada uma com o seu validador (`isStepComplete`). As escolhas continuam onde o
 * draft as guarda; muda a etapa que as mostra (decisões do dono de 2026-12-06):
 * - toda escolha de perícia vai a Perícias: as 2 do Amnésico, as do poder Treinamento em Perícia
 *   e os Graus de Treinamento do NEX 35% e 70%;
 * - os aumentos de atributo do NEX 20%, 50%, 80% e 95% vão a Atributos;
 * - o ritual do poder paranormal Aprender Ritual se escolhe, e se troca, em Rituais.
 *
 * Cada pendência é uma tarefa no infinitivo ("Escolher mais 2 perícias livres da classe
 * Combatente"), como no D&D. Etapa completa é etapa sem pendência, e o "Concluir" só sai sem
 * nenhuma: a Revisão do Ordem não tem pendência própria. O teste prova, ficha a ficha de um leque
 * grande, que cada área fica sem pendência exatamente quando o validador de hoje a aprova.
 */

/** As etapas do criador, na ordem: a do livro, com Atributos antes da Origem. */
export type CreatorStep =
  | 'name' | 'attributes' | 'origin' | 'class' | 'skills' | 'progression' | 'paranormal' | 'rituals' | 'equipment' | 'review'

export const CREATOR_STEPS: readonly CreatorStep[] = [
  'name', 'attributes', 'origin', 'class', 'skills', 'progression', 'paranormal', 'rituals', 'equipment', 'review',
]

export const CREATOR_STEP_LABELS: Record<CreatorStep, string> = {
  name: 'Nome e NEX',
  attributes: 'Atributos',
  origin: 'Origem',
  class: 'Classe',
  skills: 'Perícias',
  progression: 'Trilha e poderes',
  paranormal: 'Poderes paranormais',
  rituals: 'Rituais',
  equipment: 'Equipamento e patente',
  review: 'Revisão',
}

/**
 * A etapa do criador para a etapa guardada na ficha. As do criador antigo têm o mesmo nome; a
 * desconhecida volta ao começo.
 */
export function toCreatorStep(step: string): CreatorStep {
  return (CREATOR_STEPS as readonly string[]).includes(step) ? (step as CreatorStep) : 'name'
}

/** Uma pendência: a etapa onde se resolve e a tarefa, no infinitivo. */
export type CreatorPending = { step: CreatorStep; text: string }

/**
 * As áreas do draft: as etapas do criador antigo, cada uma com o seu validador em
 * `isStepComplete`, menos a Revisão, que no Ordem só junta as outras.
 */
export type DraftArea = Exclude<WizardStep, 'review'>

export const DRAFT_AREAS: readonly DraftArea[] = WIZARD_STEPS.filter((s): s is DraftArea => s !== 'review')

/**
 * De que áreas vêm as pendências de cada etapa, na ordem em que a etapa as lista. Sem a classe, as
 * Perícias e a Trilha mandam "Escolher a classe" à etapa Classe.
 */
export const CREATOR_STEP_AREAS: Record<CreatorStep, readonly DraftArea[]> = {
  name: ['name'],
  attributes: ['attributes', 'progression'],
  origin: ['origin'],
  class: ['class', 'skills', 'progression'],
  skills: ['origin', 'skills', 'progression'],
  progression: ['progression'],
  paranormal: ['paranormal'],
  rituals: ['rituals', 'paranormal'],
  equipment: ['equipment'],
  review: [],
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

/** "é 1", "são 3": quantas a regra dá, depois de dois-pontos. */
function countIs(n: number): string {
  return n === 1 ? 'é 1' : `são ${n}`
}

/** "2 perícias", "mais 1 perícia": o "mais" só quando já há alguma escolhida. */
function howMany(missing: number, chosen: number, one: string, many: string): string {
  return `${chosen > 0 ? 'mais ' : ''}${plural(missing, one, many)}`
}

function joinWith(items: string[], last: string): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} ${last} ${items[items.length - 1]}`
}

const joinAnd = (items: string[]) => joinWith(items, 'e')
const joinOr = (items: string[]) => joinWith(items, 'ou')

/** Os nomes de poder, que ficam com a inicial maiúscula no começo de um motivo. */
const POWER_NAMES = [...CLASS_POWERS, ...PARANORMAL_POWERS].map(p => p.name)

/** O motivo do motor depois de dois-pontos: a inicial minúscula, menos quando é nome de poder. */
function reason(text: string): string {
  if (POWER_NAMES.some(name => text.startsWith(name))) return text
  return text.charAt(0).toLowerCase() + text.slice(1)
}

function task(step: CreatorStep, text: string): CreatorPending {
  return { step, text }
}

function attributeName(id: string): string {
  return getAttribute(id as Parameters<typeof getAttribute>[0])?.name ?? id
}

/** "do Transcender do NEX 15%": a fonte de um poder paranormal. */
function sourcePhrase(key: ParanormalSourceKey): string {
  if (key === 'origin') return 'dos Traços do Outro Lado (origem)'
  if (key === 'versatility') return `do Transcender da Versatilidade (NEX ${VERSATILITY_NEX}%)`
  return `do Transcender do NEX ${getSourceAcquisitionNex(key)}%`
}

/** "(NEX 45%)" ou "(Versatilidade)": onde mora um poder de classe escolhido. */
function powerPlace(key: string): string {
  if (key === 'versatility') return '(Versatilidade)'
  return `(NEX ${POWER_SLOT_NEX[Number(key.slice('slot-'.length))]}%)`
}

// ── Nome ────────────────────────────────────────────────────────────────────────

function namePending(draft: OrdemCharacterDraft): CreatorPending[] {
  return draft.name.trim().length > 0 ? [] : [task('name', 'Dar um nome ao personagem')]
}

// ── Atributos ───────────────────────────────────────────────────────────────────

/**
 * Espelha `isValidAttributes`: cada atributo entre 0 e 3, no máximo um em 0, e a soma 9 (todos
 * começam em 1, com 4 pontos para distribuir e 1 a mais por zerar um atributo).
 */
function attributesPending(draft: OrdemCharacterDraft): CreatorPending[] {
  const out: CreatorPending[] = []
  const entries = Object.entries(draft.attributes)
  for (const [id, value] of entries) {
    if (!(value >= ATTRIBUTE_MIN && value <= ATTRIBUTE_MAX)) {
      out.push(task('attributes', `Deixar ${attributeName(id)} entre ${ATTRIBUTE_MIN} e ${ATTRIBUTE_MAX}`))
    }
  }
  const zeroed = entries.filter(([, value]) => value === 0).map(([id]) => attributeName(id))
  if (zeroed.length > 1) {
    out.push(task('attributes', `Deixar só um atributo em 0: hoje são ${zeroed.length} (${joinAnd(zeroed)})`))
  }
  const remaining = ATTRIBUTE_POINTS_TOTAL - getAttributeSum(draft.attributes)
  const untouched = entries.every(([, value]) => value === 1)
  if (remaining > 0) {
    out.push(task('attributes', untouched
      ? `Distribuir os ${remaining} pontos de atributo`
      : `Distribuir mais ${plural(remaining, 'ponto', 'pontos')} de atributo`))
  }
  if (remaining < 0) {
    out.push(task('attributes', `Tirar ${plural(-remaining, 'ponto', 'pontos')} dos atributos, que passaram do total`))
  }
  return out
}

// ── Origem ──────────────────────────────────────────────────────────────────────

/** As perícias "à escolha do mestre" da origem sem perícias fixas (o Amnésico), que o jogador escolhe. */
export const GM_SKILL_COUNT = 2

function originPending(draft: OrdemCharacterDraft): CreatorPending[] {
  if (!draft.origin) return [task('origin', 'Escolher a origem')]
  const origin = getOrigin(draft.origin)
  if (!origin) return [task('origin', `Trocar a origem desconhecida (${draft.origin})`)]
  if (origin.skillProficiencies.length > 0) return []
  const chosen = draft.originGmSkillChoices.length
  const of = `da origem ${origin.name}`
  const out: CreatorPending[] = []
  if (chosen < GM_SKILL_COUNT) {
    out.push(task('skills', `Escolher ${howMany(GM_SKILL_COUNT - chosen, chosen, 'perícia', 'perícias')} ${of}`))
  }
  if (chosen > GM_SKILL_COUNT) {
    out.push(task('skills', `Desmarcar ${plural(chosen - GM_SKILL_COUNT, 'perícia', 'perícias')} ${of}: ela dá ${GM_SKILL_COUNT}`))
  }
  // A desconhecida e a marcada duas vezes (M8 da sexta auditoria), que `getInvalidOriginSkillPicks` acha.
  for (const pick of getInvalidOriginSkillPicks(draft)) {
    out.push(task('skills', pick.issue === 'unknown'
      ? `Trocar a perícia desconhecida (${pick.skillId}) nas perícias ${of}`
      : `Trocar ${getSkillName(pick.skillId)} nas perícias ${of}: ela está marcada duas vezes`))
  }
  return out
}

// ── Classe ──────────────────────────────────────────────────────────────────────

const CHOOSE_CLASS = 'Escolher a classe'

function classPending(draft: OrdemCharacterDraft): CreatorPending[] {
  return draft.class ? [] : [task('class', CHOOSE_CLASS)]
}

/**
 * O que falta para as Perícias e a Trilha, que dependem da classe, quando ela não existe: a escolha,
 * ou a troca da classe que a ficha guarda e o app não conhece (um arquivo de outra versão). A área
 * Classe só confere se há uma, como o validador.
 */
function missingClassTask(draft: OrdemCharacterDraft): CreatorPending {
  return task('class', draft.class ? `Trocar a classe desconhecida (${draft.class})` : CHOOSE_CLASS)
}

// ── Perícias ────────────────────────────────────────────────────────────────────

/**
 * "1 da classe e 2 do Intelecto": de onde vem a quantidade de perícias livres. O Intelecto é o do
 * NEX da ficha, com os aumentos (p. 15), como em `getRequiredFreeSkillCount`.
 */
export function describeFreeSkillCount(draft: OrdemCharacterDraft, cls: OrdemClass): string {
  const overlap = getFixedSkillOverlapWithOrigin(draft, cls).length
  const intellect = getEffectiveAttributes(draft).intellect
  const parts = [`${cls.skills.freeChoiceBase} da classe`]
  if (intellect !== 0) parts.push(`${intellect} do Intelecto`)
  if (overlap > 0) parts.push(`${overlap} ${overlap === 1 ? 'da perícia fixa' : 'das perícias fixas'} que a origem já dá`)
  return joinAnd(parts)
}

/** "1 da classe e 2 do Intelecto": de onde vem a quantidade de perícias de cada Grau de Treinamento (`getSkillGradeCount`). */
export function describeSkillGradeCount(draft: OrdemCharacterDraft, cls: OrdemClass): string {
  const intellect = getEffectiveAttributes(draft).intellect
  return `${cls.skillGradeCount} da classe${intellect !== 0 ? ` e ${intellect} do Intelecto` : ''}`
}

/**
 * "Trocar Luta na escolha Luta ou Pontaria da classe Combatente: já vem da origem Lutador": a
 * perícia escolhida na classe que não vale (`getInvalidClassSkillPicks`, p. 22).
 */
function invalidClassPickTask(draft: OrdemCharacterDraft, cls: OrdemClass, pick: InvalidClassSkillPick): CreatorPending {
  const of = `da classe ${cls.name}`
  const where = pick.source === 'group'
    ? `na escolha ${joinOr(cls.skills.choiceGroups[pick.index].from.map(getSkillName))} ${of}`
    : `nas perícias livres ${of}`
  const trade = (why: string) => task('skills', `Trocar ${getSkillName(pick.skillId)} ${where}: ${why}`)
  switch (pick.issue) {
    case 'unknown':
      return task('skills', `Trocar a perícia desconhecida (${pick.skillId}) ${where}`)
    case 'origin':
      return trade(`já vem da origem ${getOrigin(draft.origin ?? '')?.name ?? draft.origin}`)
    case 'fixed':
      return trade('ela já é fixa da classe')
    case 'group': {
      // A primeira escolha de grupo com a perícia: a de antes, quando a repetida é de grupo também.
      const group = cls.skills.choiceGroups[draft.classChoiceGroupPicks.indexOf(pick.skillId)]
      return trade(group ? `já vem da escolha ${joinOr(group.from.map(getSkillName))}` : 'já vem de outra escolha')
    }
    case 'free':
      return trade('ela está marcada duas vezes')
    case 'notInGroup':
      return trade('ela não é uma das opções')
  }
}

/** O porquê da perícia do Perito que não vale (`getInvalidExpertPicks`), depois de dois-pontos. */
const EXPERT_PICK_WHY: Record<Exclude<InvalidExpertPick['issue'], 'unknown'>, string> = {
  forbidden: `${joinAnd(EXPERT_FORBIDDEN_SKILLS.map(getSkillName))} não valem nele`,
  untrained: 'ela não é uma perícia treinada',
  repeated: 'ela está marcada duas vezes',
}

/**
 * O Perito do Especialista: 2 perícias treinadas, menos Luta e Pontaria (`isExpertChoiceComplete`).
 * A marcada que não vale se troca enquanto falta perícia válida; sem vaga, se desmarca (M11).
 */
function expertPending(draft: OrdemCharacterDraft): CreatorPending[] {
  if (!hasExpertAbility(draft)) return []
  const required = Math.min(EXPERT_SKILL_COUNT, getExpertSkillOptions(draft).length)
  const picks = draft.expertSkillChoices
  const invalid = getInvalidExpertPicks(draft)
  const valid = picks.length - invalid.length
  const out: CreatorPending[] = []
  if (valid > required) {
    out.push(task('skills', `Desmarcar ${plural(valid - required, 'perícia', 'perícias')} do Perito: ${countIs(required)}`))
  }
  let room = Math.max(0, required - valid)
  for (const pick of invalid) {
    const verb = room > 0 ? 'Trocar' : 'Desmarcar'
    room = Math.max(0, room - 1)
    const where = verb === 'Trocar' ? 'no Perito' : 'do Perito'
    out.push(task('skills', pick.issue === 'unknown'
      ? `${verb} a perícia desconhecida (${pick.skillId}) ${where}`
      : `${verb} ${getSkillName(pick.skillId)} ${where}: ${EXPERT_PICK_WHY[pick.issue]}`))
  }
  if (required > picks.length) {
    out.push(task('skills', `Escolher ${howMany(required - picks.length, picks.length, 'perícia treinada', 'perícias treinadas')} para o Perito`))
  }
  return out
}

function skillsPending(draft: OrdemCharacterDraft): CreatorPending[] {
  const cls = draft.class ? getOrdemClass(draft.class) : undefined
  if (!cls) return [missingClassTask(draft)]
  const out: CreatorPending[] = []
  const of = `da classe ${cls.name}`

  const picks = draft.classChoiceGroupPicks
  const invalid = getInvalidClassSkillPicks(draft, cls)
  cls.skills.choiceGroups.forEach((group, i) => {
    const names = group.from.map(getSkillName)
    // O grupo que a ficha já tem inteiro vira escolha livre (p. 22, M36 da sexta auditoria).
    if (!picks[i]) {
      out.push(task('skills', isOpenChoiceGroup(draft, cls, i)
        ? `Escolher outra perícia no lugar de ${joinOr(names)} ${of}: você já tem ${joinAnd(names)}`
        : `Escolher ${joinOr(names)} ${of}`))
    }
    const repeated = invalid.find(pick => pick.source === 'group' && pick.index === i)
    if (repeated) out.push(invalidClassPickTask(draft, cls, repeated))
  })
  if (picks.length > cls.skills.choiceGroups.length) {
    const extra = picks.length - cls.skills.choiceGroups.length
    out.push(task('skills', cls.skills.choiceGroups.length === 0
      ? `Desmarcar as perícias de grupo, que a classe ${cls.name} não tem`
      : `Desmarcar ${plural(extra, 'escolha', 'escolhas')} a mais nos grupos de perícia ${of}`))
  }

  const required = getRequiredFreeSkillCount(draft, cls)
  const chosen = draft.classFreeSkillChoices.length
  if (chosen < required) {
    out.push(task('skills', `Escolher ${howMany(required - chosen, chosen, 'perícia livre', 'perícias livres')} ${of}`))
  }
  if (chosen > required) {
    out.push(task('skills', `Desmarcar ${plural(chosen - required, 'perícia livre', 'perícias livres')} ${of}: ${countIs(required)} (${describeFreeSkillCount(draft, cls)})`))
  }
  for (const pick of invalid) if (pick.source === 'free') out.push(invalidClassPickTask(draft, cls, pick))

  out.push(...expertPending(draft))
  return out
}

// ── Trilha e poderes (com os aumentos de atributo, os graus e o Treinamento em Perícia) ──

/**
 * O parâmetro de um poder de classe (as 2 perícias do Treinamento em Perícia, o elemento do
 * Especialista e do Mestre em Elemento), como em `arePowerParamsComplete`: exatamente a conta.
 * `where`: o resto da frase depois do nome ("(NEX 45%)", "na Expansão de Conhecimento do…").
 */
function paramTasks(step: CreatorStep, powerId: string, chosen: number, where: string): CreatorPending[] {
  const spec = POWER_PARAM_SPECS[powerId]
  const of = `${getPower(powerId)?.name ?? powerId} ${where}`
  if (spec.kind === 'skills') {
    if (chosen < spec.count) return [task(step, `Escolher ${howMany(spec.count - chosen, chosen, 'perícia', 'perícias')} do ${of}`)]
    if (chosen > spec.count) return [task(step, `Desmarcar ${plural(chosen - spec.count, 'perícia', 'perícias')} do ${of}: ele dá ${spec.count}`)]
    return []
  }
  if (chosen < spec.count) return [task(step, `Escolher o elemento do ${of}`)]
  if (chosen > spec.count) return [task(step, `Deixar só um elemento no ${of}`)]
  return []
}

/** O porquê da perícia que não sobe de grau (`getSkillGradeSteps`), depois de dois-pontos. */
const GRADE_PICK_WHY: Record<Exclude<SkillGradeStep['invalid'][number]['issue'], 'unknown'>, string> = {
  repeated: 'ela está marcada duas vezes',
  untrained: 'ela não é uma perícia treinada',
  expert: 'ela já é expert',
  needsNex35: `ela já é treinada, e o poder só a sobe para veterana a partir do NEX ${SKILL_TRAINING_VETERAN_NEX}%`,
  needsNex70: `ela já é veterana, e o poder só a sobe para expert a partir do NEX ${SKILL_TRAINING_EXPERT_NEX}%`,
}

/**
 * "Trocar Pilotagem no Grau de Treinamento do NEX 35%: ela não é uma perícia treinada": as perícias de
 * uma escolha de grau que não sobem (M9, M10 e M34 da sexta auditoria). `where`: onde fica a escolha.
 */
function gradePickTasks(step: SkillGradeStep | undefined, where: string): CreatorPending[] {
  return (step?.invalid ?? []).map(pick => task('skills', pick.issue === 'unknown'
    ? `Trocar a perícia desconhecida (${pick.skillId}) ${where}`
    : `Trocar ${getSkillName(pick.skillId)} ${where}: ${GRADE_PICK_WHY[pick.issue]}`))
}

function paramPending(draft: OrdemCharacterDraft): CreatorPending[] {
  const mismatched = getMismatchedPowerElements(draft)
  const gradeSteps = getSkillGradeSteps(draft)
  // Só os poderes do NEX da ficha: o de um espaço acima dele fica guardado, sem pendência (`getPowerParamSlots`).
  return getPowerParamSlots(draft).flatMap(({ key, powerId }) => {
    const chosen = (draft.powerParams[key] ?? []).filter(Boolean).length
    // As perícias se escolhem em Perícias (decisão do dono de 2026-12-06); o elemento, na Trilha.
    const step = POWER_PARAM_SPECS[powerId].kind === 'skills' ? 'skills' : 'progression'
    const tasks = paramTasks(step, powerId, chosen, powerPlace(key))
    // A perícia que o Treinamento em Perícia não sobe no NEX do espaço dele (p. 26, M34).
    const training = gradeSteps.find(item => item.kind === 'training' && item.key === key)
    tasks.push(...gradePickTasks(training, `no ${getPower(powerId)?.name ?? powerId} ${powerPlace(key)}`))
    // O Mestre em Elemento noutro elemento que o do Especialista ("no elemento escolhido", p. 34).
    const tie = mismatched.find(item => item.key === key)
    if (tie) {
      const name = getPower(powerId)?.name ?? powerId
      const from = getPower(tie.fromPowerId)?.name ?? tie.fromPowerId
      tasks.push(task('progression', `Trocar o elemento do ${name} ${powerPlace(key)}: o pré-requisito pede o do seu ${from}, ${ELEMENT_NAMES[tie.element] ?? tie.element}`))
    }
    return tasks
  })
}

/**
 * A trilha que não vale: desconhecida, de outra classe, ou sem a perícia treinada que ela exige
 * (`isTrilhaChoiceValid`). `where`: " da Versatilidade", para a trilha escolhida nela.
 */
function trilhaIssue(cls: OrdemClass, trilhaId: string, where = ''): string {
  const trilha = getTrilha(trilhaId)
  if (!trilha) return `Trocar a trilha desconhecida${where} (${trilhaId})`
  if (trilha.classId !== cls.id) {
    const owner = getOrdemClass(trilha.classId)?.name ?? trilha.classId
    return `Trocar a trilha ${trilha.name}${where}: ela é do ${owner}`
  }
  const skill = getSkillName(trilha.requiredTrainedSkill ?? '')
  return `Trocar a trilha ${trilha.name}${where}, que exige treino em ${skill}, ou treinar ${skill} em Perícias`
}

function classPowerIssue(draft: OrdemCharacterDraft, cls: OrdemClass, powerId: string, slot?: number): string | null {
  const option = getClassPowerOptions(draft, cls, slot).find(o => o.power.id === powerId)
  if (option?.available) return null
  const name = option?.power.name ?? getPower(powerId)?.name ?? powerId
  const where = slot === undefined ? 'da Versatilidade' : `(NEX ${POWER_SLOT_NEX[slot]}%)`
  const why = option ? option.reasons.map(reason).join('; ') : `ele não é um poder do ${cls.name}`
  return `Trocar o poder ${name} ${where}: ${why}`
}

function progressionPending(draft: OrdemCharacterDraft): CreatorPending[] {
  const out: CreatorPending[] = []
  const increases = getRequiredAttributeIncreaseSlots(draft.nex)
  const invalidIncreases = getInvalidAttributeIncreases(draft)
  for (let i = 0; i < increases; i++) {
    const where = `que aumenta no NEX ${ATTRIBUTE_INCREASE_NEX[i]}%`
    const invalid = invalidIncreases.find(item => item.index === i)
    if (!draft.attributeIncreaseChoices[i]) {
      out.push(task('attributes', `Escolher o atributo ${where}`))
    } else if (invalid?.issue === 'unknown') {
      out.push(task('attributes', `Trocar o atributo desconhecido (${invalid.attribute}) ${where}`))
    } else if (invalid) {
      // "Você não pode aumentar um atributo além de 5 desta forma" (p. 26, M12).
      const name = getAttribute(invalid.attribute as AttributeId)?.name ?? invalid.attribute
      out.push(task('attributes', `Trocar o atributo ${where}: ${name} já está em ${ATTRIBUTE_INCREASE_CAP}, o teto dos aumentos`))
    }
  }

  const cls = draft.class ? getOrdemClass(draft.class) : undefined
  if (!cls) return [missingClassTask(draft), ...out]

  if (hasTrilha(draft.nex)) {
    if (!draft.trilha) out.push(task('progression', 'Escolher a trilha'))
    else if (!isTrilhaChoiceValid(draft, cls, draft.trilha)) out.push(task('progression', trilhaIssue(cls, draft.trilha)))
  }

  const slots = getRequiredPowerSlots(draft.nex)
  const empty = POWER_SLOT_NEX.slice(0, slots).filter((_, i) => !draft.powerChoices[i])
  if (empty.length > 0) {
    const what = howMany(empty.length, slots - empty.length, 'poder de classe', 'poderes de classe')
    out.push(task('progression', `Escolher ${what} (${joinAnd(empty.map(nex => `NEX ${nex}%`))})`))
  }
  for (let i = 0; i < slots; i++) {
    const powerId = draft.powerChoices[i]
    const issue = powerId ? classPowerIssue(draft, cls, powerId, i) : null
    if (issue) out.push(task('progression', issue))
  }

  if (hasVersatility(draft.nex)) {
    const choice = draft.versatilityChoice
    if (!choice) {
      out.push(task('progression', 'Escolher a Versatilidade: um poder de classe ou o 1º poder de outra trilha'))
    } else if (choice.kind === 'power') {
      const issue = classPowerIssue(draft, cls, choice.powerId)
      if (issue) out.push(task('progression', issue))
    } else if (choice.trilhaId === draft.trilha) {
      // "O primeiro poder de uma trilha [...] que não a sua" (p. 26, M13).
      const name = getTrilha(choice.trilhaId)?.name ?? choice.trilhaId
      out.push(task('progression', `Trocar a trilha da Versatilidade: ${name} já é a sua trilha, e ela dá o 1º poder de uma trilha diferente`))
    } else if (!isTrilhaChoiceValid(draft, cls, choice.trilhaId)) {
      out.push(task('progression', trilhaIssue(cls, choice.trilhaId, ' da Versatilidade')))
    }
  }

  const gradeCount = getSkillGradeCount(draft, cls)
  const gradeSteps = getSkillGradeSteps(draft)
  getReachedSkillGradeSlots(draft.nex).forEach((nex, i) => {
    const slot = draft.skillGradeChoices[i]
    const where = `do Grau de Treinamento do NEX ${nex}%`
    if (!Array.isArray(slot)) {
      out.push(task('skills', `Escolher ${gradeCount > 0 ? plural(gradeCount, 'perícia', 'perícias') : 'as perícias'} ${where}`))
    } else if (slot.length < gradeCount) {
      out.push(task('skills', `Escolher ${howMany(gradeCount - slot.length, slot.length, 'perícia', 'perícias')} ${where}`))
    } else if (slot.length > gradeCount) {
      out.push(task('skills', `Desmarcar ${plural(slot.length - gradeCount, 'perícia', 'perícias')} ${where}: ${countIs(gradeCount)} (${describeSkillGradeCount(draft, cls)})`))
    }
    const step = gradeSteps.find(item => item.kind === 'grade' && item.key === String(i))
    out.push(...gradePickTasks(step, `no Grau de Treinamento do NEX ${nex}%`))
  })

  out.push(...paramPending(draft))
  return out
}

/** Há o que escolher em Trilha e poderes: a trilha, desde o NEX 10%. */
export function hasProgressionChoices(draft: OrdemCharacterDraft): boolean {
  return hasTrilha(draft.nex)
}

// ── Poderes paranormais ─────────────────────────────────────────────────────────

/** As frases do motor sobre o poder de classe que a Expansão de Conhecimento ensina (`getParanormalInstances`). */
const UNKNOWN_CLASS_POWER = 'Poder de classe desconhecido'
const EXPANSION_OWN_CLASS = 'Expansão de Conhecimento só aprende poderes que NÃO pertençam à sua classe'
const EXPANSION_REPEATED = 'Poder de classe já aprendido por outra Expansão'

/**
 * O motivo de um problema da Expansão de Conhecimento que é do poder de classe ensinado (o motor
 * prefixa os pré-requisitos dele com o nome), ou null quando o problema é da própria Expansão.
 */
function expansionTargetReason(problem: string, targetName: string): string | null {
  if (problem.startsWith(`${targetName}: `)) return reason(problem.slice(targetName.length + 2))
  if (problem === EXPANSION_OWN_CLASS) return 'ela só ensina poder de outra classe'
  if (problem === EXPANSION_REPEATED) return 'outra Expansão de Conhecimento já o ensina'
  return null
}

function paranormalPending(draft: OrdemCharacterDraft): CreatorPending[] {
  const out: CreatorPending[] = []
  if (draft.nex >= VERSATILITY_NEX && !draft.affinityElement) out.push(task('paranormal', 'Escolher o elemento de afinidade'))

  for (const instance of getParanormalInstances(draft)) {
    if (instance.valid) continue
    const from = sourcePhrase(instance.key)
    const { choice, power } = instance
    if (!choice) {
      out.push(task('paranormal', `Escolher o poder paranormal ${from}`))
      continue
    }
    if (!power) {
      out.push(task('paranormal', `Trocar o poder paranormal desconhecido ${from}`))
      continue
    }
    if (power.choice?.kind === 'element' && !choice.element) out.push(task('paranormal', `Escolher o elemento de ${power.name} ${from}`))
    const target = power.choice?.kind === 'class-power' && choice.classPowerId ? getPower(choice.classPowerId) : undefined
    if (power.choice?.kind === 'class-power') {
      if (!choice.classPowerId) out.push(task('paranormal', `Escolher o poder de classe da ${power.name} ${from}`))
      else if (!target) out.push(task('paranormal', `Trocar o poder de classe desconhecido da ${power.name} ${from}`))
      else if (POWER_PARAM_SPECS[target.id]) {
        const chosen = (choice.classPowerParams ?? []).filter(Boolean).length
        out.push(...paramTasks('paranormal', target.id, chosen, `na ${power.name} ${from}`))
      }
    }
    for (const problem of instance.problems) {
      if (instance.ritualProblems.includes(problem)) {
        out.push(task('rituals', `Trocar o ritual do ${power.name} ${from}: ${reason(problem)}`))
        continue
      }
      // O poder de classe desconhecido já virou tarefa acima.
      if (power.choice?.kind === 'class-power' && choice.classPowerId && !target && problem === UNKNOWN_CLASS_POWER) continue
      const targetReason = target ? expansionTargetReason(problem, target.name) : null
      out.push(target && targetReason
        ? task('paranormal', `Trocar ${target.name} na ${power.name} ${from}: ${targetReason}`)
        : task('paranormal', `Trocar ${power.name} ${from}: ${reason(problem)}`))
    }
  }
  return out
}

/**
 * Há o que escolher em Poderes paranormais: uma fonte de poder (o Transcender, a origem que o dá)
 * ou o elemento de afinidade, que todo agente escolhe no NEX 50%.
 */
export function hasParanormalChoices(draft: OrdemCharacterDraft): boolean {
  return draft.nex >= VERSATILITY_NEX || getActiveParanormalSources(draft).length > 0
}

// ── Rituais ─────────────────────────────────────────────────────────────────────

function describeCircles(circles: OrdemRitualCircle[]): string {
  return `${joinOr(circles.map(c => `${c}º`))} círculo`
}

/** O elemento marcado que o ritual não tem: "escolha um elemento entre Conhecimento, Energia, Morte e Sangue" (p. 124, M18). */
function wrongElementTask(name: string, where: string, element: OrdemElement): CreatorPending {
  return task('rituals', `Trocar o elemento de ${name}${where}: o ritual não tem o elemento ${ELEMENT_NAMES[element]}`)
}

function ritualsPending(draft: OrdemCharacterDraft): CreatorPending[] {
  const out: CreatorPending[] = []

  for (const slot of getLearnRitualSlots(draft)) {
    const from = sourcePhrase(slot.key)
    // O ritual que o app não conhece: a mesma frase que o problema da instância dá, e as duas viram uma.
    if (!slot.ritual && draft.paranormalPowerChoices[slot.key]?.ritualId) {
      out.push(task('rituals', `Trocar o ritual do Aprender Ritual ${from}: ritual desconhecido`))
    } else if (!slot.ritual) {
      out.push(task('rituals', `Escolher o ritual do Aprender Ritual ${from} (até o ${slot.maxCircle}º círculo)`))
    } else if (!slot.element) {
      out.push(task('rituals', `Escolher o elemento de ${slot.ritual.name} no Aprender Ritual ${from}`))
    }
  }

  // Os espaços bônus da trilha (Saber Ampliado, Grimório Ritualístico), contados por característica e círculo.
  const missing = new Map<string, { featureName: string; circles: OrdemRitualCircle[]; count: number }>()
  for (const slot of getBonusRitualSlots(draft)) {
    if (slot.complete) continue
    const id = draft.bonusRitualChoices[slot.key]
    const chosen = id ? getRitualById(id) : undefined
    if (id && !chosen) {
      // O ritual que o livro não tem fica guardado até a troca (M15).
      out.push(task('rituals', `Trocar o ritual desconhecido (${id}) no ${slot.featureName}`))
    } else if (chosen && !slot.ritual) {
      out.push(task('rituals', `Trocar ${chosen.name} no ${slot.featureName}: ali só entra ritual de ${describeCircles(slot.circles)}`))
    } else if (slot.ritual && slot.element && !slot.ritual.elements.includes(slot.element)) {
      out.push(wrongElementTask(slot.ritual.name, ` no ${slot.featureName}`, slot.element))
    } else if (slot.ritual && slot.repeatedBy) {
      // Cada ritual se conhece uma vez, e o de mais de um elemento uma vez por elemento (F32, M16).
      const name = slot.element && ritualNeedsElementChoice(slot.ritual) ? `${slot.ritual.name} de ${ELEMENT_NAMES[slot.element]}` : slot.ritual.name
      out.push(task('rituals', `Trocar ${name} no ${slot.featureName}: já conhecido pelo ${slot.repeatedBy}`))
    } else if (slot.ritual) {
      out.push(task('rituals', `Escolher o elemento de ${slot.ritual.name} no ${slot.featureName}`))
    } else {
      const key = `${slot.featureName}|${slot.circles.join()}`
      const entry = missing.get(key) ?? { featureName: slot.featureName, circles: slot.circles, count: 0 }
      entry.count += 1
      missing.set(key, entry)
    }
  }
  for (const { featureName, circles, count } of missing.values()) {
    const what = count === 1 ? 'o ritual' : `${count} rituais`
    out.push(task('rituals', `Escolher ${what} de ${describeCircles(circles)} do ${featureName}`))
  }

  if (draft.class === 'occultist') out.push(...occultistRitualsPending(draft))

  // O elemento do ritual que a trilha ensina (o Amaldiçoar Arma da Lâmina Maldita, p. 124; M18).
  const grants = getTrilhaRitualGrants(draft)
  for (const { ritual, element } of getTrilhaRitualElementIssues(draft)) {
    const feature = grants.find(grant => grant.ritual.id === ritual.id)?.feature.name
    const name = feature ? `${ritual.name} (${feature})` : ritual.name
    out.push(element ? wrongElementTask(name, '', element) : task('rituals', `Escolher o elemento de ${name}`))
  }

  // O Ritual Predileto é um ritual que a ficha conhece ("Escolha um ritual que você conhece", p. 34; M17).
  const favorite = getInvalidFavoriteRitual(draft)
  if (favorite) {
    const ritual = getRitualById(favorite)
    out.push(task('rituals', ritual
      ? `Trocar ${ritual.name} no Ritual Predileto: você não conhece esse ritual`
      : `Trocar o ritual desconhecido (${favorite}) no Ritual Predileto`))
  }
  return out
}

/** Os rituais do Ocultista (Escolhido pelo Outro Lado), como em `isRitualStepComplete`. */
function occultistRitualsPending(draft: OrdemCharacterDraft): CreatorPending[] {
  const out: CreatorPending[] = []
  const expected = getRitualSlotsCount(draft.nex)
  const active = draft.ritualChoices.slice(0, expected)
  const chosen = active.filter(Boolean).length
  if (chosen < expected) out.push(task('rituals', `Escolher ${howMany(expected - chosen, chosen, 'ritual', 'rituais')}`))

  // A mesma instância duas vezes: o ritual de um elemento só, ou o multi-elemento no mesmo elemento.
  const seen = new Set<string>()
  active.forEach((id, index) => {
    if (!id) return
    const ritual = getRitualById(id)
    const name = ritual?.name ?? id
    const where = `no Ritual ${index + 1} do Ocultista`
    // O ritual que o livro não tem (M15) e o acima do círculo do espaço (p. 32, M14).
    if (!ritual) {
      out.push(task('rituals', `Trocar o ritual desconhecido (${id}) ${where}`))
      return
    }
    const cap = getRitualSlotMaxCircle(index)
    if (ritual.circle > cap) {
      const why = index < 3 ? 'os rituais iniciais são de 1º círculo' : `no NEX ${getRitualSlotNex(index)}%, o Ocultista conjura até o ${cap}º círculo`
      out.push(task('rituals', `Trocar ${name} ${where}: ${why}`))
    }
    let key = id
    let label = name
    if (ritual && ritualNeedsElementChoice(ritual)) {
      const element = draft.ritualElementChoices[index]
      if (!element) {
        out.push(task('rituals', `Escolher o elemento de ${name}`))
        return
      }
      if (!ritual.elements.includes(element)) {
        out.push(wrongElementTask(name, ` ${where}`, element))
        return
      }
      key = `${id}::${element}`
      label = `${name} de ${ELEMENT_NAMES[element]}`
    }
    if (seen.has(key)) {
      const rule = ritual && ritualNeedsElementChoice(ritual) ? 'só vale uma vez por elemento' : 'só vale uma vez'
      out.push(task('rituals', `Trocar um dos rituais ${label}: o mesmo ritual ${rule}`))
    }
    seen.add(key)
  })
  return out
}

/**
 * Há o que escolher em Rituais: os do Ocultista, o do Aprender Ritual, os espaços bônus da
 * trilha ou um ritual concedido (o elemento do Amaldiçoar Arma, o ritual predileto).
 */
export function hasRitualChoices(draft: OrdemCharacterDraft): boolean {
  return draft.class === 'occultist'
    || getLearnRitualSlots(draft).length > 0
    || getBonusRitualSlots(draft).length > 0
    || getGrantedRituals(draft).length > 0
}

// ── Equipamento e patente ───────────────────────────────────────────────────────

/** O item a tirar ou a patente a subir quando as unidades não cabem nas vagas da Tabela 3.1. */
function patenteIssue(draft: OrdemCharacterDraft): string | null {
  const patente = getPatente(draft.patente)
  const counts = getEffectiveCategoryCounts(draft)
  let items = 0
  let slots = 0
  // A categoria mais alta que estoura: item de categoria menor desce em vaga maior (F21).
  for (let k = 4; k >= 1; k--) {
    items += counts[k] ?? 0
    slots += getCategoryLimit(patente, k)
    if (items > slots) {
      const excess = items - slots
      const room = slots === 0 ? 'não tem vaga' : `tem ${plural(slots, 'vaga', 'vagas')}`
      return `Tirar ${plural(excess, 'item', 'itens')} de categoria ${CATEGORY_ROMAN[k]} ou maior, ou subir a patente: `
        + `${patente.name} ${room} de categoria ${CATEGORY_ROMAN[k]} ou maior`
    }
  }
  return null
}

function cursePending(draft: OrdemCharacterDraft): CreatorPending[] {
  const out: CreatorPending[] = []
  const blocked = getCursesBlockedByPatente(draft)
  if (blocked.length > 0) {
    const labels = joinAnd(blocked.map(uid => getInstanceLabel(draft, uid)))
    out.push(task('equipment', `Tirar as maldições de ${labels} ou subir a patente: item amaldiçoado só vai a Agente Especial ou acima (p. 144)`))
  }
  for (const uid of draft.equipmentChoices) {
    const curses = getItemCurses(draft, uid)
    if (curses.length === 0) continue
    const item = getEquipmentByInstance(uid)
    if (!item) {
      out.push(task('equipment', `Remover o item desconhecido (${uid})`))
      continue
    }
    const label = getInstanceLabel(draft, uid)
    curses.forEach((curseId, i) => {
      const others = curses.filter((_, j) => j !== i)
      const curse = getCurse(curseId)
      if (!canApplyCurse(item, others, curseId, draft.equipmentCurseChoices, uid)) {
        if (!curse) out.push(task('equipment', `Remover a maldição desconhecida (${curseId}) de ${label}`))
        else if (!curseAppliesTo(curse, item)) out.push(task('equipment', `Trocar a maldição ${curse.name} de ${label}: ela não vale para esse item`))
        else if (others.includes(curseId)) out.push(task('equipment', `Tirar uma das maldições ${curse.name} de ${label}: a mesma maldição não se repete no item`))
        else {
          const element = getAppliedCurseElement(curse, uid, draft.equipmentCurseChoices)
          const rival = others.map(getCurse).find(other => other
            && areOpposingElements(element, getAppliedCurseElement(other, uid, draft.equipmentCurseChoices)))
          if (rival && element) {
            const rivalElement = getAppliedCurseElement(rival, uid, draft.equipmentCurseChoices)
            const [a, b] = [curse.name, rival.name].sort((x, y) => x.localeCompare(y, 'pt-BR'))
            const elements = [ELEMENT_NAMES[element], rivalElement ? ELEMENT_NAMES[rivalElement] : '']
              .sort((x, y) => x.localeCompare(y, 'pt-BR'))
            out.push(task('equipment', `Trocar a maldição ${a} ou ${b} de ${label}: ${elements[0]} e ${elements[1]} são elementos opostos (p. 144)`))
          }
        }
      }
      if (curse?.choice && !draft.equipmentCurseChoices[curseChoiceKey(uid, curse.id)]) {
        const what = curse.choice === 'element' ? 'o elemento' : 'o ritual de 1º círculo'
        out.push(task('equipment', `Escolher ${what} da maldição ${curse.name} em ${label}`))
      }
    })
  }
  return out
}

/**
 * As modificações que não valem na unidade (M19 da sexta auditoria): a que o livro não tem, a que não
 * vale para o tipo de item (Tabelas 3.5, 3.7 e 3.9) e o par que não combina (p. 62).
 */
function modificationPending(draft: OrdemCharacterDraft): CreatorPending[] {
  const out: CreatorPending[] = []
  for (const { uid, issues } of getInvalidModifications(draft)) {
    const label = getInstanceLabel(draft, uid)
    for (const issue of issues) {
      const name = getModification(issue.modId)?.name ?? issue.modId
      if (issue.issue === 'unknown') out.push(task('equipment', `Remover a modificação desconhecida (${issue.modId}) de ${label}`))
      else if (issue.issue === 'notApplicable') out.push(task('equipment', `Tirar a modificação ${name} de ${label}: ela não vale para esse item`))
      else {
        const [a, b] = [name, getModification(issue.withId)?.name ?? issue.withId].sort((x, y) => x.localeCompare(y, 'pt-BR'))
        out.push(task('equipment', `Tirar a modificação ${a} ou ${b} de ${label}: as duas não combinam no mesmo item (p. 62)`))
      }
    }
  }
  return out
}

function equipmentPending(draft: OrdemCharacterDraft): CreatorPending[] {
  const out: CreatorPending[] = []
  const load = getLoadState(draft)
  if (load.impossible) {
    out.push(task('equipment', `Tirar itens: a carga (${load.spaces} espaços) passa do dobro do seu limite (${load.max})`))
  }
  const patente = patenteIssue(draft)
  if (patente) out.push(task('equipment', patente))
  for (const uid of getUnitsAboveCategoryCap(draft)) {
    out.push(task('equipment', `Tirar modificações ou maldições de ${getInstanceLabel(draft, uid)}: o item fica acima da categoria IV, e o livro só deixa escolher até a IV (p. 53)`))
  }
  out.push(...cursePending(draft))
  // O ritual guardado na arma Ritualística é um que a ficha conhece (p. 145; M21).
  for (const { uid, ritualId } of getUnknownStoredRituals(draft)) {
    const label = getInstanceLabel(draft, uid)
    const ritual = getRitualById(ritualId)
    out.push(task('equipment', ritual
      ? `Trocar ${ritual.name} no ritual armazenado de ${label}: você não conhece esse ritual`
      : `Trocar o ritual desconhecido (${ritualId}) no ritual armazenado de ${label}`))
  }
  out.push(...modificationPending(draft))
  for (const slot of getAccessorySkillSlots(draft)) {
    const where = slot.index === 0 ? `de ${slot.label}` : `da Função Adicional de ${slot.label}`
    if (!slot.skillId) out.push(task('equipment', `Escolher a perícia ${where}`))
    // "Exceto Luta e Pontaria" (p. 63; M21).
    else if (!getSkill(slot.skillId)) out.push(task('equipment', `Trocar a perícia desconhecida (${slot.skillId}) ${where}`))
    else if (!isAccessorySkillAllowed(slot.skillId)) {
      out.push(task('equipment', `Trocar ${getSkillName(slot.skillId)} na perícia ${where}: um acessório não beneficia Luta nem Pontaria (p. 63)`))
    }
  }
  const kits = getKitSkillOptions()
  for (const slot of getKitSlots(draft)) {
    const where = slot.kind === 'kit' ? `na perícia do ${slot.label}` : `no kit da modificação Instrumental de ${slot.label}`
    if (!slot.skillId) {
      out.push(task('equipment', slot.kind === 'kit'
        ? `Escolher a perícia do ${slot.label}`
        : `Escolher o kit da modificação Instrumental de ${slot.label}`))
    } else if (!getSkill(slot.skillId)) out.push(task('equipment', `Trocar a perícia desconhecida (${slot.skillId}) ${where}`))
    // "Existe um kit de perícia para cada perícia que exige este item" (p. 63).
    else if (!kits.includes(slot.skillId)) out.push(task('equipment', `Trocar ${getSkillName(slot.skillId)} ${where}: essa perícia não pede kit (p. 63)`))
  }
  for (const slot of getElementChoiceSlots(draft)) {
    if (slot.element) continue
    const name = slot.label.replace(/\s*de \(Elemento\)/i, '')
    out.push(task('equipment', `Escolher o elemento do item ${name}`))
  }
  return out
}

// ── API ─────────────────────────────────────────────────────────────────────────

/**
 * As pendências de uma área do draft, cada uma com a etapa onde se resolve. Exportado para o
 * teste: vazio exatamente quando `isStepComplete` aprova a área.
 */
export function getAreaPending(draft: OrdemCharacterDraft, area: DraftArea): CreatorPending[] {
  switch (area) {
    case 'name': return namePending(draft)
    case 'attributes': return attributesPending(draft)
    case 'origin': return originPending(draft)
    case 'class': return classPending(draft)
    case 'skills': return skillsPending(draft)
    case 'progression': return progressionPending(draft)
    case 'paranormal': return paranormalPending(draft)
    case 'rituals': return ritualsPending(draft)
    case 'equipment': return equipmentPending(draft)
  }
}

/**
 * Tudo o que falta na ficha, etapa a etapa, na ordem do criador. Dentro da etapa, na ordem das
 * áreas de `CREATOR_STEP_AREAS`; a mesma tarefa de duas áreas ("Escolher a classe") entra uma vez.
 */
export function getCreatorPending(draft: OrdemCharacterDraft): CreatorPending[] {
  const byArea = new Map(DRAFT_AREAS.map(area => [area, getAreaPending(draft, area)] as const))
  return CREATOR_STEPS.flatMap(step => {
    const listed = CREATOR_STEP_AREAS[step]
    const areas = [...listed, ...DRAFT_AREAS.filter(area => !listed.includes(area))]
    const texts = areas.flatMap(area => (byArea.get(area) ?? []).filter(p => p.step === step).map(p => p.text))
    return [...new Set(texts)].map(text => task(step, text))
  })
}

/** O que falta numa etapa, nas frases prontas. */
export function getCreatorStepPending(draft: OrdemCharacterDraft, step: CreatorStep): string[] {
  return getCreatorPending(draft).filter(p => p.step === step).map(p => p.text)
}

/** Etapa completa: sem pendência. */
export function isCreatorStepComplete(draft: OrdemCharacterDraft, step: CreatorStep): boolean {
  return getCreatorStepPending(draft, step).length === 0
}

/**
 * As etapas que a ficha mostra, na ordem. Três são condicionais e aparecem com algo a escolher
 * nelas, ou com pendência (que nunca fica escondida): Trilha e poderes, Poderes paranormais e
 * Rituais. `pending`: o `getCreatorPending` da ficha, quando quem chama já o tem.
 */
export function getCreatorSteps(draft: OrdemCharacterDraft, pending: readonly CreatorPending[] = getCreatorPending(draft)): CreatorStep[] {
  return CREATOR_STEPS.filter(step => {
    if (pending.some(p => p.step === step)) return true
    if (step === 'progression') return hasProgressionChoices(draft)
    if (step === 'paranormal') return hasParanormalChoices(draft)
    if (step === 'rituals') return hasRitualChoices(draft)
    return true
  })
}

/** As etapas com pendência, na ordem do criador: sem nenhuma, a ficha conclui. */
export function getCreatorMissingSteps(draft: OrdemCharacterDraft): CreatorStep[] {
  const pending = getCreatorPending(draft)
  const missing = new Set(pending.map(p => p.step))
  return getCreatorSteps(draft, pending).filter(step => step !== 'review' && missing.has(step))
}

/**
 * A etapa em que abre a ficha que chega de fora (o arquivo importado, a cópia de segurança): a
 * primeira com pendência, ou a Revisão, sem nenhuma.
 */
export function getResumeStep(draft: OrdemCharacterDraft): CreatorStep {
  return getCreatorMissingSteps(draft)[0] ?? 'review'
}

/**
 * A etapa está feita: sem pendência e com o que ela precisa já escolhido. As Perícias pedem a
 * classe e a origem, que dão perícias; a Trilha e o Equipamento, a classe. Sem isso, a lista de
 * etapas começava com etapas "feitas" antes de haver ficha (o Equipamento vazio já vale).
 */
export function isCreatorStepDone(
  draft: OrdemCharacterDraft,
  step: CreatorStep,
  pending: readonly CreatorPending[] = getCreatorPending(draft),
): boolean {
  if (step === 'skills' && !(draft.class && draft.origin)) return false
  if ((step === 'progression' || step === 'equipment') && !draft.class) return false
  return !pending.some(p => p.step === step)
}
