import type { PlayResult, PlayState } from '../types/playState'

/**
 * Os Favoritos do jogo (C6 do redesenho Grimório, 2026-12-07): as linhas que o jogador fixa com a ★
 * para tê-las no topo da aba Ações — uma jogada do guia de rolagens (teste, resistência, perícia,
 * iniciativa, ataque), uma ação da ficha ou uma magia do grimório. Moram no estado de jogo da ficha
 * (`PlayState.favorites`), na ordem em que foram fixadas, e sincronizam com ele.
 *
 * Fixar é preferência do jogador, não regra: não muda número nenhum e fica fora do desfazer, como o
 * histórico de rolagens. O que a ficha deixou de ter (a magia trocada no criador) só não aparece na
 * lista, e volta se a ficha voltar a ter: o id fica.
 */

/** O que uma linha fixada aponta. */
export type FavoriteTarget =
  /** Uma entrada do guia de rolagens (`RollGuideEntry.id`: 'skill:stealth', 'attack:…', 'initiative'). */
  | { kind: 'roll'; entryId: string }
  /** Uma ação da ficha (`SheetAction.id`, de `PlaySheet.actions`). */
  | { kind: 'action'; actionId: string }
  /** Uma magia de uma conjuração do grimório (`casterKey`: 'class:wizard', 'feat:iniciado-em-magia'…). */
  | { kind: 'spell'; casterKey: string; spellId: string }

/** No máximo tantos favoritos por ficha: guarda contra dado estragado, longe do uso de verdade. */
export const FAVORITES_LIMIT = 60

/** O id mais longo aceito (os de verdade têm poucas dezenas de caracteres). */
const FAVORITE_ID_MAX_LENGTH = 200

/** O id da jogada do guia de rolagens. */
export const rollFavoriteId = (entryId: string) => `roll:${entryId}`

/** O id da ação da ficha. */
export const actionFavoriteId = (actionId: string) => `action:${actionId}`

/** O id da magia de uma conjuração do grimório (a mesma magia em duas conjurações são duas linhas). */
export const spellFavoriteId = (casterKey: string, spellId: string) => `spell:${casterKey}/${spellId}`

/** O id de um alvo (o inverso de `parseFavoriteId`). */
export function favoriteId(target: FavoriteTarget): string {
  switch (target.kind) {
    case 'roll': return rollFavoriteId(target.entryId)
    case 'action': return actionFavoriteId(target.actionId)
    case 'spell': return spellFavoriteId(target.casterKey, target.spellId)
  }
}

/** O que o id aponta, ou null se ele não for de nenhum dos três tipos. */
export function parseFavoriteId(id: string): FavoriteTarget | null {
  if (id.length === 0 || id.length > FAVORITE_ID_MAX_LENGTH) return null
  const colon = id.indexOf(':')
  if (colon < 0) return null
  const kind = id.slice(0, colon)
  const rest = id.slice(colon + 1)
  if (!rest) return null
  if (kind === 'roll') return { kind, entryId: rest }
  if (kind === 'action') return { kind, actionId: rest }
  if (kind === 'spell') {
    // A conjuração tem ":" ("class:wizard"); a magia não tem "/": a última barra separa as duas.
    const slash = rest.lastIndexOf('/')
    const casterKey = rest.slice(0, slash)
    const spellId = rest.slice(slash + 1)
    return slash > 0 && spellId ? { kind, casterKey, spellId } : null
  }
  return null
}

/** A linha está fixada? */
export function isFavorite(state: Pick<PlayState, 'favorites'>, id: string): boolean {
  return state.favorites.includes(id)
}

/**
 * Fixa a linha nos Favoritos, no fim da lista, ou a tira se já estiver lá. Id que não aponta nada
 * conhecido não muda o estado; com a lista cheia (`FAVORITES_LIMIT`), recusa com o motivo.
 */
export function toggleFavorite(state: PlayState, id: string): PlayResult {
  if (parseFavoriteId(id) === null) return { state, notices: [] }
  if (state.favorites.includes(id)) {
    return { state: { ...state, favorites: state.favorites.filter(f => f !== id) }, notices: [] }
  }
  if (state.favorites.length >= FAVORITES_LIMIT) {
    return {
      state,
      notices: [{ kind: 'refused', text: `Os favoritos chegaram ao limite de ${FAVORITES_LIMIT}: tire um para fixar outro.` }],
    }
  }
  return { state: { ...state, favorites: [...state.favorites, id] }, notices: [] }
}

/** Os favoritos de um estado lido do aparelho ou do servidor: ids válidos, sem repetição, até o limite. */
export function sanitizeFavorites(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const ids = raw.filter((id): id is string => typeof id === 'string' && parseFavoriteId(id) !== null)
  return [...new Set(ids)].slice(0, FAVORITES_LIMIT)
}
