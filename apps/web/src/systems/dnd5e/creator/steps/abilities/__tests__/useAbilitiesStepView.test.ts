import { describe, it, expect } from 'vitest'
import { EMPTY_DRAFT, type BaseAbilityScores, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { EMPTY_SCORES, assignNext } from '../abilityPool'
import {
  describeAssign, describeMethodChange, describePlaced, describeRemaining, getAbilitiesStepView, getAffordableMax, getMethodLosses,
} from '../useAbilitiesStepView'

const ARRAY = [15, 14, 13, 12, 10, 8]
const draftOf = (patch: Partial<CharacterDraft> = {}): CharacterDraft => ({ ...structuredClone(EMPTY_DRAFT), ...patch })
const scoresOf = (patch: Partial<BaseAbilityScores>): BaseAbilityScores => ({ ...EMPTY_SCORES, ...patch })
const all = (value: number): BaseAbilityScores => ({ STR: value, DEX: value, CON: value, INT: value, WIS: value, CHA: value })
const fighter = (patch: Partial<CharacterDraft> = {}) => draftOf({ class: 'fighter', ...patch })

describe('a vista da etapa Atributos', () => {
  it('sem método, o arranjo padrão já vem marcado, com os seis valores para distribuir', () => {
    const view = getAbilitiesStepView(draftOf(), false)
    expect(view.method).toBe('standard-array')
    expect(view.methodSaved).toBe(false)
    expect(view.methods.map(method => [method.name, method.checked])).toEqual([
      ['Arranjo padrão', true],
      ['Compra de pontos', false],
      ['Rolagem', false],
      ['Livre', false],
    ])
    expect(view.methodLine).toBe('Os valores 15, 14, 13, 12, 10 e 8, um em cada atributo (PHB p. 13).')
    expect(view.rows.map(row => [row.name, row.base, row.finalText])).toEqual([
      ['Força', null, '—'],
      ['Destreza', null, '—'],
      ['Constituição', null, '—'],
      ['Inteligência', null, '—'],
      ['Sabedoria', null, '—'],
      ['Carisma', null, '—'],
    ])
    expect(view.assign).toEqual({
      pool: ARRAY.map(value => ({ value, used: false })),
      remaining: 'Sobram 15, 14, 13, 12, 10 e 8.',
      canReset: false,
    })
    expect(view.needsRoll).toBe(false)
    expect(view.budget).toBeNull()
    expect(view.finalNote).toBe('O final ganha o bônus da raça quando você a escolher, na etapa Raça.')
    expect(view.help).toBeNull()
    expect(view.raceBonus).toBeNull()
    expect(view.pendingTarget).toBe('scores')
    expect(view.methodLosses).toEqual([])
  })

  it('o final soma o bônus da raça e diz de onde ele vem, com o modificador entre parênteses', () => {
    const view = getAbilitiesStepView(draftOf({ race: 'half-orc', abilityMethod: 'standard-array', abilityScores: scoresOf({ STR: 15, CHA: 8 }) }), false)
    expect(view.rows[0].finalText).toBe('17 (+3)')
    expect(view.rows[5].finalText).toBe('8 (−1)')
    expect(view.finalNote).toBe('O final soma ao valor o bônus da raça (+2 em Força e +1 em Constituição).')
    expect(view.assign?.pool.filter(item => item.used).map(item => item.value)).toEqual([15, 8])
    expect(view.assign?.canReset).toBe(true)
  })

  it('a compra: o que sobra dos 27, o custo de cada valor e o "+" só até onde os pontos pagam', () => {
    const view = getAbilitiesStepView(draftOf({ abilityMethod: 'point-buy', abilityScores: { ...all(8), STR: 15, DEX: 14, CON: 13 } }), false)
    expect(view.assign).toBeNull()
    expect(view.budget).toBe('Sobram 6 pontos de 27.')
    expect(view.rows[0]).toMatchObject({ base: 15, range: { min: 8, max: 15 }, cost: 'custa 9' })
    // Com 6 pontos, o 8 vai até o 13 (5 pontos): o 14 custaria 7.
    expect(view.rows[3]).toMatchObject({ base: 8, range: { min: 8, max: 13 }, cost: 'custa 0' })
    // O motivo de cada botão apagado: o 8 e o 15 são o começo e o fim da tabela de custos, na nota.
    expect(view.rows[0].reasons).toEqual({ decrease: null, increase: 'note' })
    expect(view.rows[3].reasons).toEqual({ decrease: 'note', increase: null })
    expect(view.rangeNote).toBe(
      'O custo de cada valor (PHB p. 13): 8 custa 0, 9 custa 1, 10 custa 2, 11 custa 3, 12 custa 4, 13 custa 5, 14 custa 7 e 15 custa 9.',
    )
    const spent = getAbilitiesStepView(draftOf({ abilityMethod: 'point-buy', abilityScores: { ...all(8), STR: 15, DEX: 15, CON: 15 } }), false)
    expect(spent.budget).toBe('Os 27 pontos foram gastos.')
    expect(spent.pendingTarget).toBeNull()
    const one = getAbilitiesStepView(draftOf({ abilityMethod: 'point-buy', abilityScores: { ...all(8), STR: 15, DEX: 15, CON: 14, INT: 9 } }), false)
    expect(one.budget).toBe('Sobra 1 ponto de 27.')
    // O 14 não vai ao 15 (custaria 2): o motivo é o que sobra; o 9 ainda vai ao 10.
    expect(one.rows[2].reasons).toEqual({ decrease: null, increase: 'budget' })
    expect(one.rows[3].reasons).toEqual({ decrease: null, increase: null })
    const over = getAbilitiesStepView(draftOf({ abilityMethod: 'point-buy', abilityScores: { ...all(8), STR: 15, DEX: 15, CON: 15, INT: 10 } }), false)
    expect(over.budget).toBe('A compra passou 2 pontos do limite de 27.')
  })

  it('o maior valor que os pontos pagam', () => {
    expect(getAffordableMax(8, 0)).toBe(8)
    expect(getAffordableMax(12, 3)).toBe(14)
    expect(getAffordableMax(13, 1)).toBe(13)
    expect(getAffordableMax(8, 27)).toBe(15)
  })

  it('o livre vai de 3 a 18; a rolagem pede o "Rolar" e depois distribui os rolados', () => {
    const custom = getAbilitiesStepView(draftOf({ abilityMethod: 'custom', abilityScores: all(10) }), false)
    expect(custom.rows[0].range).toEqual({ min: 3, max: 18 })
    expect(custom.rangeNote).toBe('Cada atributo vai de 3 a 18, a faixa dos dados.')
    expect(custom.rows[0].reasons).toEqual({ decrease: null, increase: null })
    const edges = getAbilitiesStepView(draftOf({ abilityMethod: 'custom', abilityScores: { ...all(10), STR: 18, DEX: 3 } }), false)
    expect(edges.rows[0].reasons).toEqual({ decrease: null, increase: 'note' })
    expect(edges.rows[1].reasons).toEqual({ decrease: 'note', increase: null })
    expect(custom.methodLine).toMatch(/^Fora do livro: cada atributo de 3 a 18/)

    const before = getAbilitiesStepView(draftOf({ abilityMethod: 'roll' }), false)
    expect(before.needsRoll).toBe(true)
    expect(before.assign).toBeNull()
    const after = getAbilitiesStepView(draftOf({ abilityMethod: 'roll', rolledValues: [9, 16, 12, 7, 12, 14] }), false)
    expect(after.needsRoll).toBe(false)
    expect(after.assign?.remaining).toBe('Sobram 16, 14, 12, 12, 9 e 7.')
  })

  it('o que trocar de método apaga, e a pergunta antes', () => {
    expect(getMethodLosses(draftOf())).toEqual([])
    expect(getMethodLosses(draftOf({ abilityMethod: 'standard-array', abilityScores: scoresOf({ STR: 15 }) }))).toEqual(['a distribuição dos valores'])
    expect(getMethodLosses(draftOf({ abilityMethod: 'point-buy', abilityScores: all(8) }))).toEqual([])
    expect(getMethodLosses(draftOf({ abilityMethod: 'point-buy', abilityScores: { ...all(8), STR: 9 } }))).toEqual(['os pontos gastos'])
    expect(getMethodLosses(draftOf({ abilityMethod: 'custom', abilityScores: all(10) }))).toEqual([])
    expect(getMethodLosses(draftOf({ abilityMethod: 'custom', abilityScores: { ...all(10), CHA: 12 } }))).toEqual(['os valores que você pôs'])
    const rolled = draftOf({ abilityMethod: 'roll', rolledValues: [9, 16, 12, 7, 12, 14] })
    expect(getMethodLosses(rolled)).toEqual(['os seis valores rolados'])
    expect(getMethodLosses({ ...rolled, abilityScores: scoresOf({ DEX: 16 }) })).toEqual(['os seis valores rolados', 'a distribuição deles'])

    expect(describeMethodChange('roll', 'standard-array', ['os seis valores rolados', 'a distribuição deles'])).toEqual({
      title: 'Trocar Rolagem por Arranjo padrão?',
      text: 'Trocar de método apaga os seis valores rolados e a distribuição deles.',
      confirmLabel: 'Trocar por Arranjo padrão',
      cancelLabel: 'Manter Rolagem',
    })
  })

  it('o que cada toque fez, para o leitor de tela', () => {
    const given = assignNext(ARRAY, EMPTY_SCORES, 'STR')
    expect(describeAssign('STR', given, ARRAY)).toBe('15 em Força. Sobram 14, 13, 12, 10 e 8.')
    expect(describeAssign('STR', assignNext(ARRAY, given.scores, 'STR'), ARRAY)).toBe('Força devolveu o 15. Sobram 15, 14, 13, 12, 10 e 8.')
    const filled = assignNext(ARRAY, scoresOf({ STR: 15, DEX: 14, CON: 13, INT: 12 }), 'WIS')
    expect(describeAssign('WIS', filled, ARRAY)).toBe('10 em Sabedoria. 8 em Carisma, o último. Os seis valores estão distribuídos.')
    expect(describeRemaining(ARRAY, { ...scoresOf({ STR: 15, DEX: 14, CON: 13, INT: 12 }), WIS: 10 })).toBe('Sobra 8.')
    expect(describePlaced('STR', 'CON', ARRAY, scoresOf({ STR: 15, CON: 14 }))).toBe('15 em Força e 14 em Constituição. Sobram 13, 12, 10 e 8.')
  })

  it('os seis com valor e sem método: o método é o que falta', () => {
    const view = getAbilitiesStepView(draftOf({ abilityScores: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 } }), false)
    expect(view.pendingTarget).toBe('method')
    expect(view.methodSaved).toBe(false)
  })
})

