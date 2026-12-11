import type { ClassEntry, FeatSelections } from '@rpg/rules/systems/dnd5e/types/character'
import type { CantripChoice } from '@rpg/rules/systems/dnd5e/types/race'
import type { Spell, SpellClass } from '@rpg/rules/systems/dnd5e/types/spell'
import { ABILITY_LABELS } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getClass, getSubclass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { describeInnateSpellUsage, getAllChoices, getRace, getSubrace, requiresSubrace } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { getFeatChoiceSlots, type FeatChoiceSlot } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { getKnownSpells, getOtherSpellcastings } from '@rpg/rules/systems/dnd5e/utils/sheetModel'
import {
  findInvalidRaceCantrip,
  findInvalidSubclassCantrip,
  getFeatSpellcastingAbility,
  getFeatSpellOptions,
  getFeatSpellPicks,
  getRaceCantripOptions,
  getRepeatedSpellNotes,
  getSubclassCantripOptions,
} from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { describeChoiceChange } from '../../../../../core/ui/creator/changeQuestion'
import {
  listOptions,
  makeGroup,
  plainName,
  spellNames,
  type SpellContext,
  type SpellFact,
  type SpellGroup,
  type SpellOption,
  type SpellPatch,
  type SpellSource,
} from './spellGroups'

/*
 * As fontes de magia de fora da conjuração da classe: as da raça (as inatas, em texto, e o truque do
 * Alto Elfo), o truque da subclasse (o Domínio da Natureza) e as magias dos talentos (o Iniciado em
 * Magia). Cada escolha continua no campo dela no draft, e o estado de cada grupo é o que
 * `creatorSteps` cobra.
 */

const byName = (a: Spell, b: Spell) => a.name.localeCompare(b.name, 'pt-BR')
const NO_SUGGESTION = 'O livro não sugere um truque aqui: a escolha é sua.'

/**
 * A escolha de um truque só, guardada num campo de texto. O motor pede que ela exista e que seja da
 * lista que a escolha dá: a de fora fica marcada, e a seção pede a troca (`needsChange`).
 */
function singleCantrip(picked: string | undefined) {
  const chosen = picked ? [picked] : []
  return { chosen, counter: { chosen: chosen.length, total: 1 }, limit: 1 }
}

/** O truque à escolha da raça (o Alto Elfo, PHB p. 24), só da lista que o traço dá. */
function raceCantripGroup(context: SpellContext, choice: CantripChoice, name: string): SpellGroup {
  const list = [...getRaceCantripOptions(choice)].sort(byName)
  const from = choice.from === 'wizard-list' ? 'da lista de truques do mago' : `entre ${spellNames(choice.from)}`
  const state = singleCantrip(context.draft.raceChoices.cantrip)
  return makeGroup({
    key: 'race:cantrip',
    title: 'Truque',
    label: `Truque de ${name}`,
    description: `Um truque ${from}, à sua escolha.`,
    help: context.help ? NO_SUGGESTION : null,
    options: listOptions({
      list,
      chosen: state.chosen,
      repeatNotes: getRepeatedSpellNotes(context.repeated, 'race-cantrip'),
      outOfList: `Não é ${choice.from === 'wizard-list' ? 'truque de mago' : 'um dos truques da raça'}: escolha um da lista.`,
    }),
    ...state,
    needsChange: findInvalidRaceCantrip(choice, context.draft.raceChoices.cantrip) !== null,
    noun: 'truque',
    patch: next => ({ to: 'race', choices: { cantrip: next[0] } }),
  })
}

/**
 * As magias da raça, quando a raça e a sub-raça já estão escolhidas: as inatas que já valem no nível
 * da ficha, em texto, com o jeito de usar (a Taumaturgia do tiferino, os Globos de Luz do drow e a
 * Ilusão Menor do gnomo da floresta, PHB p. 43, 24 e 37), e o truque à escolha do Alto Elfo. A lista e
 * o atributo vêm do modelo de ficha (`getKnownSpells`, `getOtherSpellcastings`), o mesmo da Revisão e
 * do jogo.
 */
