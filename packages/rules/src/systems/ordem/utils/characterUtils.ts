import type { OrdemCharacterDraft, VersatilityChoice } from '../types/character'
import type { OrdemClass } from '../types/class'
import type { Trilha, TrilhaFeature } from '../types/trilha'
import type { OrdemRitual, OrdemElement, OrdemRitualCircle } from '../types/ritual'
import type { OriginPowerEffects } from '../types/origin'
import { getOrigin } from './originUtils'
import { getOrdemClass, getFreeSkillChoiceCount } from './classUtils'
import { getTrilhasByClass, getTrilha } from './trilhaUtils'
import { getPower, getPowersByClass } from './powerUtils'
import { SKILLS, getSkill, getSkillName } from './skillUtils'
import { isAttributeId } from './attributeUtils'
import {
  RITUAL_COST, getRitualById, getRitualSlotsCount, RITUAL_CIRCLE_NEX, bonusRitualElementKey, grantedRitualElementKey, ritualNeedsElementChoice,
} from './ritualUtils'
import { getNexStepsReached, getReachedPowerSlots, getReachedAttributeIncreaseSlots, getReachedSkillGradeSlots, ATTRIBUTE_INCREASE_CAP, POWER_SLOT_NEX, TRILHA_FEATURE_NEX, VERSATILITY_NEX, NEX_STEPS, getPeLimit, hasVersatility } from './progressionUtils'
import { getActiveParanormalSources, getExpansionGrantedClassPowers, getParanormalEffects, getParanormalLearnedRituals, getSourceLabel } from './paranormalPowerUtils'
import { getUnmetPrereqs, formatUnmetPrereqs, type PrereqContext } from './prereqUtils'
import type { ClassPower } from '../types/power'

export type DerivedStats = {
  hp: number
  pe: number
  sanity: number
  defense: number
}

/**
 * PV/PE/Sanidade no NEX do personagem — cresce a cada degrau alcançado desde NEX 5% (Tabelas 1.3/1.4/1.5).
 * Defesa = 10 + Agilidade + bônus de proteção equipada (livro pág. 43); `protectionBonus` vem da(s)
 * proteção(ões) do loadout (ver `getEquippedDefenseBonus`). `attributes` deve ser o efetivo (com aumentos de NEX).
 */
export function deriveStats(
  cls: OrdemClass,
  attributes: OrdemCharacterDraft['attributes'],
  nex: number,
  protectionBonus = 0,
): DerivedStats {
  const tiersBeyondFirst = getNexStepsReached(nex)
  return {
    hp: cls.hp.initialFlat + attributes.vigor + tiersBeyondFirst * (cls.hp.perNexFlat + attributes.vigor),
    pe: cls.pe.initialFlat + attributes.presence + tiersBeyondFirst * (cls.pe.perNexFlat + attributes.presence),
    sanity: cls.sanity.initialFlat + tiersBeyondFirst * cls.sanity.perNex,
    defense: 10 + attributes.agility + protectionBonus,
  }
}

/** Perícias treinadas pela origem (fixas, ou as escolhidas no lugar do mestre para o Amnésico). */
export function getOriginSkills(draft: OrdemCharacterDraft): string[] {
  const origin = draft.origin ? getOrigin(draft.origin) : undefined
  if (!origin) return []
  return origin.skillProficiencies.length > 0 ? origin.skillProficiencies : draft.originGmSkillChoices
}

/** Uma perícia do Amnésico que não vale: a que o app não conhece, ou a marcada duas vezes. */
export type InvalidOriginSkillPick = { index: number; skillId: string; issue: 'unknown' | 'repeated' }

/**
 * As perícias do Amnésico que não valem (M8 da sexta auditoria): a desconhecida e a marcada duas
 * vezes, que deixa a origem com uma perícia a menos. A tela não as marca: vêm da ficha importada.
 */
export function getInvalidOriginSkillPicks(draft: OrdemCharacterDraft): InvalidOriginSkillPick[] {
  const origin = draft.origin ? getOrigin(draft.origin) : undefined
  if (!origin || origin.skillProficiencies.length > 0) return []
  const picks = draft.originGmSkillChoices
  return picks.flatMap((id, index): InvalidOriginSkillPick[] => {
    const issue = !getSkill(id) ? 'unknown' : picks.slice(0, index).includes(id) ? 'repeated' : null
    return issue ? [{ index, skillId: id, issue }] : []
  })
}

/**
 * Todas as perícias treinadas do personagem (origem + classe), sem duplicatas.
 * Perícias fixas da classe entram sempre; grupos de escolha e escolhas livres só contam se preenchidos.
 */
export function getTrainedSkills(draft: OrdemCharacterDraft): string[] {
  // Treinamento em Perícia (poder): cada perícia escolhida vira treinada (F27).
  const powerPicks = getPowerSkillPicks(draft)
  const origin = getOriginSkills(draft)
  const cls = draft.class ? getOrdemClass(draft.class) : undefined
  if (!cls) return dedupe([...origin, ...powerPicks])

  const groupPicks = draft.classChoiceGroupPicks.filter((s): s is string => Boolean(s))
  return dedupe([...origin, ...cls.skills.fixed, ...groupPicks, ...draft.classFreeSkillChoices, ...powerPicks])
}

/** Perícias treinadas SEM os picks do poder Treinamento em Perícia (base pra saber o que é upgrade). */
function getTrainedSkillsWithoutPowerPicks(draft: OrdemCharacterDraft): string[] {
  const origin = getOriginSkills(draft)
  const cls = draft.class ? getOrdemClass(draft.class) : undefined
  if (!cls) return dedupe(origin)
  const groupPicks = draft.classChoiceGroupPicks.filter((s): s is string => Boolean(s))
  return dedupe([...origin, ...cls.skills.fixed, ...groupPicks, ...draft.classFreeSkillChoices])
}

function dedupe(ids: string[]): string[] {
  return [...new Set(ids)]
}

/**
 * Perícias já "ocupadas" antes de resolver os grupos/escolhas livres da classe — usadas pra excluir
 * opções repetidas (regra do livro: "se receber uma perícia que já havia recebido pela origem, escolha outra").
 */
function getReservedSkills(draft: OrdemCharacterDraft, cls: OrdemClass): string[] {
  return dedupe([...getOriginSkills(draft), ...cls.skills.fixed])
}

/**
 * O grupo de escolha da classe cujas opções a ficha já tem todas, pela origem ou pelas fixas da
 * classe (o Amnésico combatente com Luta e Pontaria). "Se receber uma perícia que já havia recebido
 * pela origem, escolha outra" (p. 22): o grupo vira uma escolha livre (decisão do dono de
 * 2026-12-10, M36 da sexta auditoria).
 */
export function isOpenChoiceGroup(draft: OrdemCharacterDraft, cls: OrdemClass, groupIndex: number): boolean {
  const group = cls.skills.choiceGroups[groupIndex]
  if (!group) return false
  const reserved = getReservedSkills(draft, cls)
  return group.from.every(id => reserved.includes(id))
}

/**
 * Opções válidas pra um grupo de escolha da classe: sem as perícias já garantidas por origem/classe
 * fixa nem a escolhida noutro grupo. O grupo sem opção nenhuma vira escolha livre
 * (`isOpenChoiceGroup`): qualquer perícia que a ficha ainda não tem.
 */
export function getAvailableChoiceGroupOptions(draft: OrdemCharacterDraft, cls: OrdemClass, groupIndex: number): string[] {
  const group = cls.skills.choiceGroups[groupIndex]
  if (!group) return []
  const reserved = getReservedSkills(draft, cls)
  const otherPicks = draft.classChoiceGroupPicks.slice(0, cls.skills.choiceGroups.length).filter((id, i) => i !== groupIndex && id)
  const from = isOpenChoiceGroup(draft, cls, groupIndex) ? SKILLS.map(skill => skill.id) : group.from
  return from.filter(id => !reserved.includes(id) && !otherPicks.includes(id))
}

/** Opções válidas pra escolha livre da classe (todas as perícias, exceto as já garantidas por origem/classe/grupos). */
export function getAvailableFreeSkillOptions(draft: OrdemCharacterDraft, cls: OrdemClass, allSkillIds: string[]): string[] {
  const reserved = dedupe([...getReservedSkills(draft, cls), ...draft.classChoiceGroupPicks.filter((s): s is string => Boolean(s))])
  return allSkillIds.filter(id => !reserved.includes(id))
}

/** Por que uma perícia escolhida na classe não vale: a que repete outra fonte, a de fora do grupo, a desconhecida. */
export type ClassSkillPickIssue = 'origin' | 'fixed' | 'group' | 'free' | 'notInGroup' | 'unknown'

/** Uma perícia escolhida num grupo da classe (`index`: o do grupo) ou nas livres (`index`: o da lista) que não vale. */
export type InvalidClassSkillPick = { source: 'group' | 'free'; index: number; skillId: string; issue: ClassSkillPickIssue }

/**
 * As perícias escolhidas na classe que não valem (M8 da sexta auditoria): a que repete outra fonte
 * ("Se receber uma perícia que já havia recebido pela origem, escolha outra", p. 22) — a da origem, a
 * fixa da classe, a de um grupo, a marcada duas vezes nas livres —, a que não é opção do grupo e a que
 * o app não conhece. As opções já as tiram; aqui fica a escolha gravada que passou a repetir (a origem
 * trocada depois, a ficha importada). Ela fica guardada, e a etapa Perícias fica pendente até a troca.
 */
