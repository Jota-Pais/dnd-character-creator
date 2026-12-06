import type { AsiChoice, CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import { ABILITY_LABELS, ALL_ABILITY_SCORES } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getAsiBonuses, getRacialBonuses, getReachedAsiLevels, getRepeatedFeatRule } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { getFeat } from '@rpg/rules/systems/dnd5e/utils/featUtils'
import { allClassEntries } from '@rpg/rules/systems/dnd5e/utils/multiclassUtils'
import { getAllChoices, getRace, getSubrace } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import { describeChoiceCounter, type ChoiceCounter } from '../../../../../../core/ui/choice/choiceCounter'
import type { StepOption } from '../../../../../../core/ui/creator/stepOption'
import { countFeatPicks, getChosenFeat, getFeatOptions, type AbilityPicksView, type ChosenFeatView, type FeatHolder } from './featView'

const abilityName = (ability: AbilityScore) => ABILITY_LABELS[ability].long

/** O que o incremento dá: +2 num atributo, +1 em dois, ou um talento no lugar (p. 167). */
export type AsiMode = 'plus2' | 'split' | 'feat'

/** Onde o espaço grava: o talento da raça (o humano variante) ou um incremento de uma classe. */
export type SlotOwner = { kind: 'race' } | { kind: 'class'; classId: string; primary: boolean; index: number }

/** O que um modo do espaço mostra: o contador, o escolhido e se há o que trocar. */
export interface ModePart {
  counter: ChoiceCounter
  needsChange: boolean
  summary?: string
}

export interface PicksPart extends ModePart {
  picks: AbilityPicksView
}

export interface FeatPart extends ModePart {
  options: StepOption[]
  chosen: ChosenFeatView | null
  /** O talento marcado que um espaço anterior já tinha: a frase com o que trocar. */
  repeated: string | null
}

export interface ImprovementSlotView {
  key: string
  owner: SlotOwner
  /** O que vem em cima do título: "4º nível", "4º nível de Guerreiro", "Humano (Variante)". */
  meta: string
  title: string
  /** O que a ficha guarda no incremento; null no espaço vazio e no talento da raça, que mora em outro campo. */
  choice: AsiChoice | null
  /** O modo que a ficha guarda; null no espaço vazio e no incremento ainda sem atributo (a tela decide). */
  savedMode: AsiMode | null
  /** O modo da tela sem outra escolha: o guardado, o +2 no incremento sem atributo, o talento na raça. */
  defaultMode: AsiMode | null
  /** O +2 e o +1 em dois; null no talento da raça, que não os tem. */
  asi: { plus2: PicksPart; split: PicksPart } | null
  feat: FeatPart
}

export interface ImprovementsView {
  slots: ImprovementSlotView[]
  /** O primeiro espaço que falta, no modo da tela sem outra escolha: o "Resolver agora" vai a ele. */
  firstPending: string | null
}

/** Nada escolhido: o espaço vazio pede uma escolha. */
const EMPTY_PART: ModePart = { counter: { chosen: 0, total: 1 }, needsChange: false }

/** O que o modo do espaço mostra. */
export function getModePart(slot: ImprovementSlotView, mode: AsiMode | null): ModePart {
  if (mode === 'feat') return slot.feat
  if (mode && slot.asi) return slot.asi[mode]
  return EMPTY_PART
}

export function isPartPending(part: ModePart): boolean {
  return describeChoiceCounter(part.counter, part.needsChange).state !== 'done'
}

/** O modo que os dados dizem: [a, a] é o +2, um ou dois atributos diferentes, o +1 em dois. */
function savedModeOf(choice: AsiChoice | undefined): AsiMode | null {
  if (!choice) return null
  if (choice.kind === 'feat') return 'feat'
  const [first, second] = choice.abilities
  if (choice.abilities.length === 2 && first === second) return 'plus2'
  return choice.abilities.length > 0 ? 'split' : null
}

/** Um incremento alcançado, na ordem da ficha (a classe inicial primeiro). */
interface ReachedSlot {
  owner: Extract<SlotOwner, { kind: 'class' }>
  /** "4º nível", com a classe na multiclasse: "4º nível de Guerreiro". */
  label: string
  choice: AsiChoice | undefined
}

