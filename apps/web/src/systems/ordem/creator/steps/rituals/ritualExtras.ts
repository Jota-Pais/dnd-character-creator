import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemElement, OrdemRitual } from '@rpg/rules/systems/ordem/types/ritual'
import { getGrantedRituals, getReachedTrilhaFeaturesWithSource, hasFavoredRitualPower } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { getGrantedRitualElement, getRitualById, getRitualSlotsCount } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { grantedSlotKey, getTrilhaGrants } from './ritualHolders'
import { UNKNOWN_RITUAL, elementChoice, toOption, type ElementChoiceView, type RitualOption, type SlotContext } from './ritualSlots'
import { RITUALS_BY_CIRCLE, ritualElements, summarizeRitual } from './ritualText'

/** Um ritual que a trilha ensina: texto, e o elemento à escolha no de mais de um. */
export interface GrantView {
  ritual: OrdemRitual
  elements: OrdemElement[]
  cost: string
  /** Quem ensina: "Lâmina Maldita (Trilha Lâmina Paranormal)". */
  source: string
  summary: string
  /** O elemento do Amaldiçoar Arma, que o motor não cobra (`granted:<id>`). */
  element: ElementChoiceView | null
}

export interface GrantsView {
  items: GrantView[]
  /** O ritual da trilha que não aparece, e por quê. */
  notes: string[]
}

/** Os rituais da trilha (Lâmina Maldita, os do Medo no NEX 99%). */
export function getGrantsView(ctx: SlotContext): GrantsView | null {
  const { draft } = ctx
  const items = getTrilhaGrants(draft).map(({ ritual, feature, source }): GrantView => {
    const chosen = ritual.elements.length > 1 ? getGrantedRitualElement(ritual, draft.ritualElementChoices) ?? null : null
    return {
      ritual,
      elements: ritualElements(ritual, chosen),
      cost: ctx.numbers.cost(ritual, chosen),
      source: `${feature} (${source})`,
      summary: summarizeRitual(ritual),
      element: ritual.elements.length > 1 ? elementChoice(ctx, grantedSlotKey(ritual.id), ritual, chosen) : null,
    }
  })
  const notes = getHiddenGrantNotes(draft)
  return items.length > 0 || notes.length > 0 ? { items, notes } : null
}

/**
 * O ritual da trilha que o motor esconde porque está entre as escolhas do Ocultista
 * (`getTrilhaGrantedRituals`): o espaço aberto o tem, ou uma escolha guardada que a ficha não usa mais.
 */
function getHiddenGrantNotes(draft: OrdemCharacterDraft): string[] {
  const open = draft.class === 'occultist' ? getRitualSlotsCount(draft.nex) : 0
  const notes: string[] = []
  for (const { feature } of getReachedTrilhaFeaturesWithSource(draft)) {
    const ritual = feature.grantsRitual ? getRitualById(feature.grantsRitual) : undefined
    if (!ritual) continue
    const index = draft.ritualChoices.indexOf(ritual.id)
    if (index === -1) continue
    const note = index < open
      ? `${feature.name} ensina ${ritual.name}, que já é o seu Ritual ${index + 1}.`
      : `${feature.name} ensina ${ritual.name}, mas ele ficou de fora da ficha: um ritual de Ocultista guardado de antes o esconde.`
    if (!notes.includes(note)) notes.push(note)
  }
  return notes
}

export interface FavoriteView {
  /** O que o poder faz, pelo texto dele. */
  description: string
  options: RitualOption[]
  chosen: string | null
  summary: string | null
  /** Sem ritual conhecido ainda. */
  empty: string | null
}

/** O Ritual Predileto: um dos rituais que a ficha conhece, com o custo −1 PE. */
export function getFavoriteView(ctx: SlotContext): FavoriteView | null {
  const { draft } = ctx
  if (!hasFavoredRitualPower(draft)) return null
  const known = new Set<string>()
  if (draft.class === 'occultist') {
    for (const id of draft.ritualChoices.slice(0, getRitualSlotsCount(draft.nex))) if (id && getRitualById(id)) known.add(id)
  }
  for (const granted of getGrantedRituals(draft)) known.add(granted.ritual.id)
  const chosen = draft.favoriteRitual
  const spec = { key: 'favorite', id: chosen, element: null }
  // O predileto escolhe entre os que a ficha já conhece: o "já conhecido" dos espaços não vale aqui.
  const options: RitualOption[] = RITUALS_BY_CIRCLE
    .filter(ritual => known.has(ritual.id))
    .map(ritual => ({ ...toOption(ctx, spec, ritual), disabled: false, reason: undefined }))
  const stale = chosen && !known.has(chosen) ? getRitualById(chosen) : undefined
  if (stale) options.unshift({ ...toOption(ctx, spec, stale), reason: 'Você não conhece mais este ritual: escolha outro.' })
  else if (chosen && !known.has(chosen)) {
    options.unshift({ value: chosen, name: chosen, checked: true, ritual: null, elements: [], cost: null, dt: null, reason: UNKNOWN_RITUAL })
  }
  return {
    description: getPower('favored-ritual')?.description ?? '',
    options,
    chosen,
    summary: chosen ? (getRitualById(chosen)?.name ?? chosen) : null,
    empty: known.size === 0 ? 'Escolha primeiro os rituais: o predileto é um dos que você conhece.' : null,
  }
}