export function getInvalidClassSkillPicks(draft: OrdemCharacterDraft, cls: OrdemClass): InvalidClassSkillPick[] {
  const origin = getOriginSkills(draft)
  // As escolhas de grupo além dos grupos da classe já são pendência à parte, e não contam aqui.
  const groupPicks = draft.classChoiceGroupPicks.slice(0, cls.skills.choiceGroups.length)
  const repeats = (id: string): ClassSkillPickIssue | null => {
    if (!getSkill(id)) return 'unknown'
    if (origin.includes(id)) return 'origin'
    if (cls.skills.fixed.includes(id)) return 'fixed'
    return null
  }
  const out: InvalidClassSkillPick[] = []
  cls.skills.choiceGroups.forEach((group, index) => {
    const id = groupPicks[index]
    if (!id) return
    // O grupo aberto (M36) aceita qualquer perícia; o de sempre, só as dele.
    const issue = !getSkill(id) ? 'unknown'
      : !group.from.includes(id) && !isOpenChoiceGroup(draft, cls, index) ? 'notInGroup'
      : repeats(id) ?? (groupPicks.slice(0, index).includes(id) ? 'group' : null)
    if (issue) out.push({ source: 'group', index, skillId: id, issue })
  })
  draft.classFreeSkillChoices.forEach((id, index) => {
    const issue = repeats(id)
      ?? (groupPicks.includes(id) ? 'group' : draft.classFreeSkillChoices.slice(0, index).includes(id) ? 'free' : null)
    if (issue) out.push({ source: 'free', index, skillId: id, issue })
  })
  return out
}

/**
 * Quantas perícias livres a classe pede: as da classe, uma por ponto de Intelecto e uma por perícia
 * fixa repetida. O Intelecto é o do NEX da ficha, com os Aumentos de Atributo: "Caso seu Intelecto
 * aumente, você aprende uma perícia adicional para cada ponto" (p. 15). Os aumentos de item e de
 * ritual ficam de fora, como o livro manda (Sagacidade, p. 147; Aprimorar Mente, p. 125).
 */
export function getRequiredFreeSkillCount(draft: OrdemCharacterDraft, cls: OrdemClass): number {
  // "Se receber uma perícia que já havia recebido pela origem, escolha outra" (pág. 25):
  // perícia repetida não acumula — cada FIXA da classe que colide com a origem vira +1 escolha livre.
  const overlap = getFixedSkillOverlapWithOrigin(draft, cls).length
  return getFreeSkillChoiceCount(cls, getEffectiveAttributes(draft).intellect) + overlap
}

/** Perícias fixas da classe que a origem já forneceu (cada uma dá direito a "escolher outra"). */
export function getFixedSkillOverlapWithOrigin(draft: OrdemCharacterDraft, cls: OrdemClass): string[] {
  const origin = getOriginSkills(draft)
  return cls.skills.fixed.filter(id => origin.includes(id))
}

// ── Perito (habilidade do Especialista) ────────────────────────────────────────

/** Perícias que o Perito nunca pode escolher (ressalva da habilidade). */
export const EXPERT_FORBIDDEN_SKILLS: readonly string[] = ['fighting', 'aim']

/** Quantas perícias o Perito escolhe. */
export const EXPERT_SKILL_COUNT = 2

/** O agente tem a habilidade Perito? (só o Especialista, desde a criação) */
export function hasExpertAbility(draft: OrdemCharacterDraft): boolean {
  return draft.class === 'specialist'
}

/**
 * Dado extra e custo do Perito no NEX atual: 2 PE/+1d6 até NEX 20%, 3 PE/+1d8 em 25%,
 * 4 PE/+1d10 em 55% e 5 PE/+1d12 em 85% (habilidade Eclético e Perito, Tabela 1.4).
 */
export function getExpertDie(nex: number): { pe: number; die: string } {
  if (nex >= 85) return { pe: 5, die: '1d12' }
  if (nex >= 55) return { pe: 4, die: '1d10' }
  if (nex >= 25) return { pe: 3, die: '1d8' }
  return { pe: 2, die: '1d6' }
}

/** Perícias elegíveis pro Perito: as treinadas, menos Luta e Pontaria. */
export function getExpertSkillOptions(draft: OrdemCharacterDraft): string[] {
  return getTrainedSkills(draft).filter(id => !EXPERT_FORBIDDEN_SKILLS.includes(id))
}

/** As perícias do Perito que continuam válidas (ainda treinadas e permitidas), cada uma uma vez. */
export function getExpertSkills(draft: OrdemCharacterDraft): string[] {
  if (!hasExpertAbility(draft)) return []
  const eligible = getExpertSkillOptions(draft)
  return draft.expertSkillChoices.filter((id, i, all) => eligible.includes(id) && all.indexOf(id) === i)
}

/**
 * Uma perícia do Perito que não vale: a desconhecida, Luta ou Pontaria, a não treinada, ou a marcada
 * duas vezes.
 */
export type InvalidExpertPick = { index: number; skillId: string; issue: 'unknown' | 'forbidden' | 'untrained' | 'repeated' }

/**
 * As perícias marcadas no Perito que não valem: "Escolha duas perícias nas quais você é treinado
 * (exceto Luta e Pontaria)" (p. 28). Trocar as perícias treinadas pode invalidar uma escolha antiga
 * (ela deixa de ser treinada); ela fica guardada, e a etapa fica pendente até a troca.
 */
export function getInvalidExpertPicks(draft: OrdemCharacterDraft): InvalidExpertPick[] {
  if (!hasExpertAbility(draft)) return []
  const trained = getTrainedSkills(draft)
  const picks = draft.expertSkillChoices
  return picks.flatMap((id, index): InvalidExpertPick[] => {
    const issue = !getSkill(id) ? 'unknown'
      : EXPERT_FORBIDDEN_SKILLS.includes(id) ? 'forbidden'
      : !trained.includes(id) ? 'untrained'
      : picks.slice(0, index).includes(id) ? 'repeated'
      : null
    return issue ? [{ index, skillId: id, issue }] : []
  })
}

/**
 * As 2 perícias do Perito estão escolhidas e válidas? Toda marcada vale, e são exatamente as 2: com
 * as duas válidas, uma inválida a mais também reprova (M11 da sexta auditoria).
 */
export function isExpertChoiceComplete(draft: OrdemCharacterDraft): boolean {
  if (!hasExpertAbility(draft)) return true
  // Com menos perícias treinadas elegíveis que o exigido (ficha em construção), não travar.
  const available = getExpertSkillOptions(draft).length
  const required = Math.min(EXPERT_SKILL_COUNT, available)
  return draft.expertSkillChoices.length === required && getInvalidExpertPicks(draft).length === 0
}

// ── Progressão por NEX (trilha, poderes, aumento de atributo, grau de treinamento, versatilidade) ──

/**
 * Os atributos no NEX da ficha: os da criação com os Aumentos de Atributo que o NEX já alcançou
 * (teto 5 por atributo, p. 26). O aumento guardado num NEX acima do da ficha (a que baixou o NEX,
 * a importada) fica dormente: volta a valer quando o NEX o alcança.
 */
export function getEffectiveAttributes(draft: OrdemCharacterDraft): OrdemCharacterDraft['attributes'] {
  return getEffectiveAttributesAtNex(draft, draft.nex)
}

/** Os atributos num NEX dado: só os aumentos alcançados até ele (o instante de uma escolha de progressão). */
export function getEffectiveAttributesAtNex(draft: OrdemCharacterDraft, nex: number): OrdemCharacterDraft['attributes'] {
  const effective = { ...draft.attributes }
  for (let i = 0; i < draft.attributeIncreaseChoices.length; i++) {
    if (getReachedAttributeIncreaseSlots(nex)[i] === undefined) break
    const attr = draft.attributeIncreaseChoices[i]
    // O que não é atributo não soma (fica pendente, `getInvalidAttributeIncreases`).
    if (isAttributeId(attr)) effective[attr] = Math.min(ATTRIBUTE_INCREASE_CAP, effective[attr] + 1)
  }
  return effective
}

/** Um Aumento de Atributo alcançado que não vale: o que não é atributo, ou o +1 que passaria de 5. */
export type InvalidAttributeIncrease = { index: number; nex: number; attribute: string; issue: 'unknown' | 'aboveCap' }

/**
 * Os Aumentos de Atributo alcançados que não valem (M12 da sexta auditoria): "Você não pode aumentar
 * um atributo além de 5 desta forma" (p. 26), contados na ordem do NEX, e o que a ficha guarda e não é
 * atributo (um arquivo de outra versão). Os dois ficam guardados, sem somar, e a etapa fica pendente.
 */
export function getInvalidAttributeIncreases(draft: OrdemCharacterDraft): InvalidAttributeIncrease[] {
  const values = { ...draft.attributes }
  return getReachedAttributeIncreaseSlots(draft.nex).flatMap((nex, index): InvalidAttributeIncrease[] => {
    const attr: unknown = draft.attributeIncreaseChoices[index]
    if (!attr) return []
    if (!isAttributeId(attr)) return [{ index, nex, attribute: String(attr), issue: 'unknown' }]
    if (values[attr] + 1 > ATTRIBUTE_INCREASE_CAP) return [{ index, nex, attribute: attr, issue: 'aboveCap' }]
    values[attr] += 1
    return []
  })
}

