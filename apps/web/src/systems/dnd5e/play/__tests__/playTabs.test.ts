import { describe, it, expect } from 'vitest'
import { buildPlaySheet } from '@rpg/rules/systems/dnd5e/utils/playSheet'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { DEFAULT_PLAY_TAB, PLAY_TABS, castsSpells, getPlayTabs, resolvePlayTab } from '../playTabs'

const barbarian = buildPlaySheet(COMPLETE_DRAFT)
const warlock = buildPlaySheet({ ...structuredClone(COMPLETE_DRAFT), class: 'warlock' })
const tieflingBarbarian = buildPlaySheet({ ...structuredClone(COMPLETE_DRAFT), race: 'tiefling' })

describe('playTabs', () => {
  it('cinco abas, na ordem do uso na mesa; o jogo abre em Ações', () => {
    expect(PLAY_TABS.map(tab => tab.label)).toEqual(['Ações', 'Testes', 'Magia', 'Estado', 'Regras'])
    expect(DEFAULT_PLAY_TAB).toBe('actions')
  })

  it('a aba Magia só para quem conjura: espaço de magia, de Pacto ou magia no grimório', () => {
    expect(castsSpells(barbarian)).toBe(false)
    expect(getPlayTabs(barbarian).map(tab => tab.id)).toEqual(['actions', 'checks', 'status', 'rules'])
    expect(castsSpells(warlock)).toBe(true)
    expect(getPlayTabs(warlock).map(tab => tab.id)).toEqual(['actions', 'checks', 'magic', 'status', 'rules'])
    // O bárbaro tiferino conjura a Taumaturgia pela raça (o truque do Legado Infernal).
    expect(castsSpells(tieflingBarbarian)).toBe(true)
  })

  it('abre na aba lembrada no aparelho, se a ficha a tem; senão, em Ações', () => {
    expect(resolvePlayTab(getPlayTabs(warlock), 'magic')).toBe('magic')
    expect(resolvePlayTab(getPlayTabs(barbarian), 'magic')).toBe('actions')
    expect(resolvePlayTab(getPlayTabs(barbarian), 'status')).toBe('status')
    expect(resolvePlayTab(getPlayTabs(barbarian), null)).toBe('actions')
    // A aba antiga (Notas foi para o "⋯") não vale mais.
    expect(resolvePlayTab(getPlayTabs(barbarian), 'notes')).toBe('actions')
  })
})
