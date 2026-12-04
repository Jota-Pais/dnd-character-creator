import type { AbilityBonus, AbilityChoice, Race, RaceChoice, Subrace } from '@rpg/rules/systems/dnd5e/types/race'
import { ABILITY_LABELS, ALL_ABILITY_SCORES, formatBonus, formatMeters } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { CREATOR_STEP_LABELS, type CreatorStep } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { getDamageLabel } from '@rpg/rules/systems/dnd5e/utils/damageTypes'
import { getDragonAncestor } from '@rpg/rules/systems/dnd5e/utils/dragonAncestors'
import { getWeaponById } from '@rpg/rules/systems/dnd5e/utils/equipmentUtils'
import { ARMOR_PROFICIENCY_LABELS } from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'
import {
  SKILLS,
  TOOL_NAMES,
  getAbilityChoiceOptions,
  getAllChoices,
  getEffectiveAbilityBonuses,
  getEffectiveDarkvision,
  getEffectiveGrantedProficiencies,
  getEffectiveSpeed,
  getEffectiveTraits,
  getLanguageName,
  getRaceGrantedSkills,
  getRaceGrantedToolNames,
} from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'

/** Uma linha do "Você ganha". */
export interface RaceGain {
  label: string
  value: string
}

/** A raça escolhida, como a etapa a mostra no lugar da lista. */
export interface RaceFocusView {
  name: string
  lead: string
  /** O "Você ganha", que acompanha a sub-raça marcada. */
  gains: RaceGain[]
  /** Os traços, com o texto inteiro: os da raça são curtos, e o que eles fazem é o que se escolhe. */
  traits: { name: string; text: string }[]
  /** Onde ficam as escolhas que a raça abre, pelas etapas donas delas (`docs/ux/arquitetura.md`). */
  choicesNote: string | null
}

const SIZE_NAMES: Record<Race['size'], string> = { Small: 'Pequeno', Medium: 'Médio', Large: 'Grande' }

const SKILL_NAMES: Record<string, string> = Object.fromEntries(SKILLS.map(skill => [skill.id, skill.name]))

/** O nome de uma perícia, para a etapa ("Percepção"). */
export function skillName(id: string): string {
  return SKILL_NAMES[id] ?? id
}

/**
 * As escolhas que o "Você ganha" já diz numa linha (os atributos, os idiomas, as perícias e as
 * ferramentas à escolha): o traço que só as anuncia não se repete embaixo.
 */
const IN_GAINS: ReadonlySet<RaceChoice['kind']> = new Set(['ability', 'language', 'skill', 'tool'])

function findChoice<K extends RaceChoice['kind']>(choices: readonly RaceChoice[], kind: K) {
  return choices.find((choice): choice is Extract<RaceChoice, { kind: K }> => choice.kind === kind)
}

/** "Constituição +2 e Sabedoria +1", ou "+1 em todos" (o humano). */
export function describeBonuses(bonuses: readonly AbilityBonus[]): string {
  const same = bonuses.length === ALL_ABILITY_SCORES.length && bonuses.every(bonus => bonus.value === bonuses[0].value)
  if (same) return `${formatBonus(bonuses[0].value)} em todos`
  return joinPt(bonuses.map(bonus => `${ABILITY_LABELS[bonus.ability].long} ${formatBonus(bonus.value)}`))
}

/** "+1 em 2 à sua escolha", com o que fica de fora ("menos Carisma", o meio-elfo). */
export function describeAbilityChoice(choice: AbilityChoice): string {
  const options = getAbilityChoiceOptions(choice)
  const missing = ALL_ABILITY_SCORES.filter(ability => !options.includes(ability)).map(ability => ABILITY_LABELS[ability].long)
  const base = `${formatBonus(choice.value)} em ${choice.count} à sua escolha`
  if (missing.length === 0) return base
  if (missing.length === 1) return `${base}, menos ${missing[0]}`
  return `${base}, entre ${joinPt(options.map(ability => ABILITY_LABELS[ability].long), 'ou')}`
}

/** As fixas e as à escolha numa linha: "Percepção", "2 à sua escolha", "Comum, mais 1 à sua escolha". */
function withChoice(fixed: readonly string[], choice: string | null, separator = ', mais '): string {
  if (fixed.length === 0) return choice ?? ''
  return choice ? `${joinPt(fixed)}${separator}${choice}` : joinPt(fixed)
}

/** As armaduras e as armas que a raça treina, em minúsculas, como no meio da frase. */
function describeTraining(race: Race, subrace: Subrace | null): string[] {
  const granted = getEffectiveGrantedProficiencies(race, subrace)
  const armor = granted.flatMap(p => (p.type === 'armor' ? [ARMOR_PROFICIENCY_LABELS[p.value as keyof typeof ARMOR_PROFICIENCY_LABELS] ?? p.value] : []))
  const weapons = granted.flatMap(p => (p.type === 'weapon' ? [getWeaponById(p.value)?.name ?? p.value] : []))
  return [...armor, ...weapons].map(name => name.toLowerCase())
}

/**
 * O "Você ganha" da raça com a sub-raça (o protótipo, sRaca): os atributos, o deslocamento, a visão no
 * escuro e os idiomas sempre; as perícias, as ferramentas, as armas e armaduras e o tamanho só quando
 * a raça os dá (o tamanho, só fora do Médio).
 */
