import { EMPTY_DRAFT, type OrdemAttributes, type OrdemCharacterDraft, type ParanormalPowerChoice, type ParanormalSourceKey, type VersatilityChoice } from '../systems/ordem/types/character'
import { getOrdemClass } from '../systems/ordem/utils/classUtils'
import { getOrigin } from '../systems/ordem/utils/originUtils'
import { SKILLS } from '../systems/ordem/utils/skillUtils'
import {
  POWER_PARAM_SPECS, getAvailableChoiceGroupOptions, getAvailableFreeSkillOptions, getAvailablePowerOptions, getAvailableTrilhaOptions,
  getBonusRitualSlots, getEligibleSkillGradeOptions, getExpertSkillOptions, getPowerParamSlots, getRequiredAttributeIncreaseSlots,
  getRequiredFreeSkillCount, getRequiredPowerSlots, getRequiredSkillGradeSlots, getSkillGradeCount, getTrainedSkills, getTrilhaGrantedRituals,
  hasExpertAbility,
} from '../systems/ordem/utils/characterUtils'
import { getActiveParanormalSources, getAvailableExpansionPowers, getAvailableParanormalPowers, getLearnRitualSlots } from '../systems/ordem/utils/paranormalPowerUtils'
import { RITUALS, getMaxRitualCircle, getRitualSlotNex, getRitualSlotsCount, grantedRitualElementKey } from '../systems/ordem/utils/ritualUtils'
import { hasTrilha, hasVersatility } from '../systems/ordem/utils/progressionUtils'

/**
 * O leque de fichas do Ordem para os testes (o das pendências, `creatorSteps.test.ts`, e os do
 * site): fichas completas de cada classe em vários NEX, montadas pelas próprias funções de opção do
 * motor, e cada uma das formas de ficar incompleta que o validador conhece.
 */

/** Uma ficha a partir da vazia, com os campos dados. */
export function ordemDraft(overrides: Partial<OrdemCharacterDraft> = {}): OrdemCharacterDraft {
  return { ...structuredClone(EMPTY_DRAFT), ...structuredClone(overrides) }
}

const ALL_SKILLS = SKILLS.map(s => s.id)
const BALANCED: OrdemAttributes = { agility: 2, strength: 1, intellect: 2, presence: 2, vigor: 2 }

/** Os poderes que o preenchimento não escolhe sozinho: os que abrem outra escolha. */
const NOT_BY_DEFAULT = ['transcend', 'skill-training', 'element-specialist', 'element-master']

/** Rituais de um elemento só, para o preenchimento não precisar escolher elemento. */
const SINGLE_RITUALS = RITUALS.filter(r => r.elements.length === 1)

export type Fill = {
  /** O poder de cada espaço de poder de classe, na ordem; o que faltar o preenchimento escolhe. */
  powers?: (string | undefined)[]
  versatility?: VersatilityChoice
  /** O poder paranormal de cada fonte; o que faltar o preenchimento escolhe. */
  paranormal?: Partial<Record<ParanormalSourceKey, ParanormalPowerChoice>>
}

/**
 * Completa a ficha na ordem do criador, com as opções que o motor oferece em cada escolha. O teste
 * confere que o resultado passa em todas as áreas de `isStepComplete`: assim o leque nunca testa
 * uma ficha "completa" que o validador recusaria.
 */
export function completeDraft(overrides: Partial<OrdemCharacterDraft>, fill: Fill = {}): OrdemCharacterDraft {
  const d = ordemDraft({ name: 'Agente', attributes: { ...BALANCED }, origin: 'academic', class: 'combatant', ...overrides })

  // Os aumentos de atributo vêm com os atributos, antes das perícias: o do Intelecto dá perícia (p. 15).
  const increases = getRequiredAttributeIncreaseSlots(d.nex)
  const order: (keyof OrdemAttributes)[] = ['strength', 'agility', 'intellect', 'vigor']
  for (let i = d.attributeIncreaseChoices.length; i < increases; i++) d.attributeIncreaseChoices[i] = order[i % order.length]

  const origin = getOrigin(d.origin!)!
  if (origin.skillProficiencies.length === 0 && d.originGmSkillChoices.length === 0) d.originGmSkillChoices = ['stealth', 'perception']

  const cls = getOrdemClass(d.class!)!
  if (d.classChoiceGroupPicks.length === 0) {
    d.classChoiceGroupPicks = cls.skills.choiceGroups.map((group, i) => getAvailableChoiceGroupOptions(d, cls, i)[0] ?? group.from[0])
  }
  if (d.classFreeSkillChoices.length === 0) {
    d.classFreeSkillChoices = getAvailableFreeSkillOptions(d, cls, ALL_SKILLS).slice(0, getRequiredFreeSkillCount(d, cls))
  }
  if (hasTrilha(d.nex) && !d.trilha) d.trilha = getAvailableTrilhaOptions(d, cls)[0].id

  // Os poderes de classe, espaço a espaço: a disponibilidade de um depende dos anteriores.
  for (let i = 0; i < getRequiredPowerSlots(d.nex); i++) {
    if (d.powerChoices[i]) continue
    d.powerChoices[i] = fill.powers?.[i] ?? getAvailablePowerOptions(d, cls, i).find(p => !NOT_BY_DEFAULT.includes(p.id))!.id
  }
  if (hasVersatility(d.nex) && !d.versatilityChoice) {
    d.versatilityChoice = fill.versatility
      ?? { kind: 'power', powerId: getAvailablePowerOptions(d, cls).find(p => !NOT_BY_DEFAULT.includes(p.id))!.id }
  }
  fillPowerParams(d)

  // O Perito escolhe entre as treinadas, que os parâmetros do Treinamento em Perícia acabaram de mudar.
  if (hasExpertAbility(d) && d.expertSkillChoices.length === 0) d.expertSkillChoices = getExpertSkillOptions(d).slice(0, 2)

  const gradeCount = getSkillGradeCount(d, cls)
  for (let i = 0; i < getRequiredSkillGradeSlots(d.nex); i++) {
    if (Array.isArray(d.skillGradeChoices[i])) continue
    d.skillGradeChoices[i] = getEligibleSkillGradeOptions(d, i).slice(0, gradeCount)
  }

  if (d.nex >= 50 && !d.affinityElement) d.affinityElement = 'blood'
  for (const key of getActiveParanormalSources(d)) {
    if (d.paranormalPowerChoices[key]) continue
    d.paranormalPowerChoices[key] = fill.paranormal?.[key] ?? defaultParanormal(d, key)
  }

  fillRituals(d)
  return d
}

