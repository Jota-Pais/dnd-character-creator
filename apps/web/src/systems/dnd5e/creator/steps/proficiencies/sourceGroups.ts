import type { ClassChoiceSelections, ClassEntry } from '@rpg/rules/systems/dnd5e/types/character'
import type { GameClass } from '@rpg/rules/systems/dnd5e/types/class'
import { getAsiSlotCount } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { TOOLS, getBackground, getToolChoiceOptions, getToolName } from '@rpg/rules/systems/dnd5e/utils/backgroundUtils'
import {
  describeExpertiseLimit, getClass, getClassToolChoices, getClassToolsOutOfList, getExpertiseCount, getExpertiseFeatureName,
  getExpertiseOptions, getSubclass, resolveSkillOptions,
} from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { toolWords } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { allClassEntries } from '@rpg/rules/systems/dnd5e/utils/multiclassUtils'
import {
  formatStaleExpertise, getAllGrantedLanguages, getAllGrantedSkills, getAllGrantedTools, getBackgroundFixedOverlaps,
  getClassSlotProficiencies, getExcludedLanguagesForFeat, getExcludedSkillsForFeat, getExcludedToolsForFeat,
  getExpertiseDoubledElsewhere, getProficiencyOwnerName, getRepeatedProficiencyNotes, getStaleExpertise,
  type ProficiencyOwner,
} from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'
import { LANGUAGES, SKILLS, getAllChoices, getRace, getSubrace, requiresSubrace } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { getFeatChoiceSlots, type FeatChoiceSlot } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import {
  buildGroup, catalogOf, describeDoubledElsewhere, isPluralName, othersThan, plainOwner, proficiencyName,
  type GroupContext, type GroupItemKind, type ProficiencyGroup,
} from './proficiencyGroups'

const SKILL_IDS: readonly string[] = SKILLS.map(skill => skill.id)
const TOOL_IDS = TOOLS.map(tool => tool.id)
const LANGUAGE_IDS = LANGUAGES.map(language => language.id)

const unique = (ids: readonly string[]) => [...new Set(ids)]
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const noun = (count: number, one: string, many: string) => (count === 1 ? one : many)

/** "Escolha 2 perícias.", "Escolha 1 entre Ferramentas de Ferreiro, … e Suprimentos de Cervejeiro.", na ordem das opções. */
function describeList(total: number, ids: readonly string[], kind: GroupItemKind, one: string, many: string): string {
  const all = catalogOf(kind)
  if (ids.length === all.length) return `Escolha ${total} ${noun(total, one, many)}.`
  return `Escolha ${total} entre ${joinPt(all.filter(id => ids.includes(id)).map(proficiencyName))}.`
}

// ── Classe ──────────────────────────────────────────────────────────────────────

/**
 * As escolhas de uma classe da ficha, na ordem das pendências do motor (creatorSteps): as perícias, a
 * ferramenta, as da subclasse alcançada e a Especialização (ou a Aptidão).
 */
