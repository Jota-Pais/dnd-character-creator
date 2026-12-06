import type { CharacterDraft, ClassEntry } from '@rpg/rules/systems/dnd5e/types/character'
import type { GameClass } from '@rpg/rules/systems/dnd5e/types/class'
import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import { ABILITY_LABELS, ALL_ABILITY_SCORES } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getFinalAbilityScores } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { getToolName } from '@rpg/rules/systems/dnd5e/utils/backgroundUtils'
import { CLASSES, getAverageHpPerLevel, getClass, getClassFeaturesUpToLevel } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { CREATOR_STEP_LABELS } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { getWeaponById } from '@rpg/rules/systems/dnd5e/utils/equipmentUtils'
import {
  describeMulticlassPrereq,
  getAdditionalLevelsUsed,
  getPrimaryLevel,
  getUnmetPrereqAbilities,
} from '@rpg/rules/systems/dnd5e/utils/multiclassUtils'
import { ARMOR_PROFICIENCY_LABELS } from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import { describeLevelDependents } from '../common/levelDependents'
import { getClassChoiceBlocks, type ClassChoiceBlock } from './classChoiceBlocks'
import type { ChangeQuestion } from '../../../../../core/ui/creator/changeQuestion'
import { describeClassChoices, describeSpellcasting, reachedSubclass } from './classEntry'

/** Uma linha do que a classe adicionada é (o pré-requisito, os pontos de vida, o que ela dá ao entrar). */
export interface AddedClassGain {
  label: string
  value: string
}

/** Uma classe adicionada, com os níveis nela. */
export interface AddedClassView {
  classId: string
  name: string
  level: number
  /** O máximo do contador: os níveis dela mais os que a primeira classe pode ceder (ela fica com 1). */
  maxLevel: number
  /** Por que o contador para no máximo: a primeira classe fica com pelo menos 1 nível. */
  limit: string
  gains: AddedClassGain[]
  /** As escolhas que ela abre, pelo nível nela, com o título que diz de quem são. */
  choices: { title: string; blocks: ClassChoiceBlock[] }
  /** O que remover a classe apaga (vazio: remove sem perguntar). */
  removeLosses: string[]
  /** O que mudar os níveis dela apaga (vazio: muda sem perguntar). */
  levelLosses: string[]
}

/** Uma classe da folha "Adicionar classe". */
export interface AddableClass {
  id: string
  name: string
  /** O pré-requisito e o que ela dá ao entrar. */
  line: string
}

/**
 * A multiclasse (fluxo F3), do 2º nível em diante, com a primeira classe escolhida: a divisão dos
 * níveis, os pré-requisitos e as classes adicionadas.
 */
export interface MulticlassView {
  /** A primeira classe ("Bardo"), que cede os níveis. */
  primaryName: string
  /** "4 níveis de Bardo e 1 de Ladino, que somam o 5º nível." ou, numa classe só, o convite. */
  split: string
  /** Os níveis das adicionadas passam do que o nível deixa (a ficha importada): a divisão pede o ajuste. */
  overBudget: boolean
  /** Com outra classe, o pré-requisito da primeira, que também conta. */
  primaryPrerequisite: string | null
  added: AddedClassView[]
  /** A frase de abertura da folha "Adicionar classe". */
  addIntro: string
  /** As que se podem adicionar, na ordem do livro. */
  addable: AddableClass[]
  /** Por que não cabe outra classe; `null` quando cabe. */
  addBlocked: string | null
}

const WEAPON_GROUPS: Record<string, string> = { simple: 'armas simples', martial: 'armas marciais' }

/** "1 nível", "4 níveis". */
function levels(n: number): string {
  return `${n} ${n === 1 ? 'nível' : 'níveis'}`
}

/** Os atributos finais, quando a etapa Atributos já os tem todos: antes disso, o pré-requisito é só texto. */
function knownScores(draft: CharacterDraft): Record<AbilityScore, number> | null {
  if (!draft.abilityMethod || ALL_ABILITY_SCORES.some(ability => draft.abilityScores[ability] === null)) return null
  return getFinalAbilityScores(draft)
}

/**
 * O pré-requisito ("DES 13"), sem o ponto final, e o que os atributos de agora dizem dele: nada sem
 * eles; com eles, se cumprem ou o que falta ("Destreza 12"). Ele vale para todas as classes da ficha,
 * a primeira também (p. 165), e quem cobra é a Revisão: a etapa Atributos vem depois desta.
 */