/** O parâmetro de cada poder que o pede: duas perícias ainda não treinadas, ou o elemento Sangue. */
function fillPowerParams(d: OrdemCharacterDraft): void {
  for (const { key, powerId } of getPowerParamSlots(d)) {
    if (d.powerParams[key]?.length) continue
    const spec = POWER_PARAM_SPECS[powerId]
    if (spec.kind === 'element') {
      d.powerParams[key] = ['blood']
      continue
    }
    const trained = getTrainedSkills(d)
    d.powerParams[key] = ALL_SKILLS.filter(id => !trained.includes(id)).slice(0, spec.count)
  }
}

/** Um poder paranormal sem escolha embutida que a fonte aceita. */
function defaultParanormal(d: OrdemCharacterDraft, key: ParanormalSourceKey): ParanormalPowerChoice {
  const option = getAvailableParanormalPowers(d, key).find(o => o.available && !o.power.choice)
  return { powerId: option!.power.id }
}

/**
 * Os rituais: os do Ocultista primeiro (o Aprender Ritual não pode repetir um deles), depois os
 * do Aprender Ritual e os dos espaços bônus da trilha, todos diferentes entre si.
 */
function fillRituals(d: OrdemCharacterDraft): void {
  const used = new Set<string>([
    ...d.ritualChoices.filter((id): id is string => Boolean(id)),
    ...getTrilhaGrantedRituals(d).map(g => g.ritual.id),
    ...Object.values(d.bonusRitualChoices),
    ...Object.values(d.paranormalPowerChoices).flatMap(c => (c?.ritualId ? [c.ritualId] : [])),
  ])
  const take = (maxCircle: number, circles?: number[]): string => {
    const ritual = SINGLE_RITUALS.find(r => !used.has(r.id) && r.circle <= maxCircle && (!circles || circles.includes(r.circle)))!
    used.add(ritual.id)
    return ritual.id
  }
  if (d.class === 'occultist') {
    const count = getRitualSlotsCount(d.nex)
    // Cada espaço até o círculo do NEX em que veio: os três iniciais são de 1º círculo (p. 32).
    for (let i = 0; i < count; i++) {
      if (!d.ritualChoices[i]) d.ritualChoices[i] = take(i < 3 ? 1 : getMaxRitualCircle(getRitualSlotNex(i)))
    }
  }
  for (const slot of getLearnRitualSlots(d)) {
    const choice = d.paranormalPowerChoices[slot.key]!
    if (!choice.ritualId) choice.ritualId = take(slot.maxCircle)
  }
  for (const slot of getBonusRitualSlots(d)) {
    if (!d.bonusRitualChoices[slot.key]) d.bonusRitualChoices[slot.key] = take(4, slot.circles)
  }
  // O elemento do ritual de mais de um que a trilha ensina (o Amaldiçoar Arma da Lâmina Maldita, p. 124).
  for (const { ritual } of getTrilhaGrantedRituals(d)) {
    const key = grantedRitualElementKey(ritual.id)
    if (ritual.elements.length > 1 && !d.ritualElementChoices[key]) d.ritualElementChoices[key] = ritual.elements[0]
  }
}