export function classGroups(context: GroupContext, entry: ClassEntry, primary: boolean): ProficiencyGroup[] {
  const { draft } = context
  const cls = getClass(entry.classId)
  if (!cls) return []
  const multiclass = !primary
  const choices = entry.classChoices
  const slots = getClassSlotProficiencies(draft, cls.id)
  const patch = (patchChoices: Partial<ClassChoiceSelections>) => ({ to: 'class' as const, classId: cls.id, primary, choices: patchChoices })
  const key = `class:${cls.id}`
  const groups: ProficiencyGroup[] = []

  const skillCount = multiclass ? (cls.multiclassProficiencies.skills?.count ?? 0) : cls.skillChoices.count
  if (skillCount > 0 || choices.skills.length > 0) {
    const any = multiclass ? cls.multiclassProficiencies.skills?.from === 'any' : cls.skillChoices.from.includes('any')
    const list = any ? 'à sua escolha' : 'da lista da classe'
    groups.push(buildGroup({
      key: `${key}:skills`,
      title: `${noun(skillCount, 'Perícia', 'Perícias')} da classe (${cls.name})`,
      label: 'Perícias da classe',
      description: skillCount === 0
        ? `${multiclass ? 'Na multiclasse, a classe' : 'A classe'} não dá perícia à escolha: desmarque.`
        : multiclass
          ? `Na multiclasse, a classe dá ${skillCount} ${noun(skillCount, 'perícia', 'perícias')} ${list}.`
          : `Escolha ${skillCount} ${any ? 'entre todas as perícias' : 'entre as perícias da classe'}.`,
      itemKind: 'skill',
      total: skillCount,
      chosen: choices.skills,
      allowed: resolveSkillOptions(any ? ['any'] : cls.skillChoices.from).map(skill => skill.id),
      excluded: slots.excludedBaseSkills,
      reasons: slots.repeatedBase,
      patch: next => patch({ skills: next }),
    }, context))
  }

  groups.push(...classToolGroups(context, cls, choices, multiclass, slots.excludedBaseTools, slots.repeatedBase, patch))
  groups.push(...subclassGroups(context, cls, entry, patch))

  const expertiseCount = getExpertiseCount(cls, entry.level)
  const items = choices.expertiseItems
  if (expertiseCount > 0 || items.length > 0) {
    const feature = getExpertiseFeatureName(cls)
    const thieves = cls.expertise?.includesThievesTools ?? false
    const allowed = getExpertiseOptions(getAllGrantedSkills(draft), getAllGrantedTools(draft), thieves).map(option => option.id)
    const elsewhere = getExpertiseDoubledElsewhere(draft, cls.id)
    const limit = describeExpertiseLimit(cls, entry.level)
    groups.push(buildGroup({
      key: `${key}:expertise`,
      title: `${feature} (${cls.name})`,
      label: feature,
      description: expertiseCount === 0
        ? `${capitalize(limit)}: desmarque ${items.length === 1 ? 'a marcada' : 'as marcadas'}.`
        : `Escolha ${expertiseCount} entre as suas perícias${thieves ? ' e as ferramentas de ladrão' : ''}: o bônus de proficiência delas dobra.`,
      itemKind: thieves ? 'skill-or-tool' : 'skill',
      total: expertiseCount,
      chosen: items,
      allowed,
      excluded: elsewhere.map(doubled => doubled.id),
      reasons: Object.fromEntries(getStaleExpertise(draft, cls.id).map(stale => [stale.id, formatStaleExpertise(stale)])),
      hidden: describeDoubledElsewhere(elsewhere.filter(doubled => allowed.includes(doubled.id) && !items.includes(doubled.id))),
      patch: next => patch({ expertiseItems: next }),
    }, { ...context, doubled: true }))
  }
  return groups
}

type ClassPatch = (choices: Partial<ClassChoiceSelections>) => { to: 'class'; classId: string; primary: boolean; choices: Partial<ClassChoiceSelections> }

/** A ferramenta à escolha da classe: a da classe inicial ou o instrumento da multiclasse (o bardo, p. 164). */
function classToolGroups(
  context: GroupContext,
  cls: GameClass,
  choices: ClassChoiceSelections,
  multiclass: boolean,
  excluded: readonly string[],
  repeated: Readonly<Record<string, string>>,
  patch: ClassPatch,
): ProficiencyGroup[] {
  const toolChoices = getClassToolChoices(cls, multiclass)
  const total = toolChoices.reduce((sum, choice) => sum + choice.count, 0)
  if (total === 0 && choices.tools.length === 0) return []
  const [one, many] = toolChoices.length === 1 ? toolWords(toolChoices[0].from) : ['ferramenta', 'ferramentas']
  // A marcada fora da escolha da classe (o monge de antes, com a tabela inteira) fica, com o motivo.
  const outOfList = Object.fromEntries(getClassToolsOutOfList(cls, choices.tools, multiclass).map(id => {
    const name = getToolName(id)
    return [id, total === 0
      ? `${name}: a classe não dá ferramenta à escolha — desmarque`
      : `${name} não ${isPluralName(name) ? 'são' : 'é'} ${one} — troque`]
  }))
  return [buildGroup({
    key: `class:${cls.id}:tools`,
    title: `${noun(total, 'Ferramenta', 'Ferramentas')} da classe (${cls.name})`,
    label: 'Ferramentas da classe',
    description: total === 0
      ? 'A classe não dá ferramenta à escolha: desmarque.'
      : `${multiclass ? `Na multiclasse, a classe dá ${total}` : `Escolha ${total}`} ${noun(total, one, many)}.`,
    itemKind: 'tool',
    total,
    chosen: choices.tools,
    allowed: unique(toolChoices.flatMap(choice => getToolChoiceOptions(choice.from).map(tool => tool.id))),
    excluded,
    reasons: { ...repeated, ...outOfList },
    patch: next => patch({ tools: next }),
  }, context)]
}