function getReachedSlots(draft: CharacterDraft): ReachedSlot[] {
  const entries = allClassEntries(draft)
  return entries.flatMap((entry, position) => {
    const of = entries.length > 1 ? ` de ${getClass(entry.classId)?.name ?? entry.classId}` : ''
    return getReachedAsiLevels(entry.classId, entry.level).map((level, index) => ({
      owner: { kind: 'class' as const, classId: entry.classId, primary: position === 0, index },
      label: `${level}º nível${of}`,
      // O arquivo de antes pode ter um buraco (null) no meio da lista.
      choice: entry.asiChoices?.[index] ?? undefined,
    }))
  })
}

/** O talento da raça (o humano variante, p. 31): o nome da raça, quando ela dá um. */
function raceFeatLabel(draft: CharacterDraft): string | null {
  const race = draft.race ? getRace(draft.race) : undefined
  if (!race) return null
  const subrace = draft.subrace ? (getSubrace(race, draft.subrace) ?? null) : null
  return getAllChoices(race, subrace).some(choice => choice.kind === 'feat') ? (subrace?.name ?? race.name) : null
}

/**
 * Quanto cada atributo ainda sobe sem passar de 20 com os incrementos (o livro: "você não pode elevar
 * um valor de habilidade acima de 20 com essa característica"), contando os outros espaços. O teto é o
 * do motor (`getFinalAbilityScores`): 20, ou o valor com a raça, se já passou.
 */
function roomWithout(draft: CharacterDraft, others: readonly (AsiChoice | undefined)[]): Record<AbilityScore, number> {
  const racial = getRacialBonuses(draft)
  const bonuses = getAsiBonuses(others.filter((choice): choice is AsiChoice => !!choice))
  const room = {} as Record<AbilityScore, number>
  for (const ability of ALL_ABILITY_SCORES) {
    const withRace = (draft.abilityScores[ability] ?? 10) + racial[ability]
    room[ability] = Math.max(20, withRace) - withRace - bonuses[ability]
  }
  return room
}

function abilityItems(room: Record<AbilityScore, number>, add: number, checked: (ability: AbilityScore) => boolean) {
  return ALL_ABILITY_SCORES.map(ability => {
    const isChecked = checked(ability)
    const over = room[ability] < add
    return {
      value: ability,
      name: abilityName(ability),
      checked: isChecked,
      disabled: over && !isChecked,
      reason: over ? (isChecked ? `Com o +${add} passa de 20: troque por outro atributo.` : `Com +${add} passaria de 20, o máximo do incremento.`) : undefined,
    }
  })
}

function plus2Part(choice: AsiChoice | undefined, room: Record<AbilityScore, number>): PicksPart {
  const picked = savedModeOf(choice) === 'plus2' && choice?.kind === 'asi' ? choice.abilities[0] : undefined
  const counter = { chosen: picked ? 1 : 0, total: 1 }
  return {
    counter,
    needsChange: !!picked && room[picked] < 2,
    summary: picked ? `+2 em ${abilityName(picked)}` : undefined,
    picks: {
      kind: 'radio',
      label: 'Atributo que ganha +2',
      description: 'Um atributo ganha +2, sem passar de 20.',
      counter,
      items: abilityItems(room, 2, ability => ability === picked),
    },
  }
}

function splitPart(choice: AsiChoice | undefined, room: Record<AbilityScore, number>): PicksPart {
  const chosen = savedModeOf(choice) === 'split' && choice?.kind === 'asi' ? [...new Set(choice.abilities)] : []
  const counter = { chosen: chosen.length, total: 2 }
  return {
    counter,
    needsChange: chosen.some(ability => room[ability] < 1),
    summary: chosen.length > 0 ? joinPt(chosen.map(ability => `+1 em ${abilityName(ability)}`)) : undefined,
    picks: {
      kind: 'checkbox',
      label: 'Atributos que ganham +1',
      description: 'Dois atributos diferentes ganham +1 cada, sem passar de 20.',
      counter,
      limitReason: 'Já são 2: desmarque um para trocar.',
      items: abilityItems(room, 1, ability => chosen.includes(ability)),
    },
  }
}

/**
 * O talento de um espaço: a lista, o marcado e o que ele pede. `prefix` vem antes do nome no resumo:
 * "Talento: " no incremento; nada no talento da raça, cujo título já é "Talento".
 */
