import { describe, it, expect } from 'vitest'
import type { BaseAbilityScores } from '@rpg/rules/systems/dnd5e/types/character'
import { EMPTY_SCORES, assignNext, getFreeValues, getPoolState, getPoolValues, placeQuickBuild, placeValue } from '../abilityPool'

const ARRAY = [15, 14, 13, 12, 10, 8]
const scoresOf = (patch: Partial<BaseAbilityScores>): BaseAbilityScores => ({ ...EMPTY_SCORES, ...patch })

describe('o conjunto de valores', () => {
  it('o arranjo padrão, ou os seis rolados do maior ao menor; antes de rolar, nada', () => {
    expect(getPoolValues('standard-array', [])).toEqual(ARRAY)
    expect(getPoolValues('roll', [9, 16, 12, 7, 12, 14])).toEqual([16, 14, 12, 12, 9, 7])
    expect(getPoolValues('roll', [])).toEqual([])
  })

  it('o que sobra tira uma cópia por valor dado, e o valor de fora do conjunto não tira nada', () => {
    const pool = [15, 15, 12, 10, 9, 8]
    expect(getFreeValues(pool, scoresOf({ STR: 15 }))).toEqual([15, 12, 10, 9, 8])
    expect(getFreeValues(pool, scoresOf({ STR: 15, DEX: 15 }))).toEqual([12, 10, 9, 8])
    // A ficha importada com um 17: ele não é do conjunto.
    expect(getFreeValues(ARRAY, scoresOf({ STR: 17 }))).toEqual(ARRAY)
  })

  it('dos valores iguais, os usados vêm primeiro', () => {
    expect(getPoolState([15, 15, 12], scoresOf({ CON: 15 }))).toEqual([
      { value: 15, used: true },
      { value: 15, used: false },
      { value: 12, used: false },
    ])
  })
})

describe('o toque num atributo', () => {
  it('sem valor, ele recebe o maior que sobrou; com valor, ele o devolve', () => {
    const first = assignNext(ARRAY, EMPTY_SCORES, 'STR')
    expect(first).toEqual({ scores: scoresOf({ STR: 15 }), given: 15, returned: null, filled: null })
    const second = assignNext(ARRAY, first.scores, 'CON')
    expect(second.scores).toEqual(scoresOf({ STR: 15, CON: 14 }))
    const back = assignNext(ARRAY, second.scores, 'STR')
    expect(back).toEqual({ scores: scoresOf({ CON: 14 }), given: null, returned: 15, filled: null })
    // O 15 devolvido é o próximo a sair.
    expect(assignNext(ARRAY, back.scores, 'DEX').given).toBe(15)
  })

  it('o toque que deixa um atributo e um valor põe o último sozinho; o que devolve, não', () => {
    const five = scoresOf({ STR: 15, DEX: 14, CON: 13, INT: 12 })
    const result = assignNext(ARRAY, five, 'WIS')
    expect(result.scores).toEqual({ STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 })
    expect(result.filled).toEqual({ ability: 'CHA', value: 8 })
    // Devolvido um, o outro não volta a ser preenchido.
    const returned = assignNext(ARRAY, result.scores, 'CHA')
    expect(returned.scores.CHA).toBeNull()
    expect(returned.filled).toBeNull()
  })
})

describe('pôr um valor num atributo', () => {
  it('troca com quem o tinha, ou o tira do que sobrou; sem ele, nada muda', () => {
    const scores = scoresOf({ STR: 13, DEX: 15 })
    expect(placeValue(ARRAY, scores, 'STR', 15)).toEqual(scoresOf({ STR: 15, DEX: 13 }))
    expect(placeValue(ARRAY, scores, 'CON', 14)).toEqual(scoresOf({ STR: 13, DEX: 15, CON: 14 }))
    expect(placeValue(ARRAY, scores, 'CON', 17)).toBe(scores)
    // O atributo de `keep` não entra na troca.
    expect(placeValue(ARRAY, scoresOf({ STR: 15 }), 'DEX', 15, ['STR'])).toEqual(scoresOf({ STR: 15 }))
  })

  it('a sugestão da Ajuda põe os dois maiores sem apagar o resto', () => {
    expect(placeQuickBuild(ARRAY, EMPTY_SCORES, 'STR', 'CON')).toEqual(scoresOf({ STR: 15, CON: 14 }))
    // O 15 estava na Constituição e o 14 na Força: os dois trocam, e o resto fica.
    const swapped = placeQuickBuild(ARRAY, scoresOf({ STR: 14, CON: 15, WIS: 8 }), 'STR', 'CON')
    expect(swapped).toEqual(scoresOf({ STR: 15, CON: 14, WIS: 8 }))
    // O 14 estava na Destreza: vai para ela o que estava na Constituição.
    expect(placeQuickBuild(ARRAY, scoresOf({ DEX: 14, CON: 12 }), 'STR', 'CON')).toEqual(scoresOf({ STR: 15, DEX: 12, CON: 14 }))
    expect(placeQuickBuild([], EMPTY_SCORES, 'STR', 'CON')).toBe(EMPTY_SCORES)
  })
})
