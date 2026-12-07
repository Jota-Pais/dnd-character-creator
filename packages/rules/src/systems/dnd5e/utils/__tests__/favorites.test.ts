import { describe, it, expect } from 'vitest'
import {
  FAVORITES_LIMIT, actionFavoriteId, favoriteId, isFavorite, parseFavoriteId, rollFavoriteId, sanitizeFavorites,
  spellFavoriteId, toggleFavorite,
} from '../favorites'
import { createPlayState, sanitizePlayState } from '../playState'

describe('os ids dos favoritos', () => {
  it('cada tipo de linha tem o seu id, e o id diz de volta o que aponta', () => {
    expect(rollFavoriteId('skill:stealth')).toBe('roll:skill:stealth')
    expect(actionFavoriteId('rage')).toBe('action:rage')
    expect(spellFavoriteId('class:wizard', 'fire-bolt')).toBe('spell:class:wizard/fire-bolt')

    expect(parseFavoriteId('roll:skill:stealth')).toEqual({ kind: 'roll', entryId: 'skill:stealth' })
    expect(parseFavoriteId('roll:initiative')).toEqual({ kind: 'roll', entryId: 'initiative' })
    expect(parseFavoriteId('action:rage')).toEqual({ kind: 'action', actionId: 'rage' })
    // A conjuração leva ":" e às vezes o nome do talento: a última barra separa a magia.
    expect(parseFavoriteId('spell:feat:iniciado-em-magia/cure-wounds'))
      .toEqual({ kind: 'spell', casterKey: 'feat:iniciado-em-magia', spellId: 'cure-wounds' })
  })

  it('favoriteId é o inverso de parseFavoriteId', () => {
    for (const id of ['roll:attack:longsword', 'action:dodge', 'spell:race:tiefling/thaumaturgy']) {
      expect(favoriteId(parseFavoriteId(id)!)).toBe(id)
    }
  })

  it('o que não aponta nada conhecido não é id', () => {
    for (const id of ['', 'roll:', 'action:', 'initiative', 'pin:skill:stealth', 'spell:class:wizard',
      'spell:/fire-bolt', 'spell:class:wizard/', `roll:${'x'.repeat(200)}`]) {
      expect(parseFavoriteId(id), id).toBeNull()
    }
  })
})

describe('toggleFavorite', () => {
  it('fixa no fim da lista e tira de onde estiver, sem mexer no resto do estado', () => {
    const start = createPlayState('k1')
    const a = toggleFavorite(start, 'roll:skill:stealth').state
    const b = toggleFavorite(a, 'action:rage').state
    const c = toggleFavorite(b, 'spell:class:wizard/fire-bolt').state
    expect(c.favorites).toEqual(['roll:skill:stealth', 'action:rage', 'spell:class:wizard/fire-bolt'])
    expect(isFavorite(c, 'action:rage')).toBe(true)

    const d = toggleFavorite(c, 'action:rage')
    expect(d.notices).toEqual([])
    expect(d.state.favorites).toEqual(['roll:skill:stealth', 'spell:class:wizard/fire-bolt'])
    expect(isFavorite(d.state, 'action:rage')).toBe(false)
    expect({ ...d.state, favorites: [] }).toEqual(start)
  })

  it('id que não aponta nada devolve o mesmo estado, sem aviso', () => {
    const state = createPlayState('k1')
    expect(toggleFavorite(state, 'qualquer-coisa')).toEqual({ state, notices: [] })
    expect(toggleFavorite(state, 'qualquer-coisa').state).toBe(state)
  })

  it(`com ${FAVORITES_LIMIT} fixados, recusa o próximo com o motivo; tirar um continua valendo`, () => {
    const full = { ...createPlayState('k1'), favorites: Array.from({ length: FAVORITES_LIMIT }, (_, i) => `action:a${i}`) }
    const refused = toggleFavorite(full, 'action:mais-uma')
    expect(refused.state).toBe(full)
    expect(refused.notices).toEqual([{ kind: 'refused', text: `Os favoritos chegaram ao limite de ${FAVORITES_LIMIT}: tire um para fixar outro.` }])
    expect(toggleFavorite(full, 'action:a0').state.favorites).toHaveLength(FAVORITES_LIMIT - 1)
  })
})

describe('os favoritos gravados', () => {
  it('o estado novo começa sem favoritos', () => {
    expect(createPlayState('k1').favorites).toEqual([])
  })

  it('a leitura fica com os ids válidos, sem repetição, até o limite', () => {
    expect(sanitizeFavorites(undefined)).toEqual([])
    expect(sanitizeFavorites('roll:initiative')).toEqual([])
    expect(sanitizeFavorites(['roll:initiative', 7, null, 'lixo', 'action:rage', 'roll:initiative']))
      .toEqual(['roll:initiative', 'action:rage'])
    const many = Array.from({ length: FAVORITES_LIMIT + 5 }, (_, i) => `action:a${i}`)
    expect(sanitizeFavorites(many)).toEqual(many.slice(0, FAVORITES_LIMIT))
  })

  it('o estado lido do aparelho ou do servidor guarda os favoritos; o de antes deles começa vazio', () => {
    const saved = { ...createPlayState('k1'), favorites: ['roll:skill:stealth', 'spell:class:cleric/bless'] }
    expect(sanitizePlayState(JSON.parse(JSON.stringify(saved)), 'k1').favorites).toEqual(saved.favorites)
    const before: Record<string, unknown> = JSON.parse(JSON.stringify(saved))
    delete before.favorites
    expect(sanitizePlayState(before, 'k1').favorites).toEqual([])
  })
})