export function getRequiredPowerSlots(nex: number): number {
  return getReachedPowerSlots(nex).length
}

export function getRequiredAttributeIncreaseSlots(nex: number): number {
  return getReachedAttributeIncreaseSlots(nex).length
}

export function getRequiredSkillGradeSlots(nex: number): number {
  return getReachedSkillGradeSlots(nex).length
}

function getPowerAcquisitionNex(slotIndex?: number): number {
  return slotIndex === undefined ? VERSATILITY_NEX : POWER_SLOT_NEX[slotIndex] ?? Infinity
}

/** Poderes de classe já adquiridos antes de um NEX específico, com seus parâmetros. */
function getPriorClassPowerChoices(draft: OrdemCharacterDraft, acquisitionNex: number): { id: string; params: string[] }[] {
  const choices = draft.powerChoices.flatMap((id, index) => {
    if (!id || POWER_SLOT_NEX[index] >= acquisitionNex) return []
    return [{ id, params: (draft.powerParams[`slot-${index}`] ?? []).filter(Boolean) }]
  })
  if (VERSATILITY_NEX < acquisitionNex && draft.versatilityChoice?.kind === 'power') {
    choices.push({
      id: draft.versatilityChoice.powerId,
      params: (draft.powerParams.versatility ?? []).filter(Boolean),
    })
  }
  return choices
}

/** Perícias disponíveis no instante da escolha, incluindo Treinamento em Perícia anterior. */
function getTrainedSkillsAtNex(draft: OrdemCharacterDraft, acquisitionNex: number): string[] {
  const powerPicks = getPriorClassPowerChoices(draft, acquisitionNex)
    .filter(choice => choice.id === 'skill-training')
    .flatMap(choice => choice.params)
  return dedupe([...getTrainedSkillsWithoutPowerPicks(draft), ...powerPicks])
}

function getClassPowerPrereqContext(draft: OrdemCharacterDraft, acquisitionNex: number): PrereqContext {
  const priorPowers = getPriorClassPowerChoices(draft, acquisitionNex)
  return {
    attributes: getEffectiveAttributesAtNex(draft, acquisitionNex),
    acquisitionNex,
    trainedSkills: getTrainedSkillsAtNex(draft, acquisitionNex),
    hasClassPower: powerId => priorPowers.some(choice => choice.id === powerId),
    getClassPowerElement: powerId => {
      const choice = priorPowers.find(entry => entry.id === powerId)
      return (choice?.params[0] as OrdemElement | undefined) ?? null
    },
    elementCounts: {},
  }
}

/** Um poder do catálogo da classe: se dá pra escolher agora e, se não dá, por quê. */
export type ClassPowerOption = {
  power: ClassPower
  available: boolean
  /** Motivos legíveis do bloqueio (vazio quando disponível). */
  reasons: string[]
}

/**
 * Todo poder da classe avaliado para UM ponto de escolha (um slot, ou a Versatilidade quando
 * `slotIndex` é undefined), com o motivo do bloqueio quando houver. A UI nunca esconde poder:
 * mostra o motivo e desabilita.
 *
 * Pré-requisitos valem no NEX em que a escolha é feita — poder posterior não supre pré-requisito
 * anterior. Poder não-repetível já escolhido em outro slot também bloqueia (com motivo próprio).
 */
export function getClassPowerOptions(
  draft: OrdemCharacterDraft,
  cls: OrdemClass,
  slotIndex?: number,
): ClassPowerOption[] {
  const prereqContext = getClassPowerPrereqContext(draft, getPowerAcquisitionNex(slotIndex))
  const chosenElsewhere = draft.powerChoices.filter((p, i): p is string => Boolean(p) && i !== slotIndex)

  return getPowersByClass(cls.id).map(power => {
    if (!power.repeatable && chosenElsewhere.includes(power.id)) {
      return { power, available: false, reasons: ['Já escolhido em outro poder (não é repetível)'] }
    }
    const unmet = getUnmetPrereqs(power.prereqs, prereqContext)
    return unmet.length === 0
      ? { power, available: true, reasons: [] }
      : { power, available: false, reasons: formatUnmetPrereqs(unmet, prereqContext) }
  })
}

/**
 * Poderes de classe disponíveis para uma escolha, respeitando pré-requisitos no NEX em que ela
 * foi adquirida. Poderes posteriores não podem suprir um pré-requisito anterior.
 */
export function getAvailablePowerOptions(draft: OrdemCharacterDraft, cls: OrdemClass, slotIndex?: number) {
  return getClassPowerOptions(draft, cls, slotIndex).filter(o => o.available).map(o => o.power)
}

/** Um poder no catálogo da etapa Progressão, já resolvido contra os slots do NEX atual. */
export type ClassPowerCatalogEntry = {
  power: ClassPower
  /** Slots que já têm este poder (repetível pode ocupar mais de um). */
  chosenSlots: number[]
  /** Primeiro slot livre que aceita o poder; null = não cabe em nenhum. */
  targetSlot: number | null
  /** Por que não cabe em slot nenhum (vazio quando cabe, ou quando já está escolhido). */
  reasons: string[]
}

/**
 * Catálogo completo dos poderes da classe para a etapa Progressão: em vez de o jogador escolher
 * slot por slot, ele escolhe do catálogo e o poder entra no primeiro slot que o aceita.
 *
 * O slot continua importando porque cada um é adquirido num NEX diferente (POWER_SLOT_NEX), e o
 * pré-requisito é medido nesse NEX. Quando nenhum slot livre aceita, o motivo vem do slot mais
 * favorável (o livre de maior NEX) — é onde o poder teria a melhor chance.
 */
export function getClassPowerCatalog(
  draft: OrdemCharacterDraft,
  cls: OrdemClass,
  slotCount: number,
): ClassPowerCatalogEntry[] {
  const slots = Array.from({ length: slotCount }, (_, i) => draft.powerChoices[i] ?? null)
  const freeSlots = slots.flatMap((id, i) => (id ? [] : [i]))

  const contexts = new Map<number, PrereqContext>()
  const contextFor = (slot: number): PrereqContext => {
    const cached = contexts.get(slot)
    if (cached) return cached
    const ctx = getClassPowerPrereqContext(draft, getPowerAcquisitionNex(slot))
    contexts.set(slot, ctx)
    return ctx
  }

  return getPowersByClass(cls.id).map(power => {
    const chosenSlots = slots.flatMap((id, i) => (id === power.id ? [i] : []))
    // Não-repetível já escolhido: o card aparece como escolhido, sem motivo de bloqueio.
    if (!power.repeatable && chosenSlots.length > 0) {
      return { power, chosenSlots, targetSlot: null, reasons: [] }
    }
    const targetSlot = freeSlots.find(slot => getUnmetPrereqs(power.prereqs, contextFor(slot)).length === 0) ?? null
    if (targetSlot !== null) return { power, chosenSlots, targetSlot, reasons: [] }
    if (freeSlots.length === 0) {
      return {
        power,
        chosenSlots,
        targetSlot: null,
        reasons: ['Você já escolheu todos os poderes do seu NEX — solte um para trocar'],
      }
    }
    const bestSlot = freeSlots[freeSlots.length - 1]
    const ctx = contextFor(bestSlot)
    return { power, chosenSlots, targetSlot: null, reasons: formatUnmetPrereqs(getUnmetPrereqs(power.prereqs, ctx), ctx) }
  })
}

/** A trilha pertence à classe e seus pré-requisitos de perícia foram atendidos? */
export function isTrilhaChoiceValid(draft: OrdemCharacterDraft, cls: OrdemClass, trilhaId: string): boolean {
  const trilha = getTrilha(trilhaId)
  return Boolean(
    trilha
    && trilha.classId === cls.id
    && (!trilha.requiredTrainedSkill || getTrainedSkills(draft).includes(trilha.requiredTrainedSkill)),
  )
}

/**
 * A trilha escolhida na Versatilidade vale? "Um poder de combatente ou o primeiro poder de uma trilha
 * de combatente que não a sua" (p. 26; o mesmo no especialista e no ocultista): da classe, com o
 * requisito de perícia, e diferente da trilha principal (M13 da sexta auditoria).
 */
export function isVersatilityTrilhaValid(draft: OrdemCharacterDraft, cls: OrdemClass, trilhaId: string): boolean {
  return trilhaId !== draft.trilha && isTrilhaChoiceValid(draft, cls, trilhaId)
}

/** Uma trilha da classe com o motivo do bloqueio, quando o requisito de perícia não é atendido. */
export type TrilhaOption = {
  trilha: Trilha
  available: boolean
  reasons: string[]
}

/**
 * Todas as trilhas da classe, com o motivo do bloqueio — a UI mostra a trilha indisponível em vez
 * de escondê-la (o jogador precisa saber que ela existe e o que treinar pra alcançá-la).
 */
