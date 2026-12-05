import type { GameClass } from '@rpg/rules/systems/dnd5e/types/class'
import type { Spell, SpellChoices, SpellClass } from '@rpg/rules/systems/dnd5e/types/spell'
import { ABILITY_LABELS } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getQuickBuild } from '@rpg/rules/systems/dnd5e/utils/quickBuild'
import {
  formatSecretGroupSpellName,
  getCantripColumn,
  getCantrips,
  getMaxSpellLevel,
  getRequiredCantrips,
  getSchoolRestrictionStatus,
  getSecretSpellGroups,
  getSpellCardNotes,
  getSpellChoiceOverflows,
  getSpellColumn,
  getSpellsByLevel,
  isAllowedBySchoolRestriction,
  isOutsideSchoolRestriction,
  type CasterEntry,
  type KnownColumn,
} from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { countLabel, joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import { listOptions, makeGroup, spellNames, type SpellContext, type SpellGroup, type SpellPatch, type SpellSource } from './spellGroups'

/*
 * A seção de uma classe que conjura: os truques e as magias da conjuração dela (a da classe, ou a da
 * subclasse no Cavaleiro e no Trapaceiro Arcano), com os números do motor. O estado de cada grupo é o
 * que `creatorSteps` cobra na etapa Magias, e o toque grava no `spellChoices` da classe.
 */

/** Na ordem do livro: o nível, e o nome em cada nível. */
const byName = (a: Spell, b: Spell) => a.name.localeCompare(b.name, 'pt-BR')

/** As magias de 1º nível ou mais da lista, até o nível que a classe aprende. */
function spellsUpTo(list: SpellClass, maxLevel: number): Spell[] {
  return Array.from({ length: maxLevel }, (_, index) => getSpellsByLevel(list, index + 1).sort(byName)).flat()
}

/** "de 1º nível", "do 1º ao 3º nível". */
const levelRange = (max: number) => (max <= 1 ? 'de 1º nível' : `do 1º ao ${max}º nível`)

type Kind = 'cantrips' | 'spells'

/**
 * A Ajuda das listas da classe: o que a Construção Rápida sugere, com a página, e quantas sobram
 * para a pessoa; ou que ela não sugere. A sugestão é para o 1º nível da classe, como o livro diz.
 */
function quickHelp(cls: GameClass, kind: Kind, room: number, list: readonly Spell[]): { text: string; suggested: string[] } {
  const quick = getQuickBuild(cls.id)
  const what = kind === 'cantrips' ? 'truques' : 'magias'
  const inList = new Set(list.map(spell => spell.id))
  const suggested = (quick?.[kind] ?? []).filter(id => inList.has(id))
  if (!quick) return { text: `O livro não sugere ${what} para ${cls.name}: a escolha é sua.`, suggested: [] }
  if (suggested.length === 0) {
    return { text: `A Construção Rápida do ${cls.name} (PHB p. ${quick.page}) não sugere ${what}: a escolha é sua.`, suggested: [] }
  }
  const rest = room - suggested.length
  const others = rest <= 0 ? '' : kind === 'cantrips'
    ? rest === 1 ? ' O outro é escolha sua.' : ` Os outros ${rest} são escolha sua.`
    : rest === 1 ? ' A outra é escolha sua.' : ` As outras ${rest} são escolha sua.`
  return { text: `Para um ${cls.name} de 1º nível, o livro sugere ${spellNames(suggested)} (PHB p. ${quick.page}).${others}`, suggested }
}

/**
 * O estado e o limite de uma coluna de conhecidas, iguais aos do motor: o que se escolhe é o total
 * menos o que já vem (o truque da característica, os Segredos Mágicos). Quando os Segredos sozinhos
 * passam da coluna, a troca é na etapa Classe, e esta coluna não pende: dá para desmarcar, não marcar.
 */
function columnState(column: KnownColumn, fixed: number, picked: number) {
  const secretsOver = column.fromSecrets > column.total
  return secretsOver
    ? { counter: { chosen: picked, total: picked }, limit: picked, secretsOver }
    : { counter: { chosen: picked + fixed + column.fromSecrets, total: column.total }, limit: Math.max(0, column.total - fixed - column.fromSecrets), secretsOver }
}

const SECRETS_FULL = 'Os Segredos Mágicos já ocupam a coluna inteira: troque um deles na etapa Classe.'

function cantripGroup(context: SpellContext, caster: CasterEntry, save: (choices: Partial<SpellChoices>) => SpellPatch): SpellGroup | null {
  const { entry, cls, casting } = caster
  const column = getCantripColumn(casting, entry.level, entry.spellChoices, caster.knownSecrets)
  if (column.total === 0) return null
  const required = getRequiredCantrips(casting.spellcasting)
  const picked = [...new Set(entry.spellChoices.cantrips.filter(id => !required.includes(id)))]
  const list = getCantrips(casting.spellList).filter(spell => !required.includes(spell.id)).sort(byName)
  const state = columnState(column, required.length, picked.length)
  const help = context.help ? quickHelp(cls, 'cantrips', state.limit, list) : null
  const counted = [required.length > 0 ? spellNames(required) : null, column.fromSecrets > 0 ? `${column.fromSecrets} de Segredos Mágicos` : null]
    .filter((part): part is string => part !== null)
  return {
    ...makeGroup({
      key: `class:${entry.classId}:cantrips`,
      title: 'Truques',
      label: `Truques de ${casting.label}`,
      description: `Você conhece ${countLabel(column.total, 'truque', 'truques')}${counted.length > 0 ? `, contando ${joinPt(counted)}` : ''}.`,
      help: help?.text,
      options: listOptions({
        list,
        chosen: picked,
        suggested: help?.suggested,
        repeatNotes: getSpellCardNotes(context.repeated, caster),
        outOfList: `Não é truque de ${casting.label}: desmarque para trocar.`,
      }),
      chosen: picked,
      counter: state.counter,
      limit: state.limit,
      noun: 'truque',
      patch: next => save({ cantrips: [...required.filter(id => entry.spellChoices.cantrips.includes(id)), ...next] }),
    }),
    ...(state.secretsOver ? { limitReason: SECRETS_FULL } : {}),
  }
}

/** O que a coluna de magias pede, pelo tipo de conjuração: conhecidas, preparadas ou o grimório do mago. */
function describeSpellColumn(caster: CasterEntry, column: KnownColumn, maxLevel: number): string {
  const sc = caster.casting.spellcasting
  const range = levelRange(maxLevel)
  if (sc.type === 'prepared') {
    return `Você prepara até ${countLabel(column.total, 'magia', 'magias')} ${range} (${sc.preparedFormula ?? 'pela fórmula da classe'}, no mínimo 1). A lista muda quando você termina um descanso longo.`
  }
  if (sc.type === 'hybrid') {
    if (caster.entry.level <= 1) return 'O grimório começa com 6 magias de 1º nível (PHB p. 96).'
    return `O grimório tem ${countLabel(column.total, 'magia', 'magias')} ${range}: 6 do 1º nível de mago e mais 2 a cada nível depois dele (PHB p. 96).`
  }
  const secrets = column.fromSecrets > 0 ? `, contando ${column.fromSecrets} de Segredos Mágicos` : ''
  return `Você conhece ${countLabel(column.total, 'magia', 'magias')}${secrets}, ${range}.`
}

function spellGroup(context: SpellContext, caster: CasterEntry, save: (choices: Partial<SpellChoices>) => SpellPatch): SpellGroup | null {
  const { entry, cls, casting } = caster
  const sc = casting.spellcasting
  const column = getSpellColumn(casting, entry.level, context.scores, entry.spellChoices, caster.knownSecrets)
  const picked = [...new Set(entry.spellChoices.spells)]
  if (column.total === 0 && picked.length === 0) return null
  const maxLevel = getMaxSpellLevel(entry.classId, entry.level, entry.classChoices.subclass)
  const list = spellsUpTo(casting.spellList, maxLevel)
  const prepared = sc.type === 'prepared'
  // As preparadas: o motor pede só a primeira e trava acima do máximo; entre as duas, está feito.
  const state = prepared
    ? {
        counter: picked.length > column.total ? { chosen: picked.length, total: column.total } : { chosen: Math.min(picked.length, 1), total: 1 },
        limit: column.total,
        secretsOver: false,
      }
    : columnState(column, 0, picked.length)
  const school = getSchoolRestrictionStatus(sc, entry.level, picked)
  const outside = school ? `Fora de ${joinPt(school.schools)}` : ''
  const schoolNote = school
    ? ` Todas de ${joinPt(school.schools, 'ou')}, menos ${school.freeSlots}, que ${school.freeSlots === 1 ? 'pode' : 'podem'} ser de qualquer escola.`
    : ''
  const help = context.help ? quickHelp(cls, 'spells', state.limit, list) : null
  const noun = prepared ? 'Magias preparadas' : sc.type === 'hybrid' ? 'Grimório' : 'Magias conhecidas'
  return {
    ...makeGroup({
      key: `class:${entry.classId}:spells`,
      title: noun,
      label: `${noun} de ${casting.label}`,
      description: `${describeSpellColumn(caster, column, maxLevel)}${schoolNote}`,
      help: help?.text,
      options: listOptions({
        list,
        chosen: picked,
        suggested: help?.suggested,
        repeatNotes: getSpellCardNotes(context.repeated, caster),
        blocked: spell => school && !isAllowedBySchoolRestriction(sc, entry.level, picked, spell)
          ? `${outside}: ${school.freeSlots === 1 ? 'a de outra escola já foi escolhida' : `as ${school.freeSlots} de outra escola já foram escolhidas`}.`
          : null,
        invalid: spell => school && school.freeUsed > school.freeSlots && isOutsideSchoolRestriction(sc, spell)
          ? `${outside}: só ${school.freeSlots} ${school.freeSlots === 1 ? 'pode' : 'podem'} ser de outra escola. Troque por uma de ${joinPt(school.schools, 'ou')}.`
          : null,
        outOfList: `Não é magia de ${casting.label} até o ${maxLevel}º nível: desmarque para trocar.`,
      }),
      chosen: picked,
      counter: state.counter,
      limit: state.limit,
      noun: 'magia',
      needsChange: !!school && school.freeUsed > school.freeSlots,
      open: prepared,
      patch: next => save({ spells: next }),
    }),
    ...(state.secretsOver ? { limitReason: SECRETS_FULL } : {}),
  }
}

/** A seção da classe: o atributo, o que vem pronto, os avisos e as escolhas. */
export function classSource(context: SpellContext, caster: CasterEntry): SpellSource {
  const { entry, casting } = caster
  const primary = entry.classId === context.draft.class
  const save = (choices: Partial<SpellChoices>): SpellPatch => ({ to: 'class', primary, classId: entry.classId, choices })
  const required = getRequiredCantrips(casting.spellcasting)
  const groups = [cantripGroup(context, caster, save), spellGroup(context, caster, save)].filter((group): group is SpellGroup => group !== null)
  return {
    key: `class:${entry.classId}`,
    title: casting.label,
    facts: [
      { label: 'Conjura com', value: ABILITY_LABELS[casting.spellcasting.ability].long },
      ...(required.length > 0 ? [{ label: 'Já conhece', value: spellNames(required) }] : []),
    ],
    classNotes: getSecretSpellGroups(caster).map(group =>
      `${group.title}: ${joinPt(group.spells.map(spell => formatSecretGroupSpellName(group, spell)))}. Vêm da etapa Classe.`),
    warnings: getSpellChoiceOverflows(caster, context.scores).map(overflow => ({ title: 'Passou do limite.', text: overflow.text })),
    groups,
    owns: source => source.classId === entry.classId,
  }
}