function featPart(
  prefix: string,
  draft: CharacterDraft,
  featId: string | undefined,
  increase: AbilityScore | undefined,
  room: Record<AbilityScore, number> | null,
  others: readonly FeatHolder[],
  earlier: readonly FeatHolder[],
): FeatPart {
  const feat = featId ? getFeat(featId) : undefined
  const chosen = feat ? getChosenFeat(draft, feat, increase, room) : null
  const holder = feat ? earlier.find(other => other.featId === feat.id) : undefined
  const validIncrease = feat && increase && feat.abilityIncrease?.includes(increase) ? increase : undefined
  const increaseOver = !!chosen?.increase?.items.some(item => item.checked && item.reason !== undefined)
  const choiceIssue = !!chosen?.choices.some(choice => choice.needsChange || choice.counter.chosen > choice.counter.total)
  return {
    counter: countFeatPicks(chosen),
    needsChange: !!holder || increaseOver || choiceIssue,
    summary: feat ? `${prefix}${feat.name}${validIncrease ? `, +1 em ${abilityName(validIncrease)}` : ''}` : undefined,
    options: getFeatOptions(feat?.id ?? null, others),
    chosen,
    repeated: holder && feat ? `Este talento já está na ficha, ${holder.where}: ${getRepeatedFeatRule(feat.id)}. Troque por outro.` : null,
  }
}

/**
 * A seção Aprimoramentos da etapa Atributos (arquitetura, etapa 5; fluxos F3, passo 2): o talento do
 * humano variante e cada Incremento no Valor de Habilidade alcançado, de cada classe, com o +2, o +1
 * em dois ou o talento. null quando não há nenhum: a seção não aparece.
 */
export function getImprovementsView(draft: CharacterDraft): ImprovementsView | null {
  const raceLabel = raceFeatLabel(draft)
  const reached = getReachedSlots(draft)
  if (!raceLabel && reached.length === 0) return null

  // Quem tem cada talento, na ordem da ficha: a raça, depois os incrementos (p. 167: só uma vez).
  const raceFeat = raceLabel ? draft.raceChoices.feat : undefined
  const holders: (FeatHolder | null)[] = [
    raceFeat ? { featId: raceFeat, where: 'no talento da raça' } : null,
    ...reached.map(slot => (slot.choice?.kind === 'feat' && slot.choice.featId ? { featId: slot.choice.featId, where: `no Incremento do ${slot.label}` } : null)),
  ]
  const othersThan = (position: number) => holders.filter((holder, i): holder is FeatHolder => i !== position && holder !== null)
  const before = (position: number) => holders.slice(0, position).filter((holder): holder is FeatHolder => holder !== null)

  const slots: ImprovementSlotView[] = []
  if (raceLabel) {
    slots.push({
      key: 'race-feat',
      owner: { kind: 'race' },
      meta: raceLabel,
      title: 'Talento',
      choice: null,
      savedMode: 'feat',
      defaultMode: 'feat',
      asi: null,
      feat: featPart('', draft, raceFeat, draft.raceChoices.featAbility, null, othersThan(0), []),
    })
  }
  reached.forEach((slot, i) => {
    const position = i + 1
    const room = roomWithout(draft, reached.filter((_, j) => j !== i).map(other => other.choice))
    const savedMode = savedModeOf(slot.choice)
    const featChoice = slot.choice?.kind === 'feat' ? slot.choice : undefined
    slots.push({
      key: `asi:${slot.owner.classId}:${slot.owner.index}`,
      owner: slot.owner,
      meta: slot.label,
      title: 'Incremento no Valor de Habilidade',
      choice: slot.choice ?? null,
      savedMode,
      defaultMode: savedMode ?? (slot.choice?.kind === 'asi' ? 'plus2' : null),
      asi: { plus2: plus2Part(slot.choice, room), split: splitPart(slot.choice, room) },
      feat: featPart('Talento: ', draft, featChoice?.featId || undefined, featChoice?.abilities?.[0], room, othersThan(position), before(position)),
    })
  })
  const firstPending = slots.find(slot => isPartPending(getModePart(slot, slot.defaultMode)))?.key ?? null
  return { slots, firstPending }
}
