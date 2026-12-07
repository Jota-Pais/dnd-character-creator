import { describe, it, expect } from 'vitest'
import type { GuideExtraDice } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import {
  describeInvalidDie, describeMissingDie, extraDieLabel, readDeathSave, readExtraDie,
} from '../deathSaveEntry'

const bless: GuideExtraDice = { label: 'Bênção', count: 1, sides: 4, sign: 1 }
const bane: GuideExtraDice = { label: 'Perdição', count: 1, sides: 4, sign: -1 }

describe('readExtraDie', () => {
  it('lê só o que o grupo pode dar', () => {
    expect(readExtraDie(' 3 ', bless)).toBe(3)
    for (const text of ['', '0', '5', '-1', '2,5', 'dois']) expect(readExtraDie(text, bless)).toBeNull()
    expect(readExtraDie('2', { label: 'X', count: 2, sides: 6, sign: 1 })).toBe(2)
    expect(readExtraDie('1', { label: 'X', count: 2, sides: 6, sign: 1 })).toBeNull()
  })
})

describe('os textos do dado a mais', () => {
  it('dizem o grupo, quem dá e o sinal', () => {
    expect(extraDieLabel(bless)).toBe('1d4 de Bênção (1 a 4), somado ao d20')
    expect(extraDieLabel(bane)).toBe('1d4 de Perdição (1 a 4), subtraído do d20')
    expect(describeMissingDie(bless)).toBe('Falta o 1d4 de Bênção (1 a 4); o app soma o resto.')
    expect(describeInvalidDie(bless)).toBe('Digite o 1d4 que saiu (1 a 4).')
  })
})

describe('readDeathSave', () => {
  it('vazio não é inválido, e não registra', () => {
    expect(readDeathSave('', [], [], 0)).toEqual({ natural: null, naturalInvalid: false, extras: [], missing: null, total: null })
  })

  it('fora de 1 a 20, ou o que não é número, deixa o d20 inválido', () => {
    for (const text of ['0', '21', '-3', '1,5', 'vinte']) {
      const reading = readDeathSave(text, [], [], 0)
      expect(reading.naturalInvalid).toBe(true)
      expect(reading.total).toBeNull()
    }
  })

  it('o total soma o modificador do teste (a Aura de Proteção)', () => {
    expect(readDeathSave('8', [], [], 3).total).toBe(11)
  })

  it('o dado a mais que falta impede registrar, até ser digitado', () => {
    const waiting = readDeathSave('8', [], [bless], 0)
    expect(waiting.missing).toBe(bless)
    expect(waiting.total).toBeNull()
    expect(readDeathSave('8', ['2'], [bless], 0).total).toBe(10)
  })

  it('a Perdição subtrai', () => {
    expect(readDeathSave('12', ['3'], [bane], 0).total).toBe(9)
  })

  it('o 1 e o 20 naturais decidem sozinhos, sem o dado a mais', () => {
    expect(readDeathSave('20', [], [bless], 0)).toMatchObject({ missing: null, total: 20 })
    expect(readDeathSave('1', [], [bless], 0)).toMatchObject({ missing: null, total: 1 })
  })

  it('o dado a mais inválido diz no campo dele, e não como o que falta', () => {
    const reading = readDeathSave('8', ['7'], [bless], 0)
    expect(reading.extras[0]).toMatchObject({ value: null, invalid: true })
    expect(reading.missing).toBeNull()
    expect(reading.total).toBeNull()
  })

  it('sem o d20, o dado a mais não falta ainda', () => {
    expect(readDeathSave('', [], [bless], 0).missing).toBeNull()
  })
})