/** O que a subclasse alcançada deixa escolher: as perícias (Colégio do Conhecimento, Domínio do Conhecimento), os idiomas e a ferramenta. */
function subclassGroups(context: GroupContext, cls: GameClass, entry: ClassEntry, patch: ClassPatch): ProficiencyGroup[] {
  const { draft } = context
  const choices = entry.classChoices
  const subclass = choices.subclass && cls.subclassLevel <= entry.level ? getSubclass(cls, choices.subclass) : undefined
  const extras = subclass?.extras
  if (!subclass || !extras) return []
  const slots = getClassSlotProficiencies(draft, cls.id)
  const picked = choices.subclassExtras
  const key = `class:${cls.id}:subclass`
  const common = { reasons: slots.repeatedSubclass }
  const groups: ProficiencyGroup[] = []

  const doubledFrom = extras.expertiseSkills?.from ?? []
  const skillTotal = (extras.expertiseSkills?.count ?? 0) + (extras.skillChoice?.count ?? 0)
  if (skillTotal > 0) {
    const choiceIds = extras.skillChoice ? resolveSkillOptions(extras.skillChoice.from).map(skill => skill.id) : []
    const onlyDoubled = !extras.skillChoice
    groups.push(buildGroup({
      ...common,
      key: `${key}:skills`,
      title: `${noun(skillTotal, 'Perícia', 'Perícias')} da subclasse (${subclass.name})`,
      label: 'Perícias da subclasse',
      description: onlyDoubled
        ? `Escolha ${skillTotal} entre ${joinPt(doubledFrom.map(proficiencyName))}: você ganha a proficiência nelas, com o bônus dobrado.`
        : describeList(skillTotal, choiceIds, 'skill', 'perícia', 'perícias'),
      itemKind: 'skill',
      total: skillTotal,
      chosen: picked.skills ?? [],
      allowed: unique([...doubledFrom, ...choiceIds]),
      // Dobrar uma perícia que você já tem é o ponto do Domínio do Conhecimento: essas nunca saem.
      excluded: slots.excludedSubclassSkills.filter(id => !doubledFrom.includes(id)),
      patch: next => patch({ subclassExtras: { ...picked, skills: next } }),
    }, { ...context, doubled: onlyDoubled }))
  }
  if (extras.languages) {
    const total = extras.languages.count
    groups.push(buildGroup({
      ...common,
      key: `${key}:languages`,
      title: `${noun(total, 'Idioma', 'Idiomas')} da subclasse (${subclass.name})`,
      label: 'Idiomas da subclasse',
      description: `Escolha ${total} ${noun(total, 'idioma', 'idiomas')}.`,
      itemKind: 'language',
      total,
      chosen: picked.languages ?? [],
      allowed: LANGUAGE_IDS,
      excluded: slots.excludedSubclassLanguages,
      patch: next => patch({ subclassExtras: { ...picked, languages: next } }),
    }, context))
  }
  if (extras.toolChoice) {
    const total = extras.toolChoice.count
    const [one, many] = toolWords(extras.toolChoice.from)
    groups.push(buildGroup({
      ...common,
      key: `${key}:tools`,
      title: `${noun(total, 'Ferramenta', 'Ferramentas')} da subclasse (${subclass.name})`,
      label: 'Ferramentas da subclasse',
      description: `Escolha ${total} ${noun(total, one, many)}.`,
      itemKind: 'tool',
      total,
      chosen: picked.tools ?? [],
      allowed: getToolChoiceOptions(extras.toolChoice.from).map(tool => tool.id),
      excluded: slots.excludedSubclassTools,
      patch: next => patch({ subclassExtras: { ...picked, tools: next } }),
    }, context))
  }
  return groups
}

// ── Raça ────────────────────────────────────────────────────────────────────────

const RACE_FIELDS = { skill: 'skills', language: 'languages', tool: 'tools' } as const
const RACE_NOUNS = { skill: ['Perícia', 'Perícias'], language: ['Idioma', 'Idiomas'], tool: ['Ferramenta', 'Ferramentas'] } as const

