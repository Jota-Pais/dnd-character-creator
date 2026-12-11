import { describe, it, expect } from 'vitest'
import { getClass } from '../classUtils'
import {
  getCasterEntries,
  getEntrySpellcasting,
  getPreparedSpellCount,
  getPreparedSpellShortfalls,
} from '../spellUtils'
import { getFinalAbilityScores } from '../asiUtils'
import { isStepComplete } from '../draftValidation'
import { getAreaPending } from '../creatorSteps'
import {
  clericDruidPreparing,
  clericPreparing,
  paladinPreparing,
  wizardWithSpellbook,
} from './preparedCases'

// Decisão do dono de 2026-12-10: a etapa Magias pede o número de preparadas do livro, e a ficha com
// menos fica pendente, com quantas faltam e a conta. O livro:
// - clérigo (p. 65, linhas 5262-5266) e druida (p. 73, linhas 6100-6104): "um número de magias igual
//   ao seu modificador de Sabedoria + seu nível de clérigo (mínimo de uma magia)";
// - paladino (p. 110, linhas 9870-9874): "modificador de Carisma + metade do seu nível de paladino,
//   arredondado para baixo (mínimo de uma magia)";
// - mago (p. 96, linhas 8380-8384): do grimório, "modificador de Inteligência + seu nível de mago";
// - multiclasse (p. 166, linhas 14800-14811): "de cada classe individualmente, como se você fosse um
//   membro de única classe dessa classe".

const casting = (classId: string) => getEntrySpellcasting(getClass(classId))!

describe('getPreparedSpellCount: a conta do livro', () => {
  it('os exemplos do livro: clérigo e druida 3 com Sabedoria 16, paladino 5 com Carisma 14, mago 3 com Inteligência 16', () => {
    // "Com Sabedoria 16, sua lista de magias preparadas pode incluir 6 magias" (linhas 5268-5271, 6106-6109).
    expect(getPreparedSpellCount(casting('cleric'), 3, { WIS: 16 })).toEqual({
      total: 6, formula: 'modificador de Sabedoria (+3) + nível de clérigo (3) = 6',
    })
    expect(getPreparedSpellCount(casting('druid'), 3, { WIS: 16 })).toEqual({
      total: 6, formula: 'modificador de Sabedoria (+3) + nível de druida (3) = 6',
    })
    // "Com Carisma de 14, sua lista de magias preparadas pode incluir quatro magias" (linhas 9877-9880).
    expect(getPreparedSpellCount(casting('paladin'), 5, { CHA: 14 })).toEqual({
      total: 4, formula: 'modificador de Carisma (+2) + metade do nível de paladino, para baixo (2) = 4',
    })
    // "Com Inteligência 16, sua lista de magias preparadas pode incluir seis magias" (linhas 8386-8390;
    // o mesmo mago 3 do exemplo da multiclasse, linhas 14809-14811).
    expect(getPreparedSpellCount(casting('wizard'), 3, { INT: 16 })).toEqual({
      total: 6, formula: 'modificador de Inteligência (+3) + nível de mago (3) = 6',
    })
  })

  it('o mínimo de uma magia, com a conta inteira', () => {
    expect(getPreparedSpellCount(casting('cleric'), 1, { WIS: 8 })).toEqual({
      total: 1, formula: 'modificador de Sabedoria (-1) + nível de clérigo (1) = 0; o mínimo é 1',
    })
    expect(getPreparedSpellCount(casting('paladin'), 3, { CHA: 6 })).toEqual({
      total: 1, formula: 'modificador de Carisma (-2) + metade do nível de paladino, para baixo (1) = -1; o mínimo é 1',
    })
  })

  it('quem conhece as magias da tabela não prepara', () => {
    for (const id of ['bard', 'sorcerer', 'warlock', 'ranger']) {
      expect(getPreparedSpellCount(casting(id), 5, { CHA: 16, WIS: 16 })).toBeNull()
    }
  })
})