describe('a Ajuda da etapa Atributos', () => {
  it('sem classe, pede a classe', () => {
    expect(getAbilitiesStepView(draftOf(), true).help).toEqual({
      text: 'Escolha a classe antes, e a Ajuda mostra onde o livro sugere pôr os maiores valores.',
      suggestions: [],
    })
  })

  it('no arranjo, onde o livro põe os dois maiores, com a página, e um botão por combinação, com a condição do livro', () => {
    const help = getAbilitiesStepView(fighter(), true).help
    expect(help?.text).toBe('O livro sugere o maior valor em Força ou Destreza e o segundo em Constituição (PHB p. 84).')
    expect(help?.suggestions).toEqual([
      { first: 'STR', second: 'CON', label: 'Pôr 15 em Força e 14 em Constituição', line: 'armas corpo-a-corpo' },
      { first: 'DEX', second: 'CON', label: 'Pôr 15 em Destreza e 14 em Constituição', line: 'arquearia (ou em armas de acuidade)' },
    ])
    // A nota do livro entra no texto (o patrulheiro).
    expect(getAbilitiesStepView(draftOf({ class: 'ranger' }), true).help?.text).toBe(
      'O livro sugere o maior valor em Destreza e o segundo em Sabedoria (PHB p. 116). Alguns patrulheiros que se focam no combate com duas armas deixam a Força maior que a Destreza.',
    )
  })

  it('com a subclasse alcançada, vale a opção dela, sem repetir a condição; abaixo do nível, a de sempre', () => {
    const knight = fighter({ level: 3, classChoices: { ...EMPTY_DRAFT.classChoices, subclass: 'eldritch-knight' } })
    const help = getAbilitiesStepView(knight, true).help
    // "Em seguida, Constituição, ou Inteligência se você planeja adotar o arquétipo marcial Cavaleiro Arcano" (p. 84).
    expect(help?.text).toBe('O livro sugere o maior valor em Força ou Destreza e o segundo em Inteligência (PHB p. 84).')
    expect(help?.suggestions.map(item => [item.label, item.line])).toEqual([
      ['Pôr 15 em Força e 14 em Inteligência', 'armas corpo-a-corpo'],
      ['Pôr 15 em Destreza e 14 em Inteligência', 'arquearia (ou em armas de acuidade)'],
    ])
    const below = getAbilitiesStepView({ ...knight, level: 2 }, true).help
    expect(below?.suggestions.map(item => item.label)).toEqual(['Pôr 15 em Força e 14 em Constituição', 'Pôr 15 em Destreza e 14 em Constituição'])
  })

  it('na compra, o custo dos dois; na rolagem, os botões só depois de rolar, com os valores rolados', () => {
    const buy = getAbilitiesStepView(draftOf({ class: 'barbarian', abilityMethod: 'point-buy', abilityScores: all(8) }), true).help
    expect(buy).toEqual({
      text: 'O livro sugere o maior valor em Força e o segundo em Constituição (PHB p. 47). Na compra, o 15 custa 9 pontos e o 14, 7.',
      suggestions: [],
    })
    const before = getAbilitiesStepView(draftOf({ class: 'barbarian', abilityMethod: 'roll' }), true).help
    expect(before?.text).toMatch(/\(PHB p\. 47\)\. Depois de rolar, um toque põe nesses atributos os dois maiores valores\.$/)
    expect(before?.suggestions).toEqual([])
    const after = getAbilitiesStepView(draftOf({ class: 'barbarian', abilityMethod: 'roll', rolledValues: [9, 16, 12, 7, 12, 14] }), true).help
    expect(after?.suggestions.map(item => item.label)).toEqual(['Pôr 16 em Força e 14 em Constituição'])
  })
})