/** Fichas completas de cada classe, origem e caminho de escolha que muda o que a ficha pede. */
export function completeDrafts(): OrdemCharacterDraft[] {
  const drafts: OrdemCharacterDraft[] = []
  for (const cls of ['combatant', 'specialist', 'occultist'] as const) {
    for (const nex of [5, 10, 15, 20, 35, 40, 50, 55, 70, 99]) drafts.push(completeDraft({ class: cls, nex }))
  }
  drafts.push(
    completeDraft({ origin: 'amnesiac', class: 'specialist', nex: 35 }),
    completeDraft({ origin: 'repentant-cultist', class: 'occultist', nex: 5 }),
    completeDraft({ origin: 'repentant-cultist', class: 'combatant', nex: 50 }),
    completeDraft({ origin: 'brawler', class: 'combatant', nex: 15 }),
    // O Amnésico com Luta e Pontaria: o grupo "Luta ou Pontaria" vira escolha livre (p. 22, M36).
    completeDraft({ origin: 'amnesiac', originGmSkillChoices: ['fighting', 'aim'], class: 'combatant', nex: 5 }),
    // Os poderes com escolha: o Treinamento em Perícia, o Especialista em Elemento e o Transcender.
    completeDraft({ class: 'specialist', nex: 30 }, { powers: ['skill-training', 'skill-training'] }),
    completeDraft({ class: 'occultist', nex: 45 }, { powers: ['element-specialist'] }),
    // O Mestre em Elemento no elemento do Especialista (p. 34).
    completeDraft({ class: 'occultist', nex: 45 }, { powers: ['element-specialist', undefined, 'element-master'] }),
    completeDraft({ class: 'combatant', nex: 15 }, { powers: ['transcend'], paranormal: { 'slot-0': { powerId: 'learn-ritual' } } }),
    completeDraft({ class: 'combatant', nex: 15 }, { powers: ['transcend'], paranormal: { 'slot-0': { powerId: 'resist-element', element: 'death' } } }),
    expansionDraft(),
    completeDraft({ class: 'occultist', nex: 60 }, { versatility: { kind: 'power', powerId: 'transcend' } }),
    completeDraft({ class: 'specialist', nex: 50 }, { versatility: { kind: 'trilha', trilhaId: 'negotiator' } }),
    completeDraft({ class: 'specialist', nex: 50, origin: 'healthcare-worker', trilha: 'field-medic' }),
    // O Graduado: o Saber Ampliado no NEX 10% e o Grimório Ritualístico no 40%, com um espaço por círculo novo.
    completeDraft({ class: 'occultist', nex: 10, trilha: 'scholar' }),
    completeDraft({ class: 'occultist', nex: 55, trilha: 'scholar' }),
    // A Lâmina Paranormal ganha o Amaldiçoar Arma no NEX 10%: o elemento dele é opcional.
    completeDraft({ class: 'occultist', nex: 10, trilha: 'paranormal-blade' }),
    ...loadouts(),
  )
  return drafts
}

/** Dois Transcender: um poder de Conhecimento, e a Expansão de Conhecimento que ele libera. */
export function expansionDraft(target?: { classPowerId: string; classPowerParams?: string[] }): OrdemCharacterDraft {
  const base = completeDraft(
    { class: 'combatant', nex: 30 },
    { powers: ['transcend', 'transcend'], paranormal: { 'slot-0': { powerId: 'paranormal-perception' } } },
  )
  const pick = target ?? (() => {
    const option = getAvailableExpansionPowers(base, 'slot-1').find(o => o.available && !POWER_PARAM_SPECS[o.power.id])!
    return { classPowerId: option.power.id }
  })()
  base.paranormalPowerChoices['slot-1'] = { powerId: 'knowledge-expansion', ...pick }
  return base
}

/** Equipamentos que passam: com maldição, modificação, acessório, kit e item de elemento. */
function loadouts(): OrdemCharacterDraft[] {
  return [
    completeDraft({ class: 'combatant', nex: 5, equipmentChoices: ['faca', 'revolver'] }),
    // Cinco unidades de categoria II (a maldição sobe duas, a modificação uma): o Oficial de Operações tem vaga.
    completeDraft({
      class: 'combatant', nex: 35, patente: 'oficial-operacoes', attributes: { agility: 2, strength: 3, intellect: 1, presence: 1, vigor: 2 },
      equipmentChoices: ['faca', 'faca#2', 'utensilio', 'vestimenta', 'kit-pericia', 'amarras-elemento'],
      equipmentCurses: { faca: ['lancinante'], 'faca#2': ['antielemento'] },
      equipmentCurseChoices: { 'faca#2:antielemento': 'blood' },
      equipmentModifications: { vestimenta: ['funcao-adicional'], utensilio: ['instrumental'] },
      accessorySkillChoices: { utensilio: ['stealth'], vestimenta: ['diplomacy', 'intimidation'] },
      kitSkillChoices: { 'kit-pericia': 'medicine', utensilio: 'crime' },
      equipmentElementChoices: { 'amarras-elemento': 'energy' },
    }),
    // Acima de IV com redução (p. 53): II do item e III de modificações, menos I da Mochila de Utilidades.
    completeDraft({
      class: 'specialist', nex: 15, patente: 'agente-elite', attributes: { agility: 2, strength: 2, intellect: 2, presence: 1, vigor: 2 },
      equipmentChoices: ['protecao-pesada'],
      equipmentModifications: { 'protecao-pesada': ['antibombas', 'blindada', 'reforcada'] },
      utilityBackpackItem: 'protecao-pesada',
    }, { powers: ['utility-backpack'] }),
  ]
}