export function raceSource(context: SpellContext): SpellSource | null {
  const { draft } = context
  const race = draft.race ? getRace(draft.race) : undefined
  if (!race) return null
  const subrace = draft.subrace ? (getSubrace(race, draft.subrace) ?? null) : null
  // Sem a sub-raça que a raça pede, o motor nem chega às escolhas dela.
  if (requiresSubrace(race) && !subrace) return null
  const choice = getAllChoices(race, subrace).find((item): item is CantripChoice => item.kind === 'cantrip')
  const innate = getKnownSpells(draft, context.scores).innate
  if (!choice && innate.length === 0) return null
  const name = subrace?.name ?? race.name
  const origin = plainName(name)
  // Um atributo só por raça e sub-raça (o teste do modelo de ficha confere): o da escolha ou o das inatas.
  const ability = choice?.spellcastingAbility ?? getOtherSpellcastings(draft).find(other => other.kind === 'race')?.ability
  const known = innate.map(({ innate: entry, spell }) => `${spell.name} (${origin}): ${describeInnateSpellUsage(entry, spell.level).text}`)
  const facts: SpellFact[] = [
    ...(ability ? [{ label: 'Conjura com', value: ABILITY_LABELS[ability].long }] : []),
    ...(known.length > 0 ? [{ label: 'Já conhece', value: known }] : []),
  ]
  return {
    key: 'race',
    title: `${origin} (raça)`,
    facts,
    classNotes: [],
    warnings: [],
    groups: choice ? [raceCantripGroup(context, choice, name)] : [],
    owns: source => source.key === 'race-cantrip' || source.key === 'race-innate',
  }
}

/**
 * O truque que a subclasse ensina (o Acólito da Natureza, PHB p. 69: "um truque de druida, à sua
 * escolha"), já alcançada. Ele conjura com o atributo da classe dona (pág. 166).
 */
export function subclassCantripGroup(context: SpellContext, entry: ClassEntry): SpellGroup | null {
  const cls = getClass(entry.classId)
  const subclassId = entry.classChoices.subclass
  if (!cls || !subclassId || cls.subclassLevel > entry.level) return null
  const subclass = getSubclass(cls, subclassId)
  const listId = subclass?.extras?.cantripChoice
  if (!subclass || !listId) return null
  const listName = (getClass(listId)?.name ?? listId).toLowerCase()
  const ability = cls.spellcasting?.ability
  const primary = entry.classId === context.draft.class
  const state = singleCantrip(entry.classChoices.subclassExtras.cantrip)
  return makeGroup({
    key: `class:${entry.classId}:subclass-cantrip`,
    title: `Truque de ${listName}`,
    meta: subclass.name,
    label: `Truque de ${listName} (${subclass.name})`,
    description: `Um truque de ${listName}, à sua escolha${ability ? `, que você conjura com ${ABILITY_LABELS[ability].long}` : ''}.`,
    help: context.help ? NO_SUGGESTION : null,
    options: listOptions({
      list: [...getSubclassCantripOptions(cls.id, subclassId)].sort(byName),
      chosen: state.chosen,
      outOfList: `Não é truque de ${listName}: escolha um da lista.`,
    }),
    ...state,
    needsChange: findInvalidSubclassCantrip(cls, entry.classChoices, entry.level) !== null,
    noun: 'truque',
    patch: next => ({ to: 'subclass', primary, classId: entry.classId, extras: { ...entry.classChoices.subclassExtras, cantrip: next[0] } }),
  })
}

/** "o truque escolhido", "os truques escolhidos": o que a troca da classe do talento apaga. */
function featLosses(selections: FeatSelections, spellLevel: number): string[] {
  const cantrips = selections.cantrips?.length ?? 0
  const spells = selections.spells?.length ?? 0
  return [
    ...(cantrips === 0 ? [] : [cantrips === 1 ? 'o truque escolhido' : 'os truques escolhidos']),
    ...(spells === 0 ? [] : [spells === 1 ? `a magia de ${spellLevel}º nível escolhida` : `as magias de ${spellLevel}º nível escolhidas`]),
  ]
}

