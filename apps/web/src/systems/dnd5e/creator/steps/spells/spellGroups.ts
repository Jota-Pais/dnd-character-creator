import type { CharacterDraft, FeatSelections, RaceChoiceSelections } from '@rpg/rules/systems/dnd5e/types/character'
import type { SubclassChoiceSelections } from '@rpg/rules/systems/dnd5e/types/class'
import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import type { Spell, SpellChoices } from '@rpg/rules/systems/dnd5e/types/spell'
import { getSpell, type RepeatedSpell } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import type { ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import type { ChangeQuestion } from '../../../../../core/ui/creator/changeQuestion'
import type { StepOption } from '../../../../../core/ui/creator/stepOption'
import { describeSpellOptionLine, summarizeSpell } from './spellText'

/** O selo da sugestão da Construção Rápida, com a Ajuda ligada. */
export const SUGGESTION_BADGE = 'Sugestão do livro'

/** A partir de quantas opções a lista leva a busca: os truques de bardo (11) cabem sem ela. */
const SEARCH_FROM = 13

/** O que a etapa lê da ficha para montar os grupos. */
export interface SpellContext {
  draft: CharacterDraft
  help: boolean
  /** Os atributos finais (raça + aprimoramentos): a conjuração usa sempre estes. */
  scores: Record<AbilityScore, number>
  /** As magias repetidas da ficha inteira (aviso, nunca pendência). */
  repeated: RepeatedSpell[]
}

/** Uma opção da etapa: a magia (com o "Ler") ou a classe do talento. */
export interface SpellOption extends StepOption {
  suggested: boolean
  /** "Sugestão do livro", com a Ajuda ligada; null sem ela. */
  badge: string | null
  /** A magia que o "Ler" abre; null na opção que não é magia (a classe do Iniciado em Magia). */
  spellId: string | null
}

/** A gravação de uma escolha, no campo da fonte dela no draft (a etapa nova não muda o formato). */
export type SpellPatch =
  | { to: 'class'; primary: boolean; classId: string; choices: Partial<SpellChoices> }
  | { to: 'subclass'; primary: boolean; classId: string; extras: SubclassChoiceSelections }
  | { to: 'race'; choices: Partial<RaceChoiceSelections> }
  | { to: 'feat'; featId: string; selections: Partial<FeatSelections> }

export interface SpellGroup {
  key: string
  /** O nome da seção ("Truques", "Magias preparadas"). */
  title: string
  /** O que vem em cima do título, em maiúsculas pequenas: de quem é a escolha dentro da seção da classe ("Domínio da Natureza"). */
  meta: string | null
  /** O nome do grupo para o leitor de tela, com a fonte ("Truques de Mago"). */
  label: string
  description: string | null
  /** A faixa da Ajuda ligada; null com ela desligada. */
  help: string | null
  kind: 'radio' | 'checkbox'
  options: SpellOption[]
  /** As escolhidas que contam: o que o toque recebe. */
  chosen: string[]
  /** O estado, igual ao que o motor cobra (`creatorSteps`). */
  counter: ChoiceCounter
  /** Até quantas o toque marca: nas preparadas, o máximo, enquanto o estado só pede a primeira. */
  limit: number
  /** Cheia, com uma marcada que não vale (a magia fora da escola, além das escolhas livres). */
  needsChange: boolean
  /** A de 1 troca a marcada pela tocada. */
  swaps: boolean
  limitReason: string | undefined
  /** O escolhido, embaixo do título da seção fechada. */
  summary: string | undefined
  /**
   * A seção fica aberta: nas preparadas, a primeira já completa a escolha para o motor, e a seção
   * que fechasse nela esconderia as outras que a pessoa ainda pode preparar.
   */
  open: boolean
  /** A lista longa leva a busca. */
  search: boolean
  patch: (next: string[]) => SpellPatch
  /** A troca da marcada apaga o que dependia dela: a pergunta, ou null. */
  ask?: (next: string) => ChangeQuestion | null
}

/** Uma linha do que vem pronto, no `GainList` da seção: o valor, ou uma linha por magia. */
export interface SpellFact {
  label: string
  value: string | readonly string[]
}

/** Uma fonte de magias numa seção: o fixo em texto, os avisos e as escolhas. */
export interface SpellSource {
  key: string
  title: string
  /** O que vem pronto, em texto ("Conjura com", "Já conhece"). */
  facts: SpellFact[]
  /** O que vem pronto e se troca em outra etapa (os Segredos Mágicos, na etapa Classe). */
  classNotes: string[]
  /** O que passou do limite e a magia repetida: avisos, que a etapa não apaga. */
  warnings: { title: string; text: string }[]
  groups: SpellGroup[]
  /** A fonte do motor (`getSpellSources`) é desta seção: o aviso da repetida vai à primeira que a tem. */
  owns: (source: { key: string; classId: string | null }) => boolean
}

export const spellsOf = (ids: readonly string[]): Spell[] => ids.map(getSpell).filter((spell): spell is Spell => spell !== undefined)
export const spellNames = (ids: readonly string[]): string => joinPt(spellsOf(ids).map(spell => spell.name))

/**
 * "Elfo Negro (Drow)" vira "Elfo Negro, Drow": o nome vai entre parênteses no título e na lista, como
 * na etapa Perícias e idiomas.
 */
export const plainName = (name: string): string => name.replace(/^(.+) \((.+)\)$/, '$1, $2')

/** "também em Feiticeiro" vira o aviso da opção: "Também em Feiticeiro." */
const sentence = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}.`

export function spellOption(spell: Spell, checked: boolean, extra: { disabled?: boolean; reason?: string; suggested?: boolean } = {}): SpellOption {
  const suggested = extra.suggested ?? false
  return {
    value: spell.id,
    name: spell.name,
    line: describeSpellOptionLine(spell),
    note: summarizeSpell(spell),
    checked,
    disabled: extra.disabled || undefined,
    reason: extra.reason,
    suggested,
    badge: suggested ? SUGGESTION_BADGE : null,
    spellId: spell.id,
  }
}

export interface ListInput {
  /** As magias da lista, na ordem do livro: o nível e o nome. */
  list: readonly Spell[]
  chosen: readonly string[]
  /** As que a Ajuda sugere; vazia sem ela. Vêm primeiro, em destaque. */
  suggested?: readonly string[]
  /** O aviso de uma marcada repetida em outra fonte, por magia (`getSpellCardNotes`). */
  repeatNotes?: Record<string, string>
  /** Por que uma livre não entra (a escola fora da restrição); null quando entra. */
  blocked?: (spell: Spell) => string | null
  /** Por que uma marcada não vale (fora da escola, além das escolhas livres); null quando vale. */
  invalid?: (spell: Spell) => string | null
  /** O aviso da marcada que não é da lista (a ficha importada). */
  outOfList: string
}

/**
 * A marcada que não é magia do livro (o texto livre do criador antigo no truque do Domínio da
 * Natureza): fica marcada, com o motivo, para a pessoa trocar por uma da lista.
 */
function unknownOption(id: string): SpellOption {
  return { value: id, name: id, checked: true, reason: 'Não é uma magia do livro: escolha uma da lista.', suggested: false, badge: null, spellId: null }
}

/** As opções de uma lista de magias: a marcada fora da lista no topo, as sugeridas, e o resto na ordem do livro. */
export function listOptions({ list, chosen, suggested = [], repeatNotes = {}, blocked, invalid, outOfList }: ListInput): SpellOption[] {
  const inList = new Set(list.map(spell => spell.id))
  const strays = chosen.filter(id => !inList.has(id)).map(id => {
    const spell = getSpell(id)
    return spell ? spellOption(spell, true, { reason: outOfList }) : unknownOption(id)
  })
  const options = list.map(spell => {
    const checked = chosen.includes(spell.id)
    const block = checked ? null : blocked?.(spell) ?? null
    const note = repeatNotes[spell.id]
    const warning = checked ? invalid?.(spell) ?? (note ? sentence(note) : null) : null
    return spellOption(spell, checked, { disabled: block !== null, reason: block ?? warning ?? undefined, suggested: suggested.includes(spell.id) })
  })
  const ordered = suggested.length > 0 ? [...options.filter(option => option.suggested), ...options.filter(option => !option.suggested)] : options
  return [...strays, ...ordered]
}

type Noun = 'truque' | 'magia' | 'classe'

/** O motivo das livres bloqueadas na escolha cheia: "Já são 3: desmarque um para trocar." */
function describeLimit(limit: number, chosen: number, noun: Noun): string {
  const one = noun === 'truque' ? 'um' : 'uma'
  if (chosen > limit) return `O máximo é ${limit}: desmarque ${chosen - limit} antes de marcar ${noun === 'truque' ? 'outro' : 'outra'}.`
  return limit === 1 ? `Só cabe ${one}: desmarque para trocar.` : `Já são ${limit}: desmarque ${one} para trocar.`
}

export interface GroupInput {
  key: string
  title: string
  meta?: string | null
  label: string
  description?: string | null
  help?: string | null
  options: SpellOption[]
  chosen: readonly string[]
  counter: ChoiceCounter
  limit: number
  noun: Noun
  needsChange?: boolean
  open?: boolean
  patch: (next: string[]) => SpellPatch
  ask?: (next: string) => ChangeQuestion | null
}

/** O grupo pronto: o rádio da escolha de 1, o motivo do limite, o escolhido da seção fechada e a busca da lista longa. */
export function makeGroup(input: GroupInput): SpellGroup {
  const chosen = [...input.chosen]
  const swaps = input.limit === 1 && chosen.length <= 1
  const kind = swaps ? 'radio' : 'checkbox'
  const checkedNames = input.options.filter(option => option.checked).map(option => option.name)
  return {
    key: input.key,
    title: input.title,
    meta: input.meta ?? null,
    label: input.label,
    description: input.description ?? null,
    help: input.help ?? null,
    kind,
    options: input.options,
    chosen,
    counter: input.counter,
    limit: input.limit,
    needsChange: input.needsChange ?? false,
    swaps,
    limitReason: kind === 'checkbox' ? describeLimit(input.limit, chosen.length, input.noun) : undefined,
    summary: checkedNames.length > 0 ? joinPt(checkedNames) : undefined,
    open: input.open ?? false,
    search: input.options.length >= SEARCH_FROM,
    patch: input.patch,
    ask: input.ask,
  }
}