describe('o bônus à escolha da raça', () => {
  it('só na raça que o dá: o meio-elfo escolhe 2, fora o Carisma', () => {
    expect(getAbilitiesStepView(draftOf({ race: 'half-orc' }), false).raceBonus).toBeNull()
    const bonus = getAbilitiesStepView(draftOf({ race: 'half-elf', raceChoices: { abilityBonuses: ['DEX'] } }), false).raceBonus
    expect(bonus).toMatchObject({ title: 'Bônus da raça: +1 em 2 atributos', counter: { chosen: 1, total: 2 }, kind: 'checkbox', count: 2, help: null })
    expect(bonus?.items.map(item => [item.name, item.checked, item.suggested])).toEqual([
      ['Força', false, false],
      ['Destreza', true, false],
      ['Constituição', false, false],
      ['Inteligência', false, false],
      ['Sabedoria', false, false],
    ])
  })

  it('com a Ajuda, os atributos da Construção Rápida em destaque', () => {
    const bonus = getAbilitiesStepView(draftOf({ race: 'half-elf', class: 'fighter' }), true).raceBonus
    expect(bonus?.help).toBe('Em destaque, os atributos que o livro põe em primeiro e em segundo para Guerreiro (PHB p. 84).')
    expect(bonus?.items.filter(item => item.suggested).map(item => item.name)).toEqual(['Força', 'Destreza', 'Constituição'])
  })

  it('com os valores distribuídos, o bônus que falta é o item do "Resolver agora"', () => {
    const done = { abilityMethod: 'standard-array' as const, abilityScores: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 } }
    expect(getAbilitiesStepView(draftOf({ race: 'half-elf', ...done }), false).pendingTarget).toBe('raceBonus')
    const picked = draftOf({ race: 'half-elf', raceChoices: { abilityBonuses: ['STR', 'CON'] }, ...done })
    expect(getAbilitiesStepView(picked, false).pendingTarget).toBeNull()
    expect(getAbilitiesStepView(picked, false).finalNote).toBe('O final soma ao valor o bônus da raça (+1 em Força, +1 em Constituição e +2 em Carisma).')
  })
})

describe('os Aprimoramentos na etapa', () => {
  const done = { abilityMethod: 'standard-array' as const, abilityScores: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 } }

  it('só com um incremento alcançado ou o talento da raça', () => {
    expect(getAbilitiesStepView(fighter({ level: 3 }), false).improvements).toBeNull()
    expect(getAbilitiesStepView(fighter({ level: 4 }), false).improvements?.slots.map(slot => slot.meta)).toEqual(['4º nível'])
  })

  it('depois dos valores e do bônus da raça, o incremento que falta é o item do "Resolver agora"', () => {
    expect(getAbilitiesStepView(fighter({ level: 4 }), false).pendingTarget).toBe('scores')
    expect(getAbilitiesStepView(fighter({ level: 4, ...done }), false).pendingTarget).toBe('improvements')
    const chosen = fighter({ level: 4, ...done, asiChoices: [{ kind: 'asi', abilities: ['STR', 'STR'] }] })
    expect(getAbilitiesStepView(chosen, false).pendingTarget).toBeNull()
  })
})