/** As perícias, os idiomas e a ferramenta à escolha da raça, na ordem dos dados, e as escolhas do talento dela. */
export function raceGroups(context: GroupContext): ProficiencyGroup[] {
  const { draft } = context
  const race = draft.race ? getRace(draft.race) : undefined
  if (!race) return []
  const subrace = draft.subrace ? (getSubrace(race, draft.subrace) ?? null) : null
  // Sem a sub-raça que a raça pede, o motor ainda não sabe o que ela dá (creatorSteps).
  if (requiresSubrace(race) && !subrace) return []
  const owner: ProficiencyOwner = { kind: 'race' }
  const name = plainOwner(getProficiencyOwnerName(draft, owner))
  const reasons = getRepeatedProficiencyNotes(draft, owner)
  const choices = getAllChoices(race, subrace)
  const granted = { skill: getAllGrantedSkills(draft), tool: getAllGrantedTools(draft), language: getAllGrantedLanguages(draft) }
  const kinds = unique(choices.map(choice => choice.kind)).filter((kind): kind is keyof typeof RACE_FIELDS => kind in RACE_FIELDS)
  const groups = kinds.map(kind => {
    const ofKind = choices.filter(choice => choice.kind === kind) as { count: number; from: string[] | 'any' }[]
    const total = ofKind.reduce((sum, choice) => sum + choice.count, 0)
    const all = kind === 'skill' ? SKILL_IDS : kind === 'language' ? LANGUAGE_IDS : TOOL_IDS
    const allowed = unique(ofKind.flatMap(choice => (choice.from === 'any' ? all : choice.from)))
    const field = RACE_FIELDS[kind]
    const chosen = draft.raceChoices[field] ?? []
    const [one, many] = RACE_NOUNS[kind]
    return buildGroup({
      key: `race:${kind}`,
      title: `${noun(total, one, many)} da raça (${name})`,
      label: `${many} da raça`,
      description: describeList(total, allowed, kind, one.toLowerCase(), many.toLowerCase()),
      itemKind: kind,
      total,
      chosen,
      allowed,
      // O que a própria raça já dá também sai (o Comum do humano), como o de toda outra fonte.
      excluded: othersThan(granted[kind], chosen),
      reasons,
      patch: next => ({ to: 'race', choices: { [field]: next } }),
    }, context)
  })
  const feat = draft.raceChoices.feat
  const slot = feat ? getFeatChoiceSlots(draft).find(item => item.feat.id === feat) : undefined
  return [...groups, ...(slot ? featGroups(context, slot) : [])]
}

// ── Antecedente ─────────────────────────────────────────────────────────────────

/** A ferramenta e os idiomas à escolha do antecedente e, quando ele repete uma fixa, a substituta opcional (p. 127). */
export function backgroundGroups(context: GroupContext): ProficiencyGroup[] {
  const { draft } = context
  const bg = draft.background ? getBackground(draft.background) : undefined
  if (!bg) return []
  const owner: ProficiencyOwner = { kind: 'background' }
  const reasons = getRepeatedProficiencyNotes(draft, owner)
  const choices = draft.backgroundChoices
  const groups: ProficiencyGroup[] = []

  const toolChoices = bg.choices.flatMap(choice => (choice.kind === 'tool-choice' ? [choice] : []))
  const toolTotal = toolChoices.reduce((sum, choice) => sum + choice.count, 0)
  if (toolTotal > 0) {
    const [one, many] = toolChoices.length === 1 ? toolWords(toolChoices[0].from) : ['ferramenta', 'ferramentas']
    groups.push(buildGroup({
      key: 'background:tools',
      title: `${noun(toolTotal, 'Ferramenta', 'Ferramentas')} do antecedente (${bg.name})`,
      label: 'Ferramentas do antecedente',
      description: `Escolha ${toolTotal} ${noun(toolTotal, one, many)}.`,
      itemKind: 'tool',
      total: toolTotal,
      chosen: choices.tools ?? [],
      allowed: unique(toolChoices.flatMap(choice => getToolChoiceOptions(choice.from).map(tool => tool.id))),
      excluded: othersThan(getAllGrantedTools(draft), choices.tools ?? []),
      reasons,
      patch: next => ({ to: 'background', choices: { tools: next } }),
    }, context))
  }
  const languageTotal = bg.choices.reduce((sum, choice) => sum + (choice.kind === 'language-choice' ? choice.count : 0), 0)
  if (languageTotal > 0) {
    groups.push(buildGroup({
      key: 'background:languages',
      title: `${noun(languageTotal, 'Idioma', 'Idiomas')} do antecedente (${bg.name})`,
      label: 'Idiomas do antecedente',
      description: `Escolha ${languageTotal} ${noun(languageTotal, 'idioma', 'idiomas')}.`,
      itemKind: 'language',
      total: languageTotal,
      chosen: choices.languages ?? [],
      allowed: LANGUAGE_IDS,
      excluded: othersThan(getAllGrantedLanguages(draft), choices.languages ?? []),
      reasons,
      patch: next => ({ to: 'background', choices: { languages: next } }),
    }, context))
  }

  const overlaps = getBackgroundFixedOverlaps(draft)
  for (const kind of ['skill', 'tool'] as const) {
    const repeated = kind === 'skill' ? overlaps.skills : overlaps.tools
    if (repeated.length === 0) continue
    const total = repeated.length
    const field = kind === 'skill' ? 'substituteSkills' : 'substituteTools'
    // Só valem as primeiras, até quantas repetições existem (getBackgroundSubstitutes).
    const chosen = (choices[field] ?? []).slice(0, total)
    const granted = kind === 'skill' ? getAllGrantedSkills(draft) : getAllGrantedTools(draft)
    const what = kind === 'skill' ? noun(total, 'outra perícia', `outras ${total} perícias`) : noun(total, 'outra ferramenta', `outras ${total} ferramentas`)
    const sources = repeated.map(item => {
      const itemName = proficiencyName(item.id)
      return `${itemName} ${isPluralName(itemName) ? 'vêm' : 'vem'} também ${item.source}.`
    })
    groups.push(buildGroup({
      key: `background:substitute-${kind}`,
      title: `${kind === 'skill' ? noun(total, 'Perícia', 'Perícias') : noun(total, 'Ferramenta', 'Ferramentas')} no lugar da repetida (opcional)`,
      label: kind === 'skill' ? 'Perícia no lugar da repetida' : 'Ferramenta no lugar da repetida',
      description: `${sources.join(' ')} Pelo livro, você pode escolher ${what} no lugar (PHB p. 127).`,
      itemKind: kind,
      total,
      chosen,
      allowed: kind === 'skill' ? SKILL_IDS : TOOL_IDS,
      excluded: othersThan(granted, chosen),
      reasons,
      optional: true,
      patch: next => ({ to: 'background', choices: { [field]: next } }),
    }, context))
  }
  return groups
}

