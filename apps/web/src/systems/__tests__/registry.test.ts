import { describe, it, expect } from 'vitest'
import { SYSTEMS } from '../registry'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { EMPTY_DRAFT as DND_EMPTY } from '@rpg/rules/systems/dnd5e/types/character'
import { EMPTY_DRAFT as ORDEM_EMPTY } from '@rpg/rules/systems/ordem/types/character'

// O padrão Grimório é um só: o sistema muda o emblema e a linha que o apresenta.
describe('aparência dos sistemas', () => {
  it('cada sistema tem o emblema dele e uma linha com o gênero e o livro', () => {
    expect(SYSTEMS.dnd5e.appearance).toEqual({
      emblem: 'd20',
      line: 'Fantasia medieval, com as regras do Livro do Jogador de 2014.',
    })
    expect(SYSTEMS.ordem.appearance).toEqual({
      emblem: 'sigil',
      line: 'Investigação e horror paranormal, com as regras do livro de Ordem.',
    })
  })
})

describe('linha de resumo da ficha na galeria', () => {
  it('D&D: raça, classe e nível; sem escolha, só o nível', () => {
    const summary = SYSTEMS.dnd5e.formatSummary
    expect(summary(structuredClone(COMPLETE_DRAFT))).toBe('Meio-Orc · Bárbaro · nível 1')
    expect(summary({ ...structuredClone(DND_EMPTY), class: 'fighter' })).toBe('Guerreiro · nível 1')
    expect(summary({ ...structuredClone(DND_EMPTY), level: 3 })).toBe('Nível 3')
  })

  it('D&D: a multiclasse junta as classes', () => {
    const draft = {
      ...structuredClone(DND_EMPTY),
      race: 'human',
      class: 'fighter',
      level: 5,
      additionalClasses: [{ classId: 'rogue', level: 2 }],
    }
    expect(SYSTEMS.dnd5e.formatSummary(draft)).toBe('Humano · Guerreiro/Ladino · nível 5')
  })

  it('Ordem: origem, classe e NEX; sem escolha, só o NEX', () => {
    const summary = SYSTEMS.ordem.formatSummary
    expect(summary({ ...structuredClone(ORDEM_EMPTY), origin: 'academic', class: 'combatant' })).toBe('Acadêmico · Combatente · NEX 5%')
    expect(summary({ ...structuredClone(ORDEM_EMPTY), class: 'combatant' })).toBe('Combatente · NEX 5%')
    expect(summary(structuredClone(ORDEM_EMPTY))).toBe('NEX 5%')
  })
})

describe('contrato "play" dos sistemas (decisão 10.2.12)', () => {
  it('o D&D 5e tem modo de jogo; o Ordem ainda não (Fase 3)', () => {
    expect(SYSTEMS.dnd5e.play).toBeDefined()
    expect(SYSTEMS.ordem.play).toBeUndefined()
  })

  it('no D&D, só a ficha sem etapa pendente pode ser jogada', () => {
    const play = SYSTEMS.dnd5e.play!
    expect(play.canPlay(structuredClone(COMPLETE_DRAFT))).toBe(true)
    expect(play.canPlay({ ...structuredClone(COMPLETE_DRAFT), background: null })).toBe(false)
  })
})