export function getTrilhaOptions(draft: OrdemCharacterDraft, cls: OrdemClass): TrilhaOption[] {
  return getTrilhasByClass(cls.id).map(trilha => {
    if (isTrilhaChoiceValid(draft, cls, trilha.id)) return { trilha, available: true, reasons: [] }
    const skill = trilha.requiredTrainedSkill
    return {
      trilha,
      available: false,
      reasons: [skill ? `Requer treino em ${getSkillName(skill)}` : 'Requisito não atendido'],
    }
  })
}

/** Trilhas disponíveis pra escolher em NEX 10%, já filtradas pelos pré-requisitos. */
export function getAvailableTrilhaOptions(draft: OrdemCharacterDraft, cls: OrdemClass): Trilha[] {
  return getTrilhasByClass(cls.id).filter(trilha => isTrilhaChoiceValid(draft, cls, trilha.id))
}

/** Trilhas alternativas pra Versatilidade (NEX 50%) — as da classe, menos a que já foi escolhida. */
export function getVersatilityTrilhaOptions(draft: OrdemCharacterDraft, cls: OrdemClass): TrilhaOption[] {
  return getTrilhaOptions(draft, cls).filter(option => option.trilha.id !== draft.trilha)
}

/** Todas as escolhas de poderes de classe e Versatilidade atendem os requisitos de aquisição. */
export function areClassPowerChoicesValid(draft: OrdemCharacterDraft, cls: OrdemClass): boolean {
  const requiredSlots = getRequiredPowerSlots(draft.nex)
  for (let index = 0; index < requiredSlots; index++) {
    const powerId = draft.powerChoices[index]
    if (!powerId || !getAvailablePowerOptions(draft, cls, index).some(power => power.id === powerId)) return false
  }

  if (hasVersatility(draft.nex) && draft.versatilityChoice?.kind === 'power') {
    // Extraído da closure: dentro do callback o narrowing da união se perde (TS 6).
    const versatilityPowerId = draft.versatilityChoice.powerId
    return getAvailablePowerOptions(draft, cls).some(power => power.id === versatilityPowerId)
  }
  return true
}

/**
 * Quantas perícias cada Grau de Treinamento sobe: "um número de perícias treinadas igual a 1 + Int"
 * (p. 26; 5 + Int no especialista, 3 + Int no ocultista). O Intelecto é o de agora, o do NEX da ficha
 * com todos os aumentos alcançados, no grau do NEX 35% e no do 70% (decisão do dono de 2026-12-10, M35).
 */
export function getSkillGradeCount(draft: OrdemCharacterDraft, cls: OrdemClass): number {
  return cls.skillGradeCount + getEffectiveAttributes(draft).intellect
}

/**
 * Perícias elegíveis pra um slot de Grau de Treinamento (`slotIndex`: 0 no NEX 35%, 1 no 70%): as
 * treinadas que ainda não viraram expert, pelo grau que têm logo antes dele (`getSkillGradeSteps`),
 * na ordem de `getTrainedSkills`.
 */
export function getEligibleSkillGradeOptions(draft: OrdemCharacterDraft, slotIndex = 0): string[] {
  const options = getSkillGradeSteps(draft).find(step => step.kind === 'grade' && step.key === String(slotIndex))?.options ?? []
  return getTrainedSkills(draft).filter(id => options.includes(id))
}

export type SkillGrade = 'destreinado' | 'treinado' | 'veterano' | 'expert'
const GRADES: SkillGrade[] = ['destreinado', 'treinado', 'veterano', 'expert']

/** O NEX a partir do qual o Treinamento em Perícia sobe a perícia treinada (para veterano) e a veterana (para expert), p. 26. */
export const SKILL_TRAINING_VETERAN_NEX = 35
export const SKILL_TRAINING_EXPERT_NEX = 70

/**
 * Por que uma perícia marcada num Grau de Treinamento ou num Treinamento em Perícia não sobe:
 * - `unknown`: o app não a conhece;
 * - `repeated`: marcada duas vezes na mesma escolha;
 * - `untrained`: o Grau de Treinamento só sobe perícia treinada;
 * - `expert`: ela já é expert;
 * - `needsNex35`, `needsNex70`: o Treinamento em Perícia veio antes do NEX que sobe a treinada (35%)
 *   ou a veterana (70%).
 */
export type SkillGradePickIssue = 'unknown' | 'repeated' | 'untrained' | 'expert' | 'needsNex35' | 'needsNex70'

/** Uma escolha que mexe no grau das perícias, no NEX em que vem. */
export type SkillGradeStep = {
  kind: 'training' | 'grade'
  /** Onde a ficha a guarda: a chave do poder (`slot-N`, `versatility`) ou o índice do Grau de Treinamento ("0", "1"). */
  key: string
  nex: number
  picks: string[]
  /** O grau de cada perícia logo antes da escolha (a que não aparece é destreinada). */
  before: Readonly<Record<string, SkillGrade>>
  /** As perícias que a escolha pode subir, pelo grau delas logo antes. */
  options: string[]
  /** As marcadas que não sobem, com o porquê. A escolha fica guardada, e a etapa fica pendente. */
  invalid: { index: number; skillId: string; issue: SkillGradePickIssue }[]
}

/** Por que a perícia não sobe nesta escolha, pelo grau dela agora; null quando sobe. */
function gradeStepIssue(kind: SkillGradeStep['kind'], nex: number, grade: SkillGrade): SkillGradePickIssue | null {
  if (grade === 'expert') return 'expert'
  if (kind === 'grade') return grade === 'destreinado' ? 'untrained' : null
  if (grade === 'treinado' && nex < SKILL_TRAINING_VETERAN_NEX) return 'needsNex35'
  if (grade === 'veterano' && nex < SKILL_TRAINING_EXPERT_NEX) return 'needsNex70'
  return null
}

/**
 * As escolhas que sobem o grau das perícias, na ordem do NEX (M9, M10 e M34 da sexta auditoria). As
 * treinadas da criação começam treinadas, e cada escolha alcançada sobe um grau das que pode subir:
 * - o Treinamento em Perícia, no NEX do espaço do poder (decisão do dono de 2026-12-10, M34): "Você se
 *   torna treinado nessas perícias. A partir de NEX 35%, você pode escolher perícias nas quais já é
 *   treinado para se tornar veterano. A partir de NEX 70%, pode escolher perícias nas quais já é
 *   veterano para se tornar expert" (p. 26);
 * - o Grau de Treinamento, no NEX 35% e no 70%: "escolha um número de perícias treinadas [...]. Seu
 *   grau de treinamento nessas perícias aumenta em um (de treinado para veterano ou de veterano para
 *   expert)" (p. 26).
 * A marcada que não sobe fica guardada, sem mudar o grau. A escolha num NEX acima do da ficha dorme.
 */
export function getSkillGradeSteps(draft: OrdemCharacterDraft): SkillGradeStep[] {
  return getSkillGradeTimeline(draft).steps
}

function getSkillGradeTimeline(draft: OrdemCharacterDraft): { steps: SkillGradeStep[]; grades: Record<string, SkillGrade> } {
  const grades: Record<string, SkillGrade> = {}
  for (const id of getTrainedSkillsWithoutPowerPicks(draft)) if (getSkill(id)) grades[id] = 'treinado'

  const events: Omit<SkillGradeStep, 'before' | 'options' | 'invalid'>[] = []
  for (const choice of getActiveClassPowerChoices(draft)) {
    if (choice.powerId !== 'skill-training') continue
    events.push({ kind: 'training', key: choice.key, nex: choice.acquisitionNex, picks: (draft.powerParams[choice.key] ?? []).filter(Boolean) })
  }
  getReachedSkillGradeSlots(draft.nex).forEach((nex, index) => {
    const slot = draft.skillGradeChoices[index]
    events.push({ kind: 'grade', key: String(index), nex, picks: Array.isArray(slot) ? slot.filter(Boolean) : [] })
  })
  // Os NEX das escolhas não coincidem (15, 30, 35, 45, 50, 60, 70, 75, 90): a ordem é a do livro.
  events.sort((a, b) => a.nex - b.nex)

  const steps = events.map((event): SkillGradeStep => {
    const before = { ...grades }
    const gradeOf = (id: string): SkillGrade => before[id] ?? 'destreinado'
    const options = SKILLS.map(skill => skill.id).filter(id => gradeStepIssue(event.kind, event.nex, gradeOf(id)) === null)
    const invalid: SkillGradeStep['invalid'] = []
    event.picks.forEach((id, index) => {
      const issue = !getSkill(id) ? 'unknown'
        : event.picks.slice(0, index).includes(id) ? 'repeated'
        : gradeStepIssue(event.kind, event.nex, gradeOf(id))
      if (issue) invalid.push({ index, skillId: id, issue })
      else grades[id] = GRADES[GRADES.indexOf(gradeOf(id)) + 1]
    })
    return { ...event, before, options, invalid }
  })
  return { steps, grades }
}

/** Bônus fixo por grau de treinamento (livro, Cap. 2). */
export const GRADE_BONUS: Record<SkillGrade, number> = {
  destreinado: 0,
  treinado: 5,
  veterano: 10,
  expert: 15,
}

/**
 * Grau efetivo de uma perícia: treinada pela origem ou pela classe começa treinada, e cada escolha
 * de Treinamento em Perícia ou de Grau de Treinamento que vale sobe um grau, na ordem do NEX
 * (`getSkillGradeSteps`).
 */
