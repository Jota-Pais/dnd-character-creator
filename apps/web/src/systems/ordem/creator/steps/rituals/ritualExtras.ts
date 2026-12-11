import type { OrdemElement, OrdemRitual } from '@rpg/rules/systems/ordem/types/ritual'
import { getInvalidFavoriteRitual, getKnownRitualIds, getTrilhaRitualGrants, hasFavoredRitualPower } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { getGrantedRitualElement, getRitualById } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { grantedSlotKey, getTrilhaGrants } from './ritualHolders'
import { UNKNOWN_RITUAL, elementChoice, toOption, type ElementChoiceView, type RitualOption, type SlotContext } from './ritualSlots'
import { RITUALS_BY_CIRCLE, ritualElements, summarizeRitual } from './ritualText'

/** Um ritual que a trilha ensina: texto, e o elemento à escolha no de mais de um. */
export interface GrantView {
  /** O alvo do "Resolver agora": "granted:amaldicoar-arma". */
  key: string
  ritual: OrdemRitual
  elements: OrdemElement[]
  cost: string
  /** Quem ensina: "Lâmina Maldita (Trilha Lâmina Paranormal)". */
  source: string
  summary: string
  /** O elemento do Amaldiçoar Arma (`granted:<id>`), que o motor cobra da lista do ritual (p. 124). */
  element: ElementChoiceView | null
  /** O motor cobra o elemento: falta, ou o marcado o ritual não tem (M18). */
  pending: boolean
}

export interface GrantsView {
  items: GrantView[]
  /** O ritual da trilha que a ficha já conhece por outra fonte, e o que a trilha faz no lugar. */
  notes: string[]
}

/** Os rituais da trilha (Lâmina Maldita, os do Medo no NEX 99%). */
export function getGrantsView(ctx: SlotContext): GrantsView | null {
  const { draft } = ctx
  const items = getTrilhaGrants(draft).map(({ ritual, feature, source }): GrantView => {
    const multi = ritual.elements.length > 1
    const chosen = multi ? getGrantedRitualElement(ritual, draft.ritualElementChoices) ?? null : null
    return {
      key: grantedSlotKey(ritual.id),
      ritual,
      elements: ritualElements(ritual, chosen),
      cost: ctx.numbers.cost(ritual, chosen),
      source: `${feature} (${source})`,
      summary: summarizeRitual(ritual),
      element: multi ? elementChoice(ctx, grantedSlotKey(ritual.id), ritual, chosen) : null,
      pending: multi && !(chosen && ritual.elements.includes(chosen)),
    }
  })
  const notes = getKnownGrantNotes(ctx)
  return items.length > 0 || notes.length > 0 ? { items, notes } : null
}

/**
 * O ritual da trilha que a ficha já conhece por outra fonte, em qualquer elemento
 * (`getTrilhaRitualGrants`): a característica não o ensina de novo, e a Lâmina Maldita o deixa mais
 * barato ("Se já o conhece, seu custo é reduzido em –1 PE", p. 35).
 */
function getKnownGrantNotes(ctx: SlotContext): string[] {
  return getTrilhaRitualGrants(ctx.draft)
    .filter(grant => grant.knownElsewhere)
    .map(({ ritual, feature, costReduction }) => {
      const holder = ctx.holders.find(h => h.instance === ritual.id || h.instance.startsWith(`${ritual.id}::`))
      const known = `você já conhece ${ritual.name}${holder ? ` (${holder.label})` : ''}`
      return costReduction > 0
        ? `${feature.name}: ${known}, então o custo dele cai ${costReduction} PE, em vez de você o aprender de novo.`
        : `${feature.name} ensina ${ritual.name}, mas ${known}.`
    })
}

export interface FavoriteView {
  /** O alvo do "Resolver agora". */
  key: 'favorite'
  /** O que o poder faz, pelo texto dele. */
  description: string
  options: RitualOption[]
  chosen: string | null
  summary: string | null
  /** Sem ritual conhecido ainda. */
  empty: string | null
  /** O motor cobra a troca: o predileto marcado que a ficha não conhece (M17). O vazio não é cobrado. */
  pending: boolean
}

/** O Ritual Predileto: um dos rituais que a ficha conhece, com o custo −1 PE. */
export function getFavoriteView(ctx: SlotContext): FavoriteView | null {
  const { draft } = ctx
  if (!hasFavoredRitualPower(draft)) return null
  // Os que a ficha conhece, como o motor os conta ("Escolha um ritual que você conhece", p. 34).
  const known = new Set(getKnownRitualIds(draft))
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
    key: 'favorite',
    description: getPower('favored-ritual')?.description ?? '',
    options,
    chosen,
    summary: chosen ? (getRitualById(chosen)?.name ?? chosen) : null,
    empty: known.size === 0 ? 'Escolha primeiro os rituais: o predileto é um dos que você conhece.' : null,
    pending: getInvalidFavoriteRitual(draft) !== null,
  }
}