/** Uma mudança numa ficha completa, com o nome do caso para a mensagem do teste. */
type Mutation = [label: string, draft: OrdemCharacterDraft]

function mutate(base: OrdemCharacterDraft, change: (d: OrdemCharacterDraft) => void): OrdemCharacterDraft {
  const d = structuredClone(base)
  change(d)
  return d
}

/** Cada forma de ficar incompleta que o validador conhece, uma por ficha. */
export function incompleteDrafts(): Mutation[] {
  const combatant5 = completeDraft({ class: 'combatant', nex: 5 })
  const combatant35 = completeDraft({ class: 'combatant', nex: 35 })
  const specialist5 = completeDraft({ class: 'specialist', nex: 5 })
  const specialist50 = completeDraft({ class: 'specialist', nex: 50 })
  const occultist55 = completeDraft({ class: 'occultist', nex: 55 })
  const amnesiac = completeDraft({ origin: 'amnesiac', class: 'combatant', nex: 5 })
  const openGroup = completeDraft({ origin: 'amnesiac', originGmSkillChoices: ['fighting', 'aim'], class: 'combatant', nex: 5 })
  const training = completeDraft({ class: 'specialist', nex: 30 }, { powers: ['skill-training'] })
  const trainingAt45 = completeDraft({ class: 'specialist', nex: 45 }, { powers: [undefined, undefined, 'skill-training'] })
  const trainingAt75 = completeDraft({ class: 'specialist', nex: 75 }, { powers: [undefined, undefined, undefined, undefined, 'skill-training'] })
  const elementSpec = completeDraft({ class: 'occultist', nex: 15 }, { powers: ['element-specialist'] })
  const elementMaster = completeDraft({ class: 'occultist', nex: 45 }, { powers: ['element-specialist', undefined, 'element-master'] })
  const learn = completeDraft({ class: 'combatant', nex: 15 }, { powers: ['transcend'], paranormal: { 'slot-0': { powerId: 'learn-ritual' } } })
  const resist = completeDraft({ class: 'combatant', nex: 15 }, { powers: ['transcend'], paranormal: { 'slot-0': { powerId: 'resist-element', element: 'death' } } })
  const scholar = completeDraft({ class: 'occultist', nex: 55, trilha: 'scholar' })
  const blade = completeDraft({ class: 'occultist', nex: 10, trilha: 'paranormal-blade' })
  const favored = completeDraft({ class: 'occultist', nex: 15 }, { powers: ['favored-ritual'] })
  const twoLearn = completeDraft({ class: 'combatant', nex: 45 }, {
    powers: ['transcend', undefined, 'transcend'],
    paranormal: { 'slot-0': { powerId: 'learn-ritual' }, 'slot-2': { powerId: 'learn-ritual' } },
  })
  // Agilidade 3 + dois aumentos chega a 5; o Intelecto sobe no NEX 80%, como no preenchimento.
  const capped95 = completeDraft({
    class: 'combatant', nex: 95,
    attributes: { agility: 3, strength: 1, intellect: 2, presence: 1, vigor: 2 },
    attributeIncreaseChoices: ['agility', 'agility', 'intellect', 'vigor'],
  })
  const geared = loadouts()[1]

  const cases: Mutation[] = [
    ['ficha em branco', ordemDraft()],
    ['ficha em branco no NEX 50%', ordemDraft({ nex: 50 })],
    ['só nome e atributos', ordemDraft({ name: 'X', attributes: { ...BALANCED } })],
    ['sem nome', mutate(combatant35, d => { d.name = '  ' })],
    // Atributos
    ['atributos sem distribuir', mutate(combatant35, d => { d.attributes = { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 1 } })],
    ['um ponto sobrando', mutate(combatant35, d => { d.attributes.vigor = 1 })],
    ['pontos demais', mutate(combatant35, d => { d.attributes.vigor = 3 })],
    ['dois atributos em 0', mutate(combatant35, d => { d.attributes = { agility: 0, strength: 0, intellect: 3, presence: 3, vigor: 3 } })],
    ['atributo acima de 3', mutate(combatant35, d => { d.attributes = { agility: 4, strength: 0, intellect: 2, presence: 2, vigor: 1 } })],
    // Origem
    ['sem origem', mutate(combatant35, d => { d.origin = null })],
    ['origem desconhecida', mutate(combatant35, d => { d.origin = 'pirata' })],
    ['Amnésico sem as perícias', mutate(amnesiac, d => { d.originGmSkillChoices = [] })],
    ['Amnésico com uma perícia', mutate(amnesiac, d => { d.originGmSkillChoices = ['stealth'] })],
    ['Amnésico com três perícias', mutate(amnesiac, d => { d.originGmSkillChoices = ['stealth', 'perception', 'crime'] })],
    // A escolha gravada que não vale, com a conta certa (M8 da sexta auditoria).
    ['Amnésico com a mesma perícia duas vezes', mutate(amnesiac, d => { d.originGmSkillChoices = ['stealth', 'stealth'] })],
    ['Amnésico com perícia desconhecida', mutate(amnesiac, d => { d.originGmSkillChoices = ['stealth', 'alquimia'] })],
    // Classe
    ['sem classe', mutate(combatant35, d => { d.class = null })],
    ['classe desconhecida', mutate(combatant35, d => { (d as { class: string }).class = 'mago' })],
    // Perícias
    ['grupo de perícia vazio', mutate(combatant35, d => { d.classChoiceGroupPicks = ['fighting', null] })],
    ['grupos sem escolha', mutate(combatant35, d => { d.classChoiceGroupPicks = [] })],
    ['escolha a mais nos grupos', mutate(combatant35, d => { d.classChoiceGroupPicks = ['fighting', 'fortitude', 'stealth'] })],
    ['grupo numa classe sem grupos', mutate(specialist5, d => { d.classChoiceGroupPicks = ['fighting'] })],
    ['sem perícias livres', mutate(combatant35, d => { d.classFreeSkillChoices = [] })],
    ['perícias livres pela metade', mutate(specialist5, d => { d.classFreeSkillChoices = d.classFreeSkillChoices.slice(0, 4) })],
    ['perícias livres demais', mutate(combatant35, d => { d.classFreeSkillChoices = [...d.classFreeSkillChoices, 'piloting'] })],
    // A escolha gravada que repete outra fonte ou não vale, com a conta certa (p. 22, M8 da sexta auditoria).
    ['grupo com a perícia que a origem passou a dar', mutate(combatant5, d => { d.origin = 'brawler' })],
    ['grupo com perícia de fora dele', mutate(combatant5, d => { d.classChoiceGroupPicks = ['crime', 'fortitude'] })],
    ['perícia livre que a origem já dá', mutate(combatant5, d => { d.classFreeSkillChoices[0] = 'science' })],
    ['perícia livre que a classe já dá', mutate(completeDraft({ class: 'occultist', nex: 5 }), d => { d.classFreeSkillChoices[0] = 'occultism' })],
    ['perícia livre marcada duas vezes', mutate(combatant5, d => { d.classFreeSkillChoices[1] = d.classFreeSkillChoices[0] })],
    ['perícia livre desconhecida', mutate(combatant5, d => { d.classFreeSkillChoices[0] = 'alquimia' })],
    // O Amnésico com Luta e Pontaria: o grupo vira escolha livre (p. 22, M36 da sexta auditoria).
    ['grupo aberto sem escolha', mutate(openGroup, d => { d.classChoiceGroupPicks[0] = null })],
    ['grupo aberto com a perícia da origem', mutate(openGroup, d => { d.classChoiceGroupPicks[0] = 'fighting' })],
    ['Perito vazio', mutate(specialist5, d => { d.expertSkillChoices = [] })],
    ['Perito com uma', mutate(specialist5, d => { d.expertSkillChoices = d.expertSkillChoices.slice(0, 1) })],
    ['Perito com Luta', mutate(specialist5, d => { d.expertSkillChoices = [d.expertSkillChoices[0], 'fighting'] })],
    ['Perito com perícia não treinada', mutate(specialist5, d => { d.expertSkillChoices = [d.expertSkillChoices[0], 'piloting'] })],
    ['Perito com três', mutate(specialist5, d => { d.expertSkillChoices = getExpertSkillOptions(d).slice(0, 3) })],
    // A inválida a mais, com as duas válidas marcadas (p. 28, M11 da sexta auditoria).
    ['Perito com as duas e Luta', mutate(specialist5, d => { d.expertSkillChoices = [...d.expertSkillChoices, 'fighting'] })],
    ['Perito com as duas e uma não treinada', mutate(specialist5, d => { d.expertSkillChoices = [...d.expertSkillChoices, 'piloting'] })],
    ['Perito com a mesma duas vezes', mutate(specialist5, d => { d.expertSkillChoices = [d.expertSkillChoices[0], d.expertSkillChoices[0]] })],
    ['Perito com perícia desconhecida', mutate(specialist5, d => { d.expertSkillChoices = [d.expertSkillChoices[0], 'alquimia'] })],
    // Trilha e poderes
    ['sem trilha', mutate(combatant35, d => { d.trilha = null })],
    ['trilha de outra classe', mutate(combatant35, d => { d.trilha = 'infiltrator' })],
    ['trilha desconhecida', mutate(combatant35, d => { d.trilha = 'samurai' })],
    ['Médico de Campo sem Medicina', mutate(specialist50, d => { d.trilha = 'field-medic' })],
    ['sem os poderes', mutate(combatant35, d => { d.powerChoices = [] })],
    ['um poder vazio', mutate(combatant35, d => { d.powerChoices = [d.powerChoices[0], null] })],
    ['poder sem o pré-requisito', mutate(combatant35, d => { d.powerChoices[0] = 'two-weapon-fighting' })],
    ['poder de outra classe', mutate(combatant35, d => { d.powerChoices[0] = 'hacker' })],
    ['poder repetido', mutate(combatant35, d => { d.powerChoices = ['tireless', 'tireless'] })],
    ['sem o aumento de atributo', mutate(combatant35, d => { d.attributeIncreaseChoices = [] })],
    // O +1 que passaria de 5 e o que não é atributo (p. 26, M12 da sexta auditoria).
    ['aumento além de 5', mutate(capped95, d => { d.attributeIncreaseChoices[3] = 'agility' })],
    ['aumento com atributo desconhecido', mutate(combatant35, d => { d.attributeIncreaseChoices = ['sorte' as never] })],
    ['sem a Versatilidade', mutate(specialist50, d => { d.versatilityChoice = null })],
    ['Versatilidade com poder já escolhido', mutate(specialist50, d => { d.versatilityChoice = { kind: 'power', powerId: d.powerChoices[0]! } })],
    ['Versatilidade com trilha de outra classe', mutate(specialist50, d => { d.versatilityChoice = { kind: 'trilha', trilhaId: 'warrior' } })],
    // "O primeiro poder de uma trilha [...] que não a sua" (p. 26, M13 da sexta auditoria).
    ['Versatilidade com a própria trilha', mutate(specialist50, d => { d.versatilityChoice = { kind: 'trilha', trilhaId: d.trilha! } })],
    ['grau sem escolha', mutate(combatant35, d => { d.skillGradeChoices = [] })],
    ['grau pela metade', mutate(specialist50, d => { d.skillGradeChoices = [d.skillGradeChoices[0].slice(0, 2)] })],
    ['grau a mais', mutate(combatant35, d => { d.skillGradeChoices = [[...d.skillGradeChoices[0], 'piloting']] })],
    ['Treinamento sem perícias', mutate(training, d => { d.powerParams['slot-0'] = [] })],
    ['Treinamento com uma perícia', mutate(training, d => { d.powerParams['slot-0'] = d.powerParams['slot-0'].slice(0, 1) })],
    ['Treinamento com três perícias', mutate(training, d => { d.powerParams['slot-0'] = [...d.powerParams['slot-0'], 'piloting'] })],
    // A perícia que a escolha de grau não sobe (p. 26; M9, M10 e M34 da sexta auditoria).
    ['grau com perícia destreinada', mutate(combatant35, d => { d.skillGradeChoices[0][2] = 'piloting' })],
    ['grau com perícia repetida', mutate(combatant35, d => { d.skillGradeChoices[0][2] = d.skillGradeChoices[0][0] })],
    ['Treinamento do NEX 15% com perícia já treinada', mutate(training, d => { d.powerParams['slot-0'][1] = 'science' })],
    ['Treinamento do NEX 45% com perícia já veterana', mutate(trainingAt45, d => { d.powerParams['slot-2'][1] = 'science' })],
    ['Treinamento do NEX 75% com perícia já expert', mutate(trainingAt75, d => { d.powerParams['slot-4'][1] = 'science' })],
    ['Especialista em Elemento sem elemento', mutate(elementSpec, d => { d.powerParams['slot-0'] = [] })],
    // "Especialista em Elemento no elemento escolhido" (p. 34): o Mestre num elemento que o Especialista não tem.
    ['Mestre em Elemento com outro elemento', mutate(elementMaster, d => { d.powerParams['slot-2'] = ['death'] })],
    ['Versatilidade com Treinamento sem perícias', mutate(specialist50, d => { d.versatilityChoice = { kind: 'power', powerId: 'skill-training' } })],
    // Poderes paranormais
    ['sem elemento de afinidade', mutate(specialist50, d => { d.affinityElement = null })],
    ['Transcender sem poder', mutate(resist, d => { d.paranormalPowerChoices = {} })],
    ['poder paranormal desconhecido', mutate(resist, d => { d.paranormalPowerChoices['slot-0'] = { powerId: 'telecinese' } })],
    ['Resistir a Elemento sem elemento', mutate(resist, d => { d.paranormalPowerChoices['slot-0'] = { powerId: 'resist-element' } })],
    ['poder paranormal sem o pré-requisito', mutate(resist, d => { d.paranormalPowerChoices['slot-0'] = { powerId: 'precognition' } })],
    ['Expansão sem poder de classe', expansionDraftWith(undefined)],
    ['Expansão com poder de classe desconhecido', expansionDraftWith({ classPowerId: 'voar' })],
    ['Expansão com poder da própria classe', expansionDraftWith({ classPowerId: 'tireless' })],
    ['Expansão com poder sem o pré-requisito', expansionDraftWith({ classPowerId: 'quick-hands' })],
    ['Expansão com Especialista em Elemento sem elemento', expansionDraftWith({ classPowerId: 'element-specialist' })],
    ['Expansão com Especialista em Elemento e dois elementos', expansionDraftWith({ classPowerId: 'element-specialist', classPowerParams: ['blood', 'death'] })],
    ['Expansão sem um poder de Conhecimento antes', mutate(expansionDraft(), d => { d.paranormalPowerChoices['slot-0'] = { powerId: 'fortunate' } })],
    ['poder repetido sem afinidade', mutate(completeDraft({ class: 'combatant', nex: 30 }, { powers: ['transcend', 'transcend'] }), d => {
      d.paranormalPowerChoices['slot-1'] = { ...d.paranormalPowerChoices['slot-0']! }
    })],
    ['Aprender Ritual com ritual de círculo alto', mutate(learn, d => { d.paranormalPowerChoices['slot-0']!.ritualId = ritualOfCircle(2) })],
    ['Aprender Ritual com ritual desconhecido', mutate(learn, d => { d.paranormalPowerChoices['slot-0']!.ritualId = 'invocar-dragao' })],
    ['Aprender Ritual além do Intelecto', mutate(learn, d => { d.attributes = { agility: 3, strength: 3, intellect: 0, presence: 2, vigor: 1 } })],
    ['Aprender Ritual com ritual já conhecido', mutate(occultistLearn(), d => {
      d.paranormalPowerChoices['slot-0']!.ritualId = d.ritualChoices[0]!
    })],
    // Rituais
    ['Aprender Ritual sem ritual', mutate(learn, d => { delete d.paranormalPowerChoices['slot-0']!.ritualId })],
    ['Aprender Ritual multi-elemento sem elemento', mutate(learn, d => { d.paranormalPowerChoices['slot-0']!.ritualId = 'amaldicoar-arma' })],
    ['Aprender Ritual com elemento que o ritual não tem', mutate(learn, d => {
      d.paranormalPowerChoices['slot-0']!.ritualId = 'amaldicoar-arma'
      d.paranormalPowerChoices['slot-0']!.ritualElement = 'fear'
    })],
    ['espaço bônus vazio', mutate(scholar, d => { d.bonusRitualChoices = {} })],
    ['espaço bônus com ritual fora do círculo', mutate(scholar, d => { d.bonusRitualChoices['scholar-10-base-0'] = ritualOfCircle(3) })],
    ['espaço bônus multi-elemento sem elemento', mutate(scholar, d => { d.bonusRitualChoices['scholar-10-base-0'] = 'amaldicoar-arma' })],
    // O ritual que o livro não tem e o repetido, na ordem da etapa (M15 e M16 da sexta auditoria).
    ['espaço bônus com ritual desconhecido', mutate(scholar, d => { d.bonusRitualChoices['scholar-10-base-0'] = 'alquimia' })],
    ['espaço bônus com ritual do Ocultista', mutate(scholar, d => { d.bonusRitualChoices['scholar-10-base-0'] = d.ritualChoices[0]! })],
    ['espaço bônus com ritual de outro espaço bônus', mutate(scholar, d => {
      d.bonusRitualChoices['scholar-40-base-0'] = d.bonusRitualChoices['scholar-10-base-0']
    })],
    // O elemento do ritual, da lista dele (Amaldiçoar Arma, p. 124; M18 da sexta auditoria).
    ['espaço bônus com elemento que o ritual não tem', mutate(scholar, d => {
      d.bonusRitualChoices['scholar-10-base-0'] = 'amaldicoar-arma'
      d.ritualElementChoices['bonus:scholar-10-base-0'] = 'fear'
    })],
    ['Ocultista com elemento que o ritual não tem', mutate(occultist55, d => {
      d.ritualChoices[0] = 'amaldicoar-arma'
      d.ritualElementChoices = { ...d.ritualElementChoices, 0: 'fear' }
    })],
    ['Lâmina Maldita sem o elemento do Amaldiçoar Arma', mutate(blade, d => { delete d.ritualElementChoices['granted:amaldicoar-arma'] })],
    ['Lâmina Maldita com elemento que o ritual não tem', mutate(blade, d => { d.ritualElementChoices['granted:amaldicoar-arma'] = 'fear' })],
    // "Escolha um ritual que você conhece" (Ritual Predileto, p. 34; M17 da sexta auditoria).
    ['Ritual Predileto que a ficha não conhece', mutate(favored, d => { d.favoriteRitual = ritualOfCircle(4) })],
    ['Ritual Predileto desconhecido', mutate(favored, d => { d.favoriteRitual = 'alquimia' })],
    ['segundo Aprender Ritual com o ritual do primeiro', mutate(twoLearn, d => {
      d.paranormalPowerChoices['slot-0']!.ritualId = ritualOfCircle(2)
      d.paranormalPowerChoices['slot-2']!.ritualId = ritualOfCircle(2)
    })],
    ['Ocultista sem rituais', mutate(occultist55, d => { d.ritualChoices = [] })],
    ['Ocultista com rituais pela metade', mutate(occultist55, d => { d.ritualChoices = d.ritualChoices.slice(0, 2) })],
    ['Ocultista com multi-elemento sem elemento', mutate(occultist55, d => { d.ritualChoices[0] = 'amaldicoar-arma' })],
    ['Ocultista com ritual repetido', mutate(occultist55, d => { d.ritualChoices[1] = d.ritualChoices[0] })],
    // O ritual acima do círculo do espaço e o que o livro não tem (p. 32, M14 e M15 da sexta auditoria).
    ['Ocultista com ritual inicial de 2º círculo', mutate(occultist55, d => { d.ritualChoices[0] = ritualOfCircle(2) })],
    ['Ocultista com ritual desconhecido', mutate(occultist55, d => { d.ritualChoices[0] = 'alquimia' })],
    ['Ocultista com multi-elemento repetido', mutate(occultist55, d => {
      d.ritualChoices[0] = 'amaldicoar-arma'
      d.ritualChoices[1] = 'amaldicoar-arma'
      d.ritualElementChoices = { 0: 'blood', 1: 'blood' }
    })],
    // Equipamento
    // Força 0 carrega 2 espaços, e o dobro é 4: a Proteção Leve (2) e três facas dão 5.
    ['carga acima do dobro', mutate(combatant5, d => {
      d.attributes = { agility: 3, strength: 0, intellect: 2, presence: 2, vigor: 2 }
      d.equipmentChoices = ['protecao-leve', 'faca', 'faca#2', 'faca#3']
    })],
    ['itens demais para a patente', mutate(combatant35, d => { d.equipmentChoices = ['revolver', 'pistola', 'protecao-leve'] })],
    ['item de categoria II na patente Recruta', mutate(combatant35, d => { d.equipmentChoices = ['fuzil-assalto'] })],
    ['item acima da categoria IV', mutate(loadouts()[2], d => { d.utilityBackpackItem = null })],
    ['maldição na patente Operador', mutate(geared, d => { d.patente = 'operador' })],
    ['maldição em item desconhecido', mutate(geared, d => {
      d.equipmentChoices.push('canhao')
      d.equipmentCurses.canhao = ['lancinante']
    })],
    ['maldição desconhecida', mutate(geared, d => { d.equipmentCurses.faca = ['praga'] })],
    ['maldição de proteção na arma', mutate(geared, d => { d.equipmentCurses.faca = ['regenerativa'] })],
    ['maldição repetida', mutate(geared, d => { d.equipmentCurses.faca = ['lancinante', 'lancinante'] })],
    ['maldições de elementos opostos', mutate(geared, d => { d.equipmentCurses.faca = ['lancinante', 'ritualistica'] })],
    ['maldição sem a escolha', mutate(geared, d => { d.equipmentCurseChoices = {} })],
    ['Conjuração sem o ritual', mutate(geared, d => { d.equipmentCurses.vestimenta = ['conjuracao'] })],
    // Modificações (p. 62; Tabelas 3.5, 3.7 e 3.9; M19 da sexta auditoria).
    ['modificação que não vale para o item', mutate(geared, d => { d.equipmentModifications.faca = ['mira-laser'] })],
    ['modificação desconhecida', mutate(geared, d => { d.equipmentModifications.faca = ['turbinada'] })],
    // O Kit de Perícia não dá bônus em perícia, e o Aprimorado não vale nele (p. 64; M22).
    ['Kit de Perícia com Aprimorado', mutate(geared, d => { d.equipmentModifications['kit-pericia'] = ['aprimorado'] })],
    ['modificações que não combinam', mutate(geared, d => {
      d.equipmentChoices.push('protecao-leve')
      d.equipmentModifications['protecao-leve'] = ['reforcada', 'discreta-protecao']
    })],
    ['acessório sem perícia', mutate(geared, d => { d.accessorySkillChoices.utensilio = [] })],
    // "Exceto Luta e Pontaria" (p. 63), o kit de uma perícia que o pede e o ritual da Ritualística (p. 145; M21).
    ['acessório com Luta', mutate(geared, d => { d.accessorySkillChoices.utensilio = ['fighting'] })],
    ['kit de perícia que não pede kit', mutate(geared, d => { d.kitSkillChoices['kit-pericia'] = 'fighting' })],
    ['arma Ritualística com ritual que a ficha não conhece', mutate(geared, d => {
      d.equipmentCurses.faca = ['ritualistica']
      d.equipmentCurseChoices['faca:ritualistica'] = ritualOfCircle(1)
    })],
    ['Função Adicional sem a segunda perícia', mutate(geared, d => { d.accessorySkillChoices.vestimenta = ['diplomacy'] })],
    ['kit sem perícia', mutate(geared, d => { delete d.kitSkillChoices['kit-pericia'] })],
    ['Instrumental sem o kit', mutate(geared, d => { delete d.kitSkillChoices.utensilio })],
    ['item de elemento sem elemento', mutate(geared, d => { d.equipmentElementChoices = {} })],
  ]
  return cases
}

/** A Expansão de Conhecimento com um poder de classe dado (ou nenhum). */
function expansionDraftWith(target: { classPowerId: string; classPowerParams?: string[] } | undefined): OrdemCharacterDraft {
  const d = expansionDraft()
  d.paranormalPowerChoices['slot-1'] = { powerId: 'knowledge-expansion', ...target }
  return d
}

/** Um Ocultista com o Aprender Ritual, para repetir no poder um ritual que ele já conhece. */
function occultistLearn(): OrdemCharacterDraft {
  return completeDraft({ class: 'occultist', nex: 15 }, { powers: ['transcend'], paranormal: { 'slot-0': { powerId: 'learn-ritual' } } })
}

/** O primeiro ritual de um elemento só daquele círculo. */
export function ritualOfCircle(circle: number): string {
  return SINGLE_RITUALS.find(r => r.circle === circle)!.id
}

/** Todo o leque: as completas e as incompletas. */
export function corpus(): OrdemCharacterDraft[] {
  return [...completeDrafts(), ...incompleteDrafts().map(([, d]) => d)]
}