function describePrerequisite(cls: GameClass, scores: Record<AbilityScore, number> | null): string {
  const prereq = describeMulticlassPrereq(cls)
  if (!scores) return prereq
  const unmet = getUnmetPrereqAbilities(cls, scores)
  if (unmet.length === 0) return `${prereq}, que os seus atributos cumprem`
  const values = unmet.map(ability => `${ABILITY_LABELS[ability].long} ${scores[ability]}`)
  return `${prereq}; os seus atributos de agora não cumprem (${joinPt(values)}), e a Revisão vai pedir o ajuste`
}

/**
 * O que a classe dá a quem entra nela depois da primeira (a tabela Proficiências de Multiclasse, p.
 * 166), na ordem da tabela (armaduras, armas, a perícia, as ferramentas e o instrumento), sem o ponto
 * final, e, com alguma escolha (a perícia, o instrumento) e `where`, a etapa onde ela se faz.
 */
export function describeEntryProficiencies(cls: GameClass, where = true): string {
  const { armor, weapons, tools, skills, instruments } = cls.multiclassProficiencies
  const skill = skills && `${skills.count === 1 ? 'uma perícia' : `${skills.count} perícias`} ${skills.from === 'any' ? 'à sua escolha' : `da lista do ${cls.name}`}`
  const instrument = instruments > 0 && `${instruments === 1 ? 'um instrumento musical' : `${instruments} instrumentos musicais`} à sua escolha`
  const all = [
    ...armor.map(item => ARMOR_PROFICIENCY_LABELS[item].toLowerCase()),
    ...weapons.map(id => WEAPON_GROUPS[id] ?? getWeaponById(id)?.name.toLowerCase() ?? id),
    ...(skill ? [skill] : []),
    ...tools.map(id => getToolName(id).toLowerCase()),
    ...(instrument ? [instrument] : []),
  ]
  if (all.length === 0) return 'nenhuma proficiência nova'
  const picks = [skill, instrument].filter(Boolean).length
  if (!where || picks === 0) return joinPt(all)
  return `${joinPt(all)}; ${picks === 1 ? 'a escolha fica' : 'as escolhas ficam'} na etapa ${CREATOR_STEP_LABELS.proficiencies}`
}

/** O que a classe adicionada é, linha a linha. */
function addedClassGains(cls: GameClass, entry: ClassEntry, scores: Record<AbilityScore, number> | null): AddedClassGain[] {
  const subclass = reachedSubclass(cls, entry.classChoices.subclass, entry.level)
  // Nenhum nível de uma classe adicionada usa o dado inteiro: só o 1º nível da primeira classe.
  const gains: AddedClassGain[] = [
    { label: 'Pré-requisito', value: describePrerequisite(cls, scores) },
    { label: 'Pontos de vida', value: `1d${cls.hitDie} (ou ${getAverageHpPerLevel(cls)}) + mod. de Constituição a cada nível nela` },
    { label: 'Ao entrar', value: describeEntryProficiencies(cls) },
  ]
  const magic = describeSpellcasting(cls, subclass, entry.level)
  if (magic) gains.push({ label: 'Magia', value: magic })
  const features = getClassFeaturesUpToLevel(cls, subclass, entry.level).map(feature => feature.name)
  if (features.length > 0) gains.push({ label: entry.level === 1 ? 'No 1º nível' : `Até o ${entry.level}º`, value: joinPt(features) })
  return gains
}

/** O que todas as classes adicionadas leem da ficha. */
interface SplitContext {
  /** Os níveis que a primeira classe ainda pode ceder (negativo: as adicionadas passam do total). */
  room: number
  primaryName: string
  scores: Record<AbilityScore, number> | null
  help: boolean
}

function addedClassView(draft: CharacterDraft, cls: GameClass, entry: ClassEntry, { room, primaryName, scores, help }: SplitContext): AddedClassView {
  const maxLevel = Math.max(entry.level, entry.level + room)
  const levelLosses = describeLevelDependents(entry, draft.hpMethod)
  return {
    classId: cls.id,
    name: cls.name,
    level: entry.level,
    maxLevel,
    limit: `Até ${levels(maxLevel)}: o ${primaryName} fica com pelo menos 1.`,
    gains: addedClassGains(cls, entry, scores),
    choices: {
      title: `Escolhas de ${cls.name} por nível`,
      blocks: getClassChoiceBlocks(draft, { cls, level: entry.level, choices: entry.classChoices, spellChoices: entry.spellChoices }, help),
    },
    removeLosses: [...describeClassChoices(cls, entry.classChoices), ...levelLosses],
    levelLosses,
  }
}