/** As magias de um talento (o Iniciado em Magia, PHB p. 170): a classe, os truques e a magia. */
function featSource(context: SpellContext, slot: FeatChoiceSlot): SpellSource | null {
  const choice = slot.choices.spellChoice
  if (!choice) return null
  const { feat, selections } = slot
  const picks = getFeatSpellPicks(choice, selections)
  const save = (patch: Partial<FeatSelections>): SpellPatch => ({ to: 'feat', featId: feat.id, selections: patch })
  const className = (id: string) => getClass(id)?.name ?? id
  const ability = (id: string) => {
    const score = getFeatSpellcastingAbility(id as SpellClass)
    return score ? ABILITY_LABELS[score].long : null
  }
  const classOptions: SpellOption[] = choice.classes.map(id => ({
    value: id,
    name: className(id),
    line: ability(id) ? `Conjura com ${ability(id)}` : undefined,
    checked: picks.spellClass === id,
    suggested: false,
    badge: null,
    spellId: null,
  }))
  const groups = [
    makeGroup({
      key: `feat:${feat.id}:class`,
      title: 'Classe das magias',
      label: `Classe das magias de ${feat.name}`,
      description: 'A lista de onde vêm os truques e a magia, e o atributo com que você os conjura.',
      help: context.help ? 'O livro não sugere a classe: a escolha é sua.' : null,
      options: classOptions,
      chosen: picks.spellClass ? [picks.spellClass] : [],
      counter: { chosen: picks.spellClass ? 1 : 0, total: 1 },
      limit: 1,
      noun: 'classe',
      patch: next => save({ spellClass: next[0], cantrips: [], spells: [] }),
      ask: next => {
        const losses = featLosses(selections, choice.spellLevel)
        return picks.spellClass && next !== picks.spellClass && losses.length > 0
          ? describeChoiceChange(className(picks.spellClass), className(next), losses)
          : null
      },
    }),
  ]
  const spellClass = picks.spellClass
  if (spellClass) {
    const of = className(spellClass)
    const cantrips = [...new Set(selections.cantrips ?? [])]
    const spells = [...new Set(selections.spells ?? [])]
    const beyond = 'Passa do que o talento dá: não entra na ficha.'
    groups.push(
      makeGroup({
        key: `feat:${feat.id}:cantrips`,
        title: 'Truques',
        label: `Truques de ${feat.name}`,
        description: `${choice.cantrips === 1 ? 'Um truque' : `${choice.cantrips} truques`} da lista de ${of}.`,
        help: context.help ? 'O livro não sugere os truques do talento: a escolha é sua.' : null,
        options: listOptions({
          list: getFeatSpellOptions(spellClass, 0),
          chosen: cantrips,
          repeatNotes: getRepeatedSpellNotes(context.repeated, `feat:${feat.id}`),
          invalid: spell => (picks.cantrips.includes(spell.id) ? null : beyond),
          outOfList: `Não é truque de ${of}: desmarque para trocar.`,
        }),
        chosen: cantrips,
        counter: { chosen: picks.cantrips.length, total: choice.cantrips },
        limit: choice.cantrips,
        noun: 'truque',
        patch: next => save({ cantrips: next }),
      }),
      makeGroup({
        key: `feat:${feat.id}:spells`,
        title: `Magia de ${choice.spellLevel}º nível`,
        label: `Magia de ${choice.spellLevel}º nível de ${feat.name}`,
        description: `Da lista de ${of}. Você a conjura no menor nível possível, uma vez por descanso longo (PHB p. 170).`,
        help: context.help ? 'O livro não sugere a magia do talento: a escolha é sua.' : null,
        options: listOptions({
          list: getFeatSpellOptions(spellClass, choice.spellLevel),
          chosen: spells,
          invalid: spell => (picks.spells.includes(spell.id) ? null : beyond),
          outOfList: `Não é magia de ${choice.spellLevel}º nível de ${of}: desmarque para trocar.`,
        }),
        chosen: spells,
        counter: { chosen: picks.spells.length, total: choice.spells },
        limit: choice.spells,
        noun: 'magia',
        patch: next => save({ spells: next }),
      }),
    )
  }
  return {
    key: `feat:${feat.id}`,
    title: `${feat.name} (talento)`,
    facts: spellClass && ability(spellClass) ? [{ label: 'Conjura com', value: `${ability(spellClass)} (${className(spellClass)})` }] : [],
    classNotes: [],
    warnings: [],
    groups,
    owns: source => source.key === `feat:${feat.id}`,
  }
}

/** Os talentos que ensinam magias, na ordem da ficha: o da raça e os dos incrementos. */
export function featSources(context: SpellContext): SpellSource[] {
  return getFeatChoiceSlots(context.draft).flatMap(slot => featSource(context, slot) ?? [])
}