export function getSkillGrade(draft: OrdemCharacterDraft, skillId: string): SkillGrade {
  return getSkillGradeTimeline(draft).grades[skillId] ?? 'destreinado'
}

// ── Poderes com escolha embutida (F27) ─────────────────────────────────────────

/** Poderes que exigem parâmetros: quantos e de que tipo. */
export const POWER_PARAM_SPECS: Record<string, { kind: 'skills' | 'element'; count: number }> = {
  'skill-training': { kind: 'skills', count: 2 },
  'element-specialist': { kind: 'element', count: 1 },
  'element-master': { kind: 'element', count: 1 },
}

/** Um poder de classe escolhido: onde mora (`slot-N` ou `versatility`) e o NEX em que veio. */
export type ClassPowerChoice = { key: string; powerId: string; acquisitionNex: number }

/**
 * Os poderes de classe que a ficha tem no NEX dela: os dos espaços alcançados e o da Versatilidade
 * a partir do NEX 50%. O de um espaço acima do NEX (a ficha que baixou o NEX, a importada) fica
 * guardado, dormente: não entra nas contas, nos efeitos nem nas pendências, e volta a valer quando
 * o NEX o alcança (M4 da sexta auditoria).
 */
export function getActiveClassPowerChoices(draft: OrdemCharacterDraft): ClassPowerChoice[] {
  const reached = getRequiredPowerSlots(draft.nex)
  const choices: ClassPowerChoice[] = []
  draft.powerChoices.slice(0, reached).forEach((id, i) => {
    if (id) choices.push({ key: `slot-${i}`, powerId: id, acquisitionNex: POWER_SLOT_NEX[i] })
  })
  const versatility = getActiveVersatility(draft)
  if (versatility?.kind === 'power') choices.push({ key: 'versatility', powerId: versatility.powerId, acquisitionNex: VERSATILITY_NEX })
  return choices
}

/**
 * A Versatilidade que vale: a partir do NEX 50% (p. 26). Antes, a escolha guardada dorme. A trilha
 * principal escolhida nela não vale ("uma trilha [...] que não a sua", M13): fica guardada, sem
 * repetir a habilidade do NEX 10%, e a etapa pede a troca.
 */
export function getActiveVersatility(draft: OrdemCharacterDraft): VersatilityChoice | null {
  if (!hasVersatility(draft.nex)) return null
  const choice = draft.versatilityChoice
  if (choice?.kind === 'trilha' && choice.trilhaId === draft.trilha) return null
  return choice
}

/** Os poderes com parâmetro que a ficha tem no NEX dela (espaços alcançados + Versatilidade a partir do 50%). */
export function getPowerParamSlots(draft: OrdemCharacterDraft): { key: string; powerId: string }[] {
  return getActiveClassPowerChoices(draft)
    .filter(choice => POWER_PARAM_SPECS[choice.powerId])
    .map(({ key, powerId }) => ({ key, powerId }))
}

/** Perícias escolhidas em todas as instâncias de Treinamento em Perícia. */
export function getPowerSkillPicks(draft: OrdemCharacterDraft): string[] {
  return getPowerParamSlots(draft)
    .filter(s => s.powerId === 'skill-training')
    .flatMap(s => draft.powerParams[s.key] ?? [])
    .filter(Boolean)
}

/** Elemento escolhido pra um poder de elemento da PRÓPRIA classe (primeira instância preenchida). */
export function getOwnChosenElementForPower(draft: OrdemCharacterDraft, powerId: string): OrdemElement | null {
  const slot = getPowerParamSlots(draft).find(s => s.powerId === powerId && (draft.powerParams[s.key] ?? []).length > 0)
  return slot ? ((draft.powerParams[slot.key][0] as OrdemElement) ?? null) : null
}

/** Elemento escolhido pra um poder de elemento, incluindo os aprendidos via Expansão de Conhecimento. */
export function getChosenElementForPower(draft: OrdemCharacterDraft, powerId: string): OrdemElement | null {
  const own = getOwnChosenElementForPower(draft, powerId)
  if (own) return own
  const granted = getExpansionGrantedClassPowers(draft).find(g => g.powerId === powerId && g.params.length > 0)
  return granted ? (granted.params[0] as OrdemElement) : null
}

/** O poder de que o pré-requisito herda o elemento ("Especialista em Elemento no elemento escolhido"), ou null. */
function getElementTiePowerId(powerId: string): string | null {
  const prereq = getPower(powerId)?.prereqs?.find(p => p.kind === 'classPower' && p.sameElementParam)
  return prereq?.kind === 'classPower' ? prereq.powerId : null
}

/** Um poder de classe cujo elemento o pré-requisito prende ao de outro poder, e o elemento que ele tem de ter. */
export type TiedPowerElement = {
  /** "slot-N" ou "versatility". */
  key: string
  powerId: string
  /** O poder de que ele herda o elemento (o Especialista em Elemento). */
  fromPowerId: string
  /** O elemento do outro, escolhido num poder anterior ao NEX deste. */
  element: OrdemElement
}

/**
 * O elemento que o pré-requisito prende a cada poder de classe da ficha: o Mestre em Elemento pede o
 * "Especialista em Elemento no elemento escolhido" (p. 34), e o elemento dele é o do Especialista que
 * veio antes. Fica de fora o poder sem o outro com elemento antes dele: aí, a pendência é a do outro
 * (o elemento que falta) ou a do pré-requisito (o poder que falta).
 */
export function getTiedPowerElements(draft: OrdemCharacterDraft): TiedPowerElement[] {
  return getActiveClassPowerChoices(draft).flatMap(({ key, powerId, acquisitionNex }) => {
    const fromPowerId = getElementTiePowerId(powerId)
    if (!fromPowerId) return []
    const element = getPriorClassPowerChoices(draft, acquisitionNex).find(choice => choice.id === fromPowerId)?.params[0]
    return element ? [{ key, powerId, fromPowerId, element: element as OrdemElement }] : []
  })
}

/**
 * Os poderes de classe com um elemento que não é o que o pré-requisito pede (o Mestre em Elemento
 * noutro elemento que o do Especialista, M6 da sexta auditoria). A escolha fica guardada, e a etapa
 * Trilha e poderes fica pendente até o elemento ser o do outro poder.
 */
export function getMismatchedPowerElements(draft: OrdemCharacterDraft): (TiedPowerElement & { chosen: string })[] {
  return getTiedPowerElements(draft).flatMap(tie => {
    const params = (draft.powerParams[tie.key] ?? []).filter(Boolean)
    return params.length === 1 && params[0] !== tie.element ? [{ ...tie, chosen: params[0] }] : []
  })
}

/** Todas as instâncias de poderes com parâmetro estão preenchidas? (valida o passo Progressão) */
export function arePowerParamsComplete(draft: OrdemCharacterDraft): boolean {
  return getPowerParamSlots(draft).every(s => {
    const spec = POWER_PARAM_SPECS[s.powerId]
    const values = (draft.powerParams[s.key] ?? []).filter(Boolean)
    return values.length === spec.count
  })
}

// ── Personalização da ficha (F24) ──────────────────────────────────────────────

/** O agente tem, no NEX dele, um poder de classe da PRÓPRIA classe (via slots alcançados ou Versatilidade)? */
export function hasOwnClassPower(draft: OrdemCharacterDraft, powerId: string): boolean {
  return getActiveClassPowerChoices(draft).some(choice => choice.powerId === powerId)
}

/**
 * O agente tem um poder de classe, de qualquer via: slots regulares, Versatilidade ou aprendido
 * de outra classe via Expansão de Conhecimento (poder paranormal)? Usar esta versão nos efeitos
 * da ficha — assim um poder expandido acende a mesma maquinaria (custos de ritual, dano etc.).
 */
export function hasClassPower(draft: OrdemCharacterDraft, powerId: string): boolean {
  if (hasOwnClassPower(draft, powerId)) return true
  return getExpansionGrantedClassPowers(draft).some(g => g.powerId === powerId)
}

/** Tem o poder Ritual Predileto (escolha um ritual conhecido: custo −1 PE)? */
export function hasFavoredRitualPower(draft: OrdemCharacterDraft): boolean {
  return hasClassPower(draft, 'favored-ritual')
}

/**
 * O agente alcançou a feature de uma trilha específica? Vale pela trilha própria (NEX alcançado)
 * ou pela Versatilidade (NEX 50%), que concede só a 1ª feature (NEX 10%) de outra trilha.
 */
export function hasTrilhaFeature(draft: OrdemCharacterDraft, trilhaId: string, nex: number): boolean {
  if (draft.trilha === trilhaId && draft.nex >= nex) return true
  const versatility = getActiveVersatility(draft)
  return nex === TRILHA_FEATURE_NEX[0] && versatility?.kind === 'trilha' && versatility.trilhaId === trilhaId
}

/**
 * Tem a habilidade Lâmina Maldita (trilha Lâmina Paranormal, NEX 10%)? Também vale quando
 * a Versatilidade concedeu o 1º poder dessa trilha. Efeitos: ensina o Amaldiçoar Arma, ou o deixa
 * 1 PE mais barato a quem já o conhece (`getTrilhaRitualGrants`), e os ataques com a arma
 * amaldiçoada podem usar Ocultismo.
 */