describe('a etapa Magias pede as preparadas do livro', () => {
  it('a clériga anã da colina 3 (Sabedoria 15 + 1 = 16) prepara 6: com 5, fica pendente, com quantas faltam e a conta', () => {
    expect(isStepComplete(clericPreparing(3, 5), 'spells')).toBe(false)
    expect(getAreaPending(clericPreparing(3, 5), 'spells')).toEqual([
      { step: 'spells', text: 'Preparar mais 1 magia da classe Clérigo: modificador de Sabedoria (+3) + nível de clérigo (3) = 6' },
    ])
    expect(isStepComplete(clericPreparing(3, 6), 'spells')).toBe(true)
    expect(getAreaPending(clericPreparing(3, 6), 'spells')).toEqual([])
  })

  it('sem truques nem magias, a etapa pede os dois, com a conta das preparadas', () => {
    const draft = clericPreparing(3, 0)
    draft.spellChoices.cantrips = []
    expect(getAreaPending(draft, 'spells')).toEqual([
      { step: 'spells', text: 'Escolher 3 truques da classe Clérigo' },
      { step: 'spells', text: 'Preparar 6 magias da classe Clérigo: modificador de Sabedoria (+3) + nível de clérigo (3) = 6' },
    ])
  })

  it('a conta usa os atributos finais: o meio-orc fica com Sabedoria 15 (+2) e prepara 5', () => {
    const halfOrc = (n: number) => clericPreparing(3, n, { race: 'half-orc', subrace: null })
    expect(getFinalAbilityScores(halfOrc(5)).WIS).toBe(15)
    expect(isStepComplete(halfOrc(5), 'spells')).toBe(true)
    expect(getAreaPending(halfOrc(4), 'spells')).toEqual([
      { step: 'spells', text: 'Preparar mais 1 magia da classe Clérigo: modificador de Sabedoria (+2) + nível de clérigo (3) = 5' },
    ])
  })

  it('com o mínimo, uma magia basta', () => {
    const lowWis = (n: number) => clericPreparing(1, n, { race: 'half-orc', subrace: null, wis: 8 })
    expect(getAreaPending(lowWis(0), 'spells')).toEqual([
      { step: 'spells', text: 'Preparar 1 magia da classe Clérigo: modificador de Sabedoria (-1) + nível de clérigo (1) = 0; o mínimo é 1' },
    ])
    expect(isStepComplete(lowWis(1), 'spells')).toBe(true)
  })

  it('na multiclasse, cada classe prepara pela conta dela, no nível que tem nela', () => {
    const draft = clericDruidPreparing(4, 3)
    expect(getPreparedSpellShortfalls(getCasterEntries(draft), getFinalAbilityScores(draft))).toEqual([
      { label: 'Clérigo', chosen: 4, total: 6, missing: 2, formula: 'modificador de Sabedoria (+3) + nível de clérigo (3) = 6' },
      { label: 'Druida', chosen: 3, total: 5, missing: 2, formula: 'modificador de Sabedoria (+3) + nível de druida (2) = 5' },
    ])
    expect(getAreaPending(draft, 'spells')).toEqual([
      { step: 'spells', text: 'Preparar mais 2 magias da classe Clérigo: modificador de Sabedoria (+3) + nível de clérigo (3) = 6' },
      { step: 'spells', text: 'Preparar mais 2 magias da classe Druida: modificador de Sabedoria (+3) + nível de druida (2) = 5' },
    ])
    expect(isStepComplete(clericDruidPreparing(6, 3), 'spells')).toBe(false)
    expect(isStepComplete(clericDruidPreparing(6, 5), 'spells')).toBe(true)
  })

  it('o paladino: nada a preparar no 1º nível; no 5º, com Carisma 14, 4 magias', () => {
    expect(isStepComplete(paladinPreparing(1, 0), 'spells')).toBe(true)
    expect(getAreaPending(paladinPreparing(5, 3), 'spells')).toEqual([{
      step: 'spells',
      text: 'Preparar mais 1 magia da classe Paladino: modificador de Carisma (+2) + metade do nível de paladino, para baixo (2) = 4',
    }])
    expect(isStepComplete(paladinPreparing(5, 4), 'spells')).toBe(true)
  })

  it('o mago escolhe o grimório e prepara dele na mesa: a etapa não pede as preparadas', () => {
    const draft = wizardWithSpellbook()
    expect(isStepComplete(draft, 'spells')).toBe(true)
    expect(getPreparedSpellShortfalls(getCasterEntries(draft), getFinalAbilityScores(draft))).toEqual([])
  })

  it('acima da conta continua sendo o aviso de excesso, sem falta', () => {
    const draft = clericPreparing(3, 7)
    expect(isStepComplete(draft, 'spells')).toBe(false)
    expect(getAreaPending(draft, 'spells')).toEqual([
      { step: 'spells', text: 'Desmarcar 1 magia preparada da classe Clérigo: são 7, e o máximo é 6' },
    ])
  })
})