// ── Talentos ────────────────────────────────────────────────────────────────────

/** O que um talento deixa escolher aqui: as perícias ou ferramentas do Perito e os idiomas do Poliglota. */
export function featGroups(context: GroupContext, slot: FeatChoiceSlot): ProficiencyGroup[] {
  const { draft } = context
  const { feat, choices, selections } = slot
  const owner: ProficiencyOwner = { kind: 'feat', featId: feat.id }
  const reasons = getRepeatedProficiencyNotes(draft, owner)
  const groups: ProficiencyGroup[] = []
  if (choices.skillOrToolChoice) {
    const total = choices.skillOrToolChoice.count
    groups.push(buildGroup({
      key: `feat:${feat.id}:skills-tools`,
      title: `${noun(total, 'Perícia ou ferramenta', 'Perícias ou ferramentas')} do talento ${feat.name}`,
      label: 'Perícias ou ferramentas do talento',
      description: `Escolha ${total} entre perícias e ferramentas, em qualquer combinação.`,
      itemKind: 'skill-or-tool',
      total,
      chosen: [...(selections.skills ?? []), ...(selections.tools ?? [])],
      allowed: [...SKILL_IDS, ...TOOL_IDS],
      excluded: [...getExcludedSkillsForFeat(draft, feat.id), ...getExcludedToolsForFeat(draft, feat.id)],
      reasons,
      patch: next => ({
        to: 'feat',
        featId: feat.id,
        selections: { skills: next.filter(id => SKILL_IDS.includes(id)), tools: next.filter(id => !SKILL_IDS.includes(id)) },
      }),
    }, context))
  }
  if (choices.languageChoice) {
    const total = choices.languageChoice.count
    groups.push(buildGroup({
      key: `feat:${feat.id}:languages`,
      title: `${noun(total, 'Idioma', 'Idiomas')} do talento ${feat.name}`,
      label: 'Idiomas do talento',
      description: `Escolha ${total} ${noun(total, 'idioma', 'idiomas')}.`,
      itemKind: 'language',
      total,
      chosen: selections.languages ?? [],
      allowed: LANGUAGE_IDS,
      excluded: getExcludedLanguagesForFeat(draft, feat.id),
      reasons,
      patch: next => ({ to: 'feat', featId: feat.id, selections: { languages: next } }),
    }, context))
  }
  return groups
}

/** Os talentos dos incrementos alcançados, de cada classe, sem o da raça (que vem com ela) e sem repetir. */
export function improvementFeatGroups(context: GroupContext): ProficiencyGroup[] {
  const { draft } = context
  const raceFeat = draft.raceChoices.feat
  const featIds = unique(allClassEntries(draft).flatMap(entry =>
    entry.asiChoices
      .slice(0, getAsiSlotCount(entry.classId, entry.level))
      .flatMap(choice => (choice?.kind === 'feat' && choice.featId ? [choice.featId] : [])),
  )).filter(id => id !== raceFeat)
  const slots = getFeatChoiceSlots(draft)
  return featIds.flatMap(id => {
    const slot = slots.find(item => item.feat.id === id)
    return slot ? featGroups(context, slot) : []
  })
}