export function hasLaminaMaldita(draft: OrdemCharacterDraft): boolean {
  return hasTrilhaFeature(draft, 'paranormal-blade', TRILHA_FEATURE_NEX[0])
}

/**
 * Redução de categoria da Arma Favorita (trilha Aniquilador): 0 antes de NEX 10%, e I/II/III/IV
 * em NEX 10/40/65/99 (A Favorita, Técnica Secreta, Técnica Sublime, Máquina de Matar). A
 * Versatilidade (NEX 50%) só concede o 1º poder de outra trilha — se for Aniquilador, isso é
 * só "A Favorita", então a redução fica fixa em I, sem escalar com o NEX de quem versatilizou.
 */
export function getFavoriteWeaponReduction(draft: OrdemCharacterDraft): number {
  if (draft.trilha === 'annihilator') {
    if (draft.nex >= 99) return 4
    if (draft.nex >= 65) return 3
    if (draft.nex >= 40) return 2
    if (draft.nex >= 10) return 1
    return 0
  }
  return hasTrilhaFeature(draft, 'annihilator', TRILHA_FEATURE_NEX[0]) ? 1 : 0
}

/**
 * Redução de categoria das Ferramentas Favoritas (origem Engenheiro): I fixo, sem escalar —
 * ao contrário da Arma Favorita, é um poder de origem, ativo desde a criação da ficha. Vem do efeito
 * declarado no poder (`favoriteEquipmentReduction`, origins.json; M27 da sexta auditoria).
 */
export function getFavoriteEquipmentReduction(draft: OrdemCharacterDraft): number {
  return getOriginEffects(draft).favoriteEquipmentReduction ?? 0
}

/**
 * Perícia de ataque alternativa VÁLIDA de uma arma: o teste é fixo pela arma (Luta corpo a
 * corpo / Pontaria à distância); a única exceção do livro é usar Ocultismo com a arma
 * amaldiçoada via Lâmina Maldita. Escolhas fora disso são ignoradas.
 */
export function getWeaponSkillOverride(draft: OrdemCharacterDraft, uid: string): 'occultism' | undefined {
  return draft.weaponSkillChoices[uid] === 'occultism' && hasLaminaMaldita(draft) ? 'occultism' : undefined
}

/**
 * Custo final de conjuração de um ritual conhecido, com as reduções determinísticas:
 * Ritual Predileto (−1 PE no ritual escolhido), Lâmina Maldita (−1 PE no Amaldiçoar Arma de quem
 * já o conhecia, `getTrilhaRitualGrants`) e Tatuagem Ritualística (−1 PE em ritual de alcance
 * pessoal que mira só você). Acumulam (texto do Ritual Predileto); nunca abaixo de 0.
 *
 * `ritualElement` é o elemento já resolvido da INSTÂNCIA (ver `getSlotRitualElement`/
 * `getGrantedRitualElement`) — necessário pra rituais multi-elemento, que podem ser conhecidos
 * mais de uma vez (uma por elemento). Omitir só é seguro pra rituais de elemento único.
 */
export function getRitualCost(draft: OrdemCharacterDraft, ritual: OrdemRitual, ritualElement?: OrdemElement): { cost: number; notes: string[] } {
  let cost = RITUAL_COST[ritual.circle]
  const notes: string[] = []
  if (hasFavoredRitualPower(draft) && draft.favoriteRitual === ritual.id) {
    cost -= 1
    notes.push('predileto −1')
  }
  // Lâmina Maldita: "Se já o conhece, seu custo é reduzido em –1 PE" (p. 35). Quem o aprende pela
  // trilha paga o custo do círculo.
  for (const grant of getTrilhaRitualGrants(draft)) {
    if (grant.ritual.id !== ritual.id || grant.costReduction <= 0) continue
    cost -= grant.costReduction
    notes.push(`${grant.feature.name} −${grant.costReduction}`)
  }
  // Mestre em Elemento: −1 PE nos rituais do elemento escolhido (multi-elemento usa o elemento da instância).
  const masterElement = getChosenElementForPower(draft, 'element-master')
  if (masterElement) {
    const element = ritualElement ?? (ritual.elements.length > 1 ? undefined : ritual.elements[0])
    if (element === masterElement) {
      cost -= 1
      notes.push('Mestre em Elemento −1')
    }
  }
  // Tatuagem Ritualística: só rituais de alcance PESSOAL que miram "você" (uma minoria dos de
  // alcance pessoal são área centrada em você, ex. Presença do Medo — não contam).
  if (hasClassPower(draft, 'ritualistic-tattoo') && ritual.range === 'pessoal' && ritual.target === 'você') {
    cost -= 1
    notes.push('Tatuagem Ritualística −1')
  }
  return { cost: Math.max(0, cost), notes }
}

// ── Rituais e efeitos concedidos por trilha ─────────────────────────────────────

export type GrantedRitual = {
  ritual: OrdemRitual
  /** Rótulo da fonte que ensinou o ritual (ex.: "Trilha Conduíte" ou "Versatilidade"). */
  source: string
  /**
   * Elemento da instância, quando a fonte já o resolveu (rituais do Aprender Ritual). Concedidos
   * por trilha continuam resolvendo por `ritualElementChoices` (`getGrantedRitualElement`).
   */
  element?: OrdemElement
}

/**
 * Features de trilha já alcançadas: as da trilha do personagem (NEX já alcançado) + a 1ª feature
 * (NEX 10%) de outra trilha, se a Versatilidade (NEX 50%) a concedeu. Base compartilhada por
 * `getGrantedRituals` e pelos getters de efeito de trilha (DT de ritual, limite de PE...).
 */
export function getReachedTrilhaFeaturesWithSource(draft: OrdemCharacterDraft): ReachedTrilhaFeature[] {
  const result: ReachedTrilhaFeature[] = []
  const trilha = draft.trilha ? getTrilha(draft.trilha) : undefined
  if (trilha) {
    for (const feature of trilha.features.filter(f => f.nex <= draft.nex)) {
      result.push({ feature, source: `Trilha ${trilha.name}`, trilhaId: trilha.id, acquisitionNex: feature.nex })
    }
  }
  const versatility = getActiveVersatility(draft)
  if (versatility?.kind === 'trilha') {
    const versTrilha = getTrilha(versatility.trilhaId)
    if (versTrilha) {
      for (const feature of versTrilha.features.filter(f => f.nex <= TRILHA_FEATURE_NEX[0])) {
        // A Versatilidade concede a feature no NEX 50%, não no NEX 10% dela — o que importa para
        // "a cada NOVO círculo" (Saber Ampliado) é quando o agente de fato recebeu a feature.
        result.push({ feature, source: 'Versatilidade', trilhaId: versTrilha.id, acquisitionNex: VERSATILITY_NEX })
      }
    }
  }
  return result
}

export type ReachedTrilhaFeature = {
  feature: TrilhaFeature
  /** Rótulo da fonte, pra exibição (ex.: "Trilha Graduado", "Versatilidade"). */
  source: string
  trilhaId: string
  /** NEX em que o agente recebeu esta feature (o da feature, ou 50% se veio da Versatilidade). */
  acquisitionNex: number
}

/** Uma característica de trilha que ensina um ritual ("Você aprende o ritual X"), e o que ela faz na ficha. */
export type TrilhaRitualGrant = {
  ritual: OrdemRitual
  feature: TrilhaFeature
  /** Rótulo da fonte (ex.: "Trilha Lâmina Paranormal" ou "Versatilidade"). */
  source: string
  /**
   * A ficha já conhece o ritual por outra fonte (`knowsRitualOutsideTrilha`), em qualquer elemento:
   * a característica não o ensina de novo.
   */
  knownElsewhere: boolean
  /** O desconto em PE que a característica dá a quem já o conhecia (a Lâmina Maldita, p. 35); 0 sem ele. */
  costReduction: number
}

/**
 * A ficha conhece o ritual fora das características de trilha, em qualquer elemento? Os espaços
 * abertos do Ocultista, o Aprender Ritual das fontes paranormais ativas (o ritual escolhido nele;
 * o que mais falte no poder é pendência dele) e os espaços bônus de trilha.
 */
function knowsRitualOutsideTrilha(draft: OrdemCharacterDraft, ritualId: string): boolean {
  if (draft.class === 'occultist' && draft.ritualChoices.slice(0, getRitualSlotsCount(draft.nex)).includes(ritualId)) return true
  for (const key of getActiveParanormalSources(draft)) {
    const choice = draft.paranormalPowerChoices[key]
    if (choice?.powerId === 'learn-ritual' && choice.ritualId === ritualId) return true
  }
  return getBonusRitualSlots(draft).some(slot => slot.ritual?.id === ritualId)
}

/**
 * Os rituais que as características de trilha alcançadas ensinam, os da trilha e o da 1ª
 * característica de outra trilha que a Versatilidade (NEX 50%) deu, um por ritual. O que a ficha já
 * conhece por outra fonte não é ensinado de novo: a Lâmina Maldita o deixa 1 PE mais barato ("Se já
 * o conhece, seu custo é reduzido em –1 PE", p. 35), em qualquer elemento (decisão do dono de
 * 2026-12-10, M37 da sexta auditoria).
 */