/**
 * A divisão dos níveis: "4 níveis de Bardo e 1 de Ladino, que somam o 5º nível.", o convite numa
 * classe só ou, com as adicionadas acima do total (a ficha importada), o que fazer.
 */
function describeSplit(draft: CharacterDraft, primary: GameClass, room: number): string {
  if (room < 0) {
    const used = getAdditionalLevelsUsed(draft)
    return (
      `As classes adicionadas somam ${levels(used)}, e o ${draft.level}º nível deixa ${draft.level - 1} para elas, porque o ` +
      `${primary.name} fica com pelo menos 1: diminua os níveis de uma delas.`
    )
  }
  if (draft.additionalClasses.length === 0) return `Opcional: dividir os ${draft.level} níveis com outra classe.`
  const parts = [
    `${levels(getPrimaryLevel(draft))} de ${primary.name}`,
    ...draft.additionalClasses.map(entry => `${entry.level} de ${getClass(entry.classId)?.name ?? entry.classId}`),
  ]
  return `${joinPt(parts)}, que somam o ${draft.level}º nível.`
}

/** Por que não cabe outra classe, com o que fazer; `null` quando cabe. */
function describeAddBlocked(draft: CharacterDraft, primary: GameClass, room: number, addable: number): string | null {
  if (addable === 0) return 'Todas as classes do livro já estão na ficha.'
  if (room > 0) return null
  // Subir o nível na etapa Nome e nível desfaz a divisão (o `setLevel`): o caminho é tirar de outra.
  if (draft.additionalClasses.every(entry => entry.level === 1)) return `Os ${draft.level} níveis já estão divididos, um em cada classe.`
  return `Os ${draft.level} níveis já estão divididos, e o ${primary.name} ficou com 1: para outra classe, diminua os níveis de uma das que você adicionou.`
}

export function getMulticlassView(draft: CharacterDraft, help: boolean): MulticlassView | null {
  const primary = draft.class ? getClass(draft.class) : undefined
  if (!primary || draft.level < 2) return null
  const room = draft.level - 1 - getAdditionalLevelsUsed(draft)
  const scores = knownScores(draft)
  const context: SplitContext = { room, primaryName: primary.name, scores, help }
  const added = draft.additionalClasses.flatMap(entry => {
    const cls = getClass(entry.classId)
    return cls ? [addedClassView(draft, cls, entry, context)] : []
  })
  const taken = new Set([primary.id, ...draft.additionalClasses.map(entry => entry.classId)])
  const addable = CLASSES.filter(cls => !taken.has(cls.id)).map(cls => ({
    id: cls.id,
    name: cls.name,
    line: `Pré-requisito: ${describePrerequisite(cls, scores)}. Ao entrar: ${describeEntryProficiencies(cls, false)}.`,
  }))
  const multiclassed = added.length > 0
  return {
    primaryName: primary.name,
    split: describeSplit(draft, primary, room),
    overBudget: room < 0,
    primaryPrerequisite: multiclassed
      ? `A primeira classe também tem pré-requisito: o ${primary.name} pede ${describePrerequisite(primary, scores)}.`
      : null,
    added,
    addIntro:
      `A classe nova começa com 1 nível, tirado do ${primary.name}, e os níveis se dividem depois. ` +
      `Para multiclassar, todas as classes da ficha pedem o pré-requisito delas: o ${primary.name} pede ${describeMulticlassPrereq(primary)}.`,
    addable,
    addBlocked: describeAddBlocked(draft, primary, room, addable.length),
  }
}

/** A pergunta antes de remover uma classe adicionada que tem escolhas. */
export function describeRemoveClass(name: string, primaryName: string, losses: readonly string[]): ChangeQuestion {
  return {
    title: `Remover ${name}?`,
    text: `Remover a classe apaga as escolhas dela: ${joinPt(losses)}. Os níveis dela voltam para o ${primaryName}.`,
    confirmLabel: `Remover ${name}`,
    cancelLabel: `Manter ${name}`,
  }
}

/** A pergunta antes de mudar os níveis de uma classe adicionada, quando há o que depende deles. */
export function describeAddedLevelChange(name: string, from: number, to: number, losses: readonly string[]): ChangeQuestion {
  return {
    title: `Mudar ${name} para ${levels(to)}?`,
    text: `Mudar os níveis de ${name} apaga o que depende deles: ${joinPt(losses)}.`,
    confirmLabel: 'Mudar os níveis',
    cancelLabel: `Manter ${levels(from)}`,
  }
}