export function getRaceGains(race: Race, subrace: Subrace | null): RaceGain[] {
  const choices = getAllChoices(race, subrace)
  const ability = findChoice(choices, 'ability')
  const language = findChoice(choices, 'language')
  const skill = findChoice(choices, 'skill')
  const tool = findChoice(choices, 'tool')
  const darkvision = getEffectiveDarkvision(race, subrace)
  const fixedBonuses = getEffectiveAbilityBonuses(race, subrace, {})
  const skills = getRaceGrantedSkills(race, subrace).map(skillName)
  const tools = getRaceGrantedToolNames(race, subrace)
  const toolChoice = tool ? `${tool.count} à sua escolha: ${joinPt(tool.from.map(id => TOOL_NAMES[id] ?? id), 'ou')}` : null
  const training = describeTraining(race, subrace)

  const rows: (RaceGain | null)[] = [
    {
      label: 'Atributos',
      value: [fixedBonuses.length > 0 ? describeBonuses(fixedBonuses) : null, ability ? describeAbilityChoice(ability) : null]
        .filter(Boolean)
        .join('; '),
    },
    { label: 'Deslocamento', value: formatMeters(getEffectiveSpeed(race, subrace)) },
    { label: 'Visão no escuro', value: darkvision > 0 ? formatMeters(darkvision) : 'não tem' },
    { label: 'Idiomas', value: withChoice(race.grantedLanguages.map(getLanguageName), language ? `${language.count} à sua escolha` : null) },
    skills.length > 0 || skill ? { label: 'Perícias', value: withChoice(skills, skill ? `${skill.count} à sua escolha` : null) } : null,
    tools.length > 0 || toolChoice ? { label: 'Ferramentas', value: withChoice(tools, toolChoice, '; ') } : null,
    training.length > 0 ? { label: 'Proficiências', value: joinPt(training) } : null,
    race.size !== 'Medium' ? { label: 'Tamanho', value: SIZE_NAMES[race.size] } : null,
  ]
  return rows.filter((row): row is RaceGain => row !== null)
}

/** O que se escolhe de cada tipo, pela quantidade: "a perícia", "as perícias", "o truque". */
function choiceWord(choice: RaceChoice): string {
  const one = choice.count === 1
  switch (choice.kind) {
    case 'ability':
      return one ? 'o atributo do bônus' : 'os atributos do bônus'
    case 'feat':
      return 'o talento'
    case 'skill':
      return one ? 'a perícia' : 'as perícias'
    case 'tool':
      return one ? 'a ferramenta' : 'as ferramentas'
    case 'language':
      return one ? 'o idioma' : 'os idiomas'
    case 'cantrip':
      return 'o truque'
  }
}

/** A etapa dona de cada escolha da raça: a mesma para onde vai a pendência dela (`creatorSteps`). */
const CHOICE_STEP: Record<RaceChoice['kind'], CreatorStep> = {
  ability: 'abilities',
  feat: 'abilities',
  skill: 'proficiencies',
  tool: 'proficiencies',
  language: 'proficiencies',
  cantrip: 'spells',
}

const CHOICE_STEPS: readonly CreatorStep[] = ['abilities', 'proficiencies', 'spells']

/**
 * "Na etapa Atributos, você escolhe os atributos do bônus e o talento. Na etapa Perícias e idiomas,
 * a perícia e o idioma." A raça só se escolhe aqui; o que ela deixa escolher mora na etapa dona.
 */
export function describeChoicesElsewhere(choices: readonly RaceChoice[]): string | null {
  const steps = CHOICE_STEPS.map(step => ({ step, words: choices.filter(choice => CHOICE_STEP[choice.kind] === step).map(choiceWord) })).filter(
    entry => entry.words.length > 0,
  )
  if (steps.length === 0) return null
  return steps
    .map(({ step, words }, index) => `Na etapa ${CREATOR_STEP_LABELS[step]}, ${index === 0 ? 'você escolhe ' : ''}${joinPt(words)}.`)
    .join(' ')
}

/** A raça escolhida, com a sub-raça marcada (ou nenhuma). */
export function getRaceFocus(race: Race, subrace: Subrace | null): RaceFocusView {
  return {
    name: race.name,
    lead: race.description,
    gains: getRaceGains(race, subrace),
    traits: getEffectiveTraits(race, subrace)
      .filter(trait => !trait.choice || !IN_GAINS.has(trait.choice))
      .map(trait => ({ name: trait.name, text: trait.description })),
    choicesNote: describeChoicesElsewhere(getAllChoices(race, subrace)),
  }
}

/**
 * O que a sub-raça acrescenta, embaixo da linha dela: os números e os nomes dos traços ("Sabedoria
 * +1 · Tenacidade Anã"); no draconato, o dano e a área do sopro, da tabela Ancestral Dracônico (p. 34),
 * que os nomes dos traços não dizem.
 */
export function describeSubraceNote(subrace: Subrace): string {
  const ability = findChoice(subrace.choices, 'ability')
  const ancestor = subrace.dragonAncestor ? getDragonAncestor(subrace.dragonAncestor) : undefined
  const traits = subrace.traits.filter(trait => trait.choice !== 'ability').map(trait => trait.name)
  let what: string | null = traits.length > 0 ? joinPt(traits) : null
  if (ancestor) {
    const damage = getDamageLabel(ancestor.damageType)
    what = `${damage.charAt(0).toUpperCase()}${damage.slice(1)} · ${ancestor.breath}`
  }
  return [subrace.abilityBonuses.length > 0 ? describeBonuses(subrace.abilityBonuses) : null, ability ? describeAbilityChoice(ability) : null, what]
    .filter(Boolean)
    .join(' · ')
}