export function getTrilhaRitualGrants(draft: OrdemCharacterDraft): TrilhaRitualGrant[] {
  const result: TrilhaRitualGrant[] = []
  const seen = new Set<string>()
  for (const { feature, source } of getReachedTrilhaFeaturesWithSource(draft)) {
    const ritualId = feature.grantsRitual
    if (!ritualId || seen.has(ritualId)) continue
    const ritual = getRitualById(ritualId)
    if (!ritual) continue
    seen.add(ritualId)
    const knownElsewhere = knowsRitualOutsideTrilha(draft, ritualId)
    result.push({ ritual, feature, source, knownElsewhere, costReduction: knownElsewhere ? feature.knownRitualCostReduction ?? 0 : 0 })
  }
  return result
}

/**
 * Rituais que o personagem aprende automaticamente por características de trilha
 * (`getTrilhaRitualGrants`), sem os que a ficha já conhece por outra fonte. São bônus: NÃO contam
 * no limite de rituais conhecidos.
 */
export function getTrilhaGrantedRituals(draft: OrdemCharacterDraft): GrantedRitual[] {
  return getTrilhaRitualGrants(draft)
    .filter(grant => !grant.knownElsewhere)
    .map(({ ritual, source }) => ({ ritual, source }))
}

/** O ritual de mais de um elemento que a trilha ensina, sem o elemento ou com um que ele não tem. */
export type TrilhaRitualElementIssue = { ritual: OrdemRitual; source: string; element: OrdemElement | null }

/**
 * O ritual de mais de um elemento que a trilha ensina (o Amaldiçoar Arma da Lâmina Maldita) pede o
 * elemento, da lista dele: "Quando aprender este ritual, escolha um elemento entre Conhecimento,
 * Energia, Morte e Sangue" (p. 124; M18 da sexta auditoria). Os que faltam ou não valem.
 */
export function getTrilhaRitualElementIssues(draft: OrdemCharacterDraft): TrilhaRitualElementIssue[] {
  return getTrilhaGrantedRituals(draft).flatMap(({ ritual, source }) => {
    if (!ritualNeedsElementChoice(ritual)) return []
    const element = draft.ritualElementChoices[grantedRitualElementKey(ritual.id)] ?? null
    return element && ritual.elements.includes(element) ? [] : [{ ritual, source, element }]
  })
}

/**
 * TODOS os rituais concedidos fora dos slots do Ocultista: features de trilha + instâncias
 * válidas do poder paranormal Aprender Ritual (que também não contam no limite de escolhas do
 * Ocultista — o limite delas é o Intelecto, validado pelo motor) + os slots bônus de trilha
 * (Saber Ampliado / Grimório Ritualístico). Duplicatas ritual+elemento entre as fontes são
 * impedidas pela validação das instâncias, não deduplicadas aqui.
 */
export function getGrantedRituals(draft: OrdemCharacterDraft): GrantedRitual[] {
  const learned = getParanormalLearnedRituals(draft)
    .map(({ ritual, element, source }) => ({ ritual, source, element }))
  // O espaço bônus que repete outro ritual conhecido não ensina de novo (M16).
  const bonus = getBonusRitualSlots(draft).flatMap(slot =>
    slot.ritual && !slot.repeatedBy ? [{ ritual: slot.ritual, source: slot.sourceLabel, element: slot.element ?? undefined }] : [],
  )
  return [...getTrilhaGrantedRituals(draft), ...learned, ...bonus]
}

/**
 * Os rituais que a ficha conhece, cada um uma vez: os dos espaços abertos do Ocultista (os do livro)
 * e os concedidos (`getGrantedRituals`: a trilha, o Aprender Ritual, os espaços bônus).
 */
export function getKnownRitualIds(draft: OrdemCharacterDraft): string[] {
  const chosen = draft.class === 'occultist'
    ? draft.ritualChoices.slice(0, getRitualSlotsCount(draft.nex)).filter((id): id is string => Boolean(id && getRitualById(id)))
    : []
  return [...new Set([...chosen, ...getGrantedRituals(draft).map(granted => granted.ritual.id)])]
}

/**
 * O Ritual Predileto marcado que a ficha não conhece: "Escolha um ritual que você conhece" (p. 34;
 * M17 da sexta auditoria). O ritual trocado depois e o id que o livro não tem ficam guardados, sem
 * efeito, até a troca. Sem o poder, a escolha dorme.
 */
export function getInvalidFavoriteRitual(draft: OrdemCharacterDraft): string | null {
  const id = draft.favoriteRitual
  if (!id || !hasFavoredRitualPower(draft)) return null
  return getKnownRitualIds(draft).includes(id) ? null : id
}

// ── Slots de ritual bônus de trilha (Saber Ampliado / Grimório Ritualístico) ────

export type BonusRitualSlot = {
  /** Chave estável do slot em `draft.bonusRitualChoices` (ex.: "scholar-10-circle-2"). */
  key: string
  /** Rótulo da fonte pra ficha e PDF (ex.: "Saber Ampliado (Trilha Graduado)"). */
  sourceLabel: string
  featureName: string
  /** Círculos aceitos neste slot (os base da feature, ou o círculo recém-liberado). */
  circles: OrdemRitualCircle[]
  ritual: OrdemRitual | null
  /** Elemento da instância: o escolhido nos multi-elemento, o único nos demais. */
  element: OrdemElement | null
  /**
   * Quem já conhece o ritual (com o elemento, no de mais de um) antes deste espaço: um espaço do
   * Ocultista, um Aprender Ritual ou outro espaço bônus (M16). O espaço que repete fica guardado, sem
   * ensinar o ritual de novo, até a troca.
   */
  repeatedBy: string | null
  /** Ritual escolhido — e o elemento também, quando o ritual é multi-elemento —, sem repetir outro. */
  complete: boolean
}

/** A instância de um ritual: o id, ou o par com o elemento no de mais de um (sem o elemento, nenhuma). */
function ritualInstanceOf(ritual: OrdemRitual, element: OrdemElement | null | undefined): string | null {
  if (ritual.elements.length > 1) return element ? `${ritual.id}::${element}` : null
  return ritual.id
}

/**
 * Quem conhece cada ritual antes dos espaços bônus da trilha, na ordem da etapa Rituais: os espaços
 * abertos do Ocultista e o ritual escolhido em cada Aprender Ritual. O ritual da trilha fica de fora:
 * a trilha não o ensina a quem já o conhece por um espaço bônus (`getTrilhaRitualGrants`).
 */
function getRitualHoldersBeforeBonus(draft: OrdemCharacterDraft): Map<string, string> {
  const held = new Map<string, string>()
  const hold = (ritual: OrdemRitual | undefined, element: OrdemElement | null | undefined, label: string) => {
    const instance = ritual ? ritualInstanceOf(ritual, element) : null
    if (instance && !held.has(instance)) held.set(instance, label)
  }
  if (draft.class === 'occultist') {
    draft.ritualChoices.slice(0, getRitualSlotsCount(draft.nex)).forEach((id, index) => {
      const ritual = id ? getRitualById(id) : undefined
      hold(ritual, ritual && ritual.elements.length > 1 ? draft.ritualElementChoices[index] : ritual?.elements[0], `Ritual ${index + 1} do Ocultista`)
    })
  }
  for (const key of getActiveParanormalSources(draft)) {
    const choice = draft.paranormalPowerChoices[key]
    if (choice?.powerId !== 'learn-ritual' || !choice.ritualId) continue
    const ritual = getRitualById(choice.ritualId)
    hold(ritual, ritual && ritual.elements.length > 1 ? choice.ritualElement : ritual?.elements[0], `Aprender Ritual (${getSourceLabel(key)})`)
  }
  return held
}

/**
 * Slots de ritual bônus abertos pelas features de trilha alcançadas (hoje só o Graduado):
 * os `baseCount` slots da aquisição (quantidade fixa, ou igual ao Intelecto no NEX em que a
 * feature foi recebida) + 1 slot por círculo liberado DEPOIS dela, travado naquele círculo.
 * Não contam no limite de rituais conhecidos; o jogador escolhe cada um na etapa Rituais.
 */
export function getBonusRitualSlots(draft: OrdemCharacterDraft): BonusRitualSlot[] {
  const slots: BonusRitualSlot[] = []
  const held = getRitualHoldersBeforeBonus(draft)
  // Cada ritual se conhece uma vez, e o de mais de um elemento uma vez por elemento (F32, M16): o
  // espaço bônus que repete quem veio antes fica guardado, sem ensinar o ritual de novo. Conta o
  // ritual marcado, mesmo fora dos círculos do espaço, como a etapa mostra.
  const push = (slot: BonusRitualSlot) => {
    const chosen = draft.bonusRitualChoices[slot.key]
    const ritual = chosen ? getRitualById(chosen) : undefined
    const element = ritual && ritual.elements.length > 1
      ? draft.ritualElementChoices[bonusRitualElementKey(slot.key)]
      : ritual?.elements[0]
    const instance = ritual ? ritualInstanceOf(ritual, element) : null
    const repeatedBy = instance ? held.get(instance) ?? null : null
    if (instance && !repeatedBy) held.set(instance, slot.sourceLabel)
    slots.push(repeatedBy ? { ...slot, repeatedBy, complete: false } : slot)
  }
  for (const { feature, source, trilhaId, acquisitionNex } of getReachedTrilhaFeaturesWithSource(draft)) {
    const spec = feature.effects?.grantsRitualSlots
    if (!spec) continue
    const sourceLabel = `${feature.name} (${source})`
    const baseCount = spec.baseCount === 'intellect'
      ? getEffectiveAttributesAtNex(draft, acquisitionNex).intellect
      : spec.baseCount
    const prefix = `${trilhaId}-${feature.nex}`
    for (let i = 0; i < baseCount; i++) {
      push(makeBonusSlot(draft, `${prefix}-base-${i}`, sourceLabel, feature.name, spec.baseCircles))
    }
    if (spec.perNewCircle) {
      // "Toda vez que ganha acesso a um novo círculo": só os círculos liberados APÓS a feature.
      for (const circle of RITUAL_CIRCLES) {
        const circleNex = RITUAL_CIRCLE_NEX[circle]
        if (circleNex <= acquisitionNex || circleNex > draft.nex) continue
        push(makeBonusSlot(draft, `${prefix}-circle-${circle}`, sourceLabel, feature.name, [circle]))
      }
    }
  }
  return slots
}

const RITUAL_CIRCLES: OrdemRitualCircle[] = [1, 2, 3, 4]

function makeBonusSlot(
  draft: OrdemCharacterDraft,
  key: string,
  sourceLabel: string,
  featureName: string,
  circles: OrdemRitualCircle[],
): BonusRitualSlot {
  const chosenId = draft.bonusRitualChoices[key]
  const ritual = chosenId ? getRitualById(chosenId) ?? null : null
  // Um ritual fora dos círculos do slot (NEX baixou, trilha trocada) não vale a escolha.
  const valid = ritual && circles.includes(ritual.circle) ? ritual : null
  const element = !valid
    ? null
    : valid.elements.length > 1
      ? draft.ritualElementChoices[bonusRitualElementKey(key)] ?? null
      : valid.elements[0]
  // O elemento sai da lista do ritual (Amaldiçoar Arma, p. 124; M18).
  const complete = Boolean(valid && element && valid.elements.includes(element))
  return { key, sourceLabel, featureName, circles, ritual: valid, element, repeatedBy: null, complete }
}

/** Todos os slots de ritual bônus abertos estão preenchidos (com elemento, quando exigido)? */
export function areBonusRitualSlotsComplete(draft: OrdemCharacterDraft): boolean {
  return getBonusRitualSlots(draft).every(slot => slot.complete)
}

/**
 * PV extra concedido por features de trilha alcançadas (ex.: Casca Grossa +1 por degrau de NEX).
 * Retroativo em todos os degraus alcançados, como `getOriginHpBonus` e o Sangue de Ferro.
 */
export function getTrilhaHpBonus(draft: OrdemCharacterDraft): number {
  const perStep = getReachedTrilhaFeaturesWithSource(draft)
    .reduce((s, { feature }) => s + (feature.effects?.hpPerNexStep ?? 0), 0)
  return perStep * getNexStepsReached(draft.nex)
}

/** Soma dos bônus de DT de rituais concedidos por trilha (ex.: Rituais Eficientes +5). */
export function getRitualDtBonusFromTrilha(draft: OrdemCharacterDraft): number {
  return getReachedTrilhaFeaturesWithSource(draft)
    .reduce((s, { feature }) => s + (feature.effects?.allRitualDtBonus ?? 0), 0)
}

/** Tem Presença Poderosa (Intuitivo NEX 40%): soma Presença ao limite de PE, só para rituais? */
export function hasRitualPeLimitBonusFromPresence(draft: OrdemCharacterDraft): boolean {
  return getReachedTrilhaFeaturesWithSource(draft).some(({ feature }) => feature.effects?.ritualPeLimitBonusFromPresence)
}

/** Bônus em testes de resistência contra efeitos paranormais, de features de trilha (ex.: Mente Sã +5). */
export function getParanormalResistanceBonus(draft: OrdemCharacterDraft): number {
  return getReachedTrilhaFeaturesWithSource(draft)
    .reduce((s, { feature }) => s + (feature.effects?.paranormalResistanceBonus ?? 0), 0)
}

/** Resistência a dano mental E paranormal, de features de trilha (ex.: Inabalável 10). */
export function getMentalParanormalDamageResistance(draft: OrdemCharacterDraft): number {
  return getReachedTrilhaFeaturesWithSource(draft)
    .reduce((s, { feature }) => s + (feature.effects?.mentalAndParanormalDamageResistance ?? 0), 0)
}

export type ConditionalDamageResistance = { name: string; value: number | 'vigor'; condition: string }

/**
 * Resistências a dano condicionais de features de trilha (ex.: Casca Grossa "ao bloquear",
 * Inquebrável "enquanto machucado") — nunca somadas num total, cada uma é listada com sua
 * própria condição na seção Resistências.
 */
export function getConditionalDamageResistances(draft: OrdemCharacterDraft): ConditionalDamageResistance[] {
  const result: ConditionalDamageResistance[] = []
  for (const { feature } of getReachedTrilhaFeaturesWithSource(draft)) {
    const cdr = feature.effects?.conditionalDamageResistance
    if (cdr) result.push({ name: feature.name, ...cdr })
  }
  return result
}

/** Tem Inventário Otimizado (Técnico NEX 10%): soma Intelecto à Força pro cálculo de carga? */
export function hasCarryCapacityIntellectBonus(draft: OrdemCharacterDraft): boolean {
  return getReachedTrilhaFeaturesWithSource(draft).some(({ feature }) => feature.effects?.carryCapacityAddsIntellect)
}

// ── Efeitos do poder de origem (aplicados na ficha) ─────────────────────────────

/** Efeitos mecânicos estruturados do poder da origem escolhida (objeto vazio se não houver). */
export function getOriginEffects(draft: OrdemCharacterDraft): OriginPowerEffects {
  const origin = draft.origin ? getOrigin(draft.origin) : undefined
  return origin?.power.effects ?? {}
}

/** Quantos degraus ímpares de NEX {15,25,...,95} já foram alcançados (para Dedicação). */
function oddNexStepsReached(nex: number): number {
  return NEX_STEPS.filter(step => step >= 15 && step <= nex && (step / 5) % 2 === 1).length
}

/** PV extra da origem (ex.: Calejado: +1 por degrau de NEX alcançado). */
export function getOriginHpBonus(draft: OrdemCharacterDraft): number {
  return (getOriginEffects(draft).hpPerNexStep ?? 0) * getNexStepsReached(draft.nex)
}

/** Sanidade extra da origem (ex.: Cicatrizes Psicológicas: +1 por degrau de NEX). */
export function getOriginSanityBonus(draft: OrdemCharacterDraft): number {
  return (getOriginEffects(draft).sanityPerNexStep ?? 0) * getNexStepsReached(draft.nex)
}

/** PE extra da origem (ex.: Dedicação: +1 fixo e +1 por degrau ímpar de NEX). */
export function getOriginPeBonus(draft: OrdemCharacterDraft): number {
  const e = getOriginEffects(draft)
  return (e.peFlat ?? 0) + (e.pePerOddNexStep ?? 0) * oddNexStepsReached(draft.nex)
}

/** Defesa extra da origem (ex.: Patrulha +2). */
export function getOriginDefenseBonus(draft: OrdemCharacterDraft): number {
  return getOriginEffects(draft).defenseBonus ?? 0
}

/**
 * Resistência a dano mental do poder de origem (ex.: Eu Já Sabia = Intelecto). Recebe o Intelecto
 * já pronto (em vez de calcular internamente) para o chamador poder passar o valor com maldições,
 * como o resto da ficha faz — mesmo padrão de `deriveStats` recebendo atributos por parâmetro.
 * É uma fonte SEPARADA de "resistência a dano mental" da de Inabalável (trilha). Conforme a
 * regra do capítulo de Combate ("Cura Acelerada, Pontos Temporários e Resistência a Dano acumulam,
 * exceto quando suas fontes não o fazem"), as duas fontes se acumulam na UI (Revisão e PDF)
 * sem emitir aviso de sobreposição, totalizando a resistência a dano mental do personagem.
 */
export function getOriginMentalDamageResistance(draft: OrdemCharacterDraft, intellect: number): number {
  return getOriginEffects(draft).mentalDamageResistanceEqualsIntellect ? intellect : 0
}

/**
 * Limite de PE por turno já com os bônus de origem (ex.: Dedicação +1) e de poderes paranormais
 * (Encarar a Morte +1/+3 — o aumento vale "em cenas de ação", exatamente quando o limite de PE
 * por turno importa, então somar direto é seguro; `getRitualDt` segue usando o limite base).
 */
export function getEffectivePeLimit(draft: OrdemCharacterDraft): number {
  return getPeLimit(draft.nex) + (getOriginEffects(draft).peLimitBonus ?? 0) + getParanormalEffects(draft).peLimitBonus
}

/** Bônus de Ferramenta de Trabalho (origem Operário): +1 em ataque/dano/margem de ameaça — só com a arma escolhida em `draft.workToolWeapon`. */
export function getWorkToolBonus(draft: OrdemCharacterDraft): number {
  return getOriginEffects(draft).workToolBonus ?? 0
}
