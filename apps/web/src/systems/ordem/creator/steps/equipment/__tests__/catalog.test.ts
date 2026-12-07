import { describe, it, expect } from 'vitest'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { EQUIPMENTS } from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { completeDraft } from '@rpg/rules/test/ordemFixtures'
import { getCatalogRows, getShownRows } from '../catalog'
import { recruit } from './drafts'

function rowOf(draft: OrdemCharacterDraft, id: string, help = false) {
  return getCatalogRows(draft, help).find(row => row.id === id)!
}

describe('o catálogo da etapa Equipamento', () => {
  it('cada item com o que é: o tipo, a categoria, os espaços, o dano e o crítico da arma, a Defesa da proteção', () => {
    const rows = getCatalogRows(recruit(), false)
    expect(rows).toHaveLength(EQUIPMENTS.length)
    const faca = rows.find(row => row.id === 'faca')!
    expect(faca).toMatchObject({ name: 'Faca', filter: 'weapon', line: 'Arma · categoria 0 · 1 espaço', owned: 0, help: null, add: { ok: true }, favorite: null })
    expect(faca.facts[0]).toBe('Dano 1d4 corte · crítico 19')
    const light = rows.find(row => row.id === 'protecao-leve')!
    expect(light.line).toBe('Proteção · categoria I · 2 espaços')
    expect(light.facts).toContain('Defesa +5')
    const filterOf = (id: string) => rows.find(row => row.id === id)!.filter
    expect(filterOf('municao-flechas')).toBe('ammo')
    expect(filterOf('utensilio')).toBe('accessory')
    expect(filterOf('granada-fumaca')).toBe('explosive')
    expect(filterOf('amarras-elemento')).toBe('paranormal')
    expect(filterOf('corda')).toBe('general')
  })

  it('o que você já tem, contado', () => {
    expect(rowOf(recruit(['faca', 'faca#2']), 'faca').owned).toBe(2)
  })

  it('a vaga cheia: o item que disputa vaga fica de fora, com o motivo; o de categoria 0 continua entrando', () => {
    const full = recruit(['revolver', 'katana'])
    expect(rowOf(full, 'pistola').add).toEqual({ ok: false, reason: 'Sem vaga: Recruta tem 2 vagas de categoria I ou maior para 3 itens.' })
    expect(rowOf(full, 'fuzil-assalto').add).toEqual({ ok: false, reason: 'Sem vaga: Recruta não tem vaga de categoria II ou maior para 1 item.' })
    expect(rowOf(full, 'faca').add).toEqual({ ok: true })
    // Já estourada (uma ficha de fora), a patente continua aceitando o que não piora.
    const over = recruit(['revolver', 'pistola', 'katana'])
    expect(rowOf(over, 'faca').add.ok).toBe(true)
    expect(rowOf(over, 'machado').add.ok).toBe(false)
  })

  it('a carga: passar do limite cabe, com o aviso; passar do dobro não cabe', () => {
    // Força 1: 5 espaços, o dobro 10.
    const four = recruit(['protecao-leve', 'katana'], { patente: 'agente-elite' })
    expect(rowOf(four, 'protecao-pesada').add).toEqual({ ok: true, note: 'Você ficaria sobrecarregado.' })
    expect(rowOf(four, 'faca').add).toEqual({ ok: true })
    const nine = recruit(['protecao-leve', 'katana', 'protecao-pesada'], { patente: 'agente-elite' })
    expect(rowOf(nine, 'faca').add).toEqual({ ok: true })
    expect(rowOf(nine, 'katana').add).toEqual({ ok: false, reason: 'Passaria do dobro da sua carga (10 espaços).' })
  })

  it('o item que só cabe com o poder que reduz a categoria: o "Adicionar como"', () => {
    const annihilator = completeDraft({ class: 'combatant', nex: 10, trilha: 'annihilator', equipmentChoices: ['revolver', 'pistola'] })
    const katana = rowOf(annihilator, 'katana')
    expect(katana.add.ok).toBe(false)
    expect(katana.favorite).toEqual({ power: 'favoriteWeapon', label: 'Adicionar como A Favorita' })
    // A categoria II desce a I, e a vaga de I continua cheia.
    expect(rowOf(annihilator, 'fuzil-assalto').favorite).toBeNull()
    // Escolhida a favorita, a linha diz a categoria com a redução, e ela cabe.
    const chosen = rowOf({ ...annihilator, favoriteWeapon: 'katana' }, 'katana')
    expect(chosen.line).toBe('Arma · categoria 0 (I do item, com a redução do poder) · 2 espaços')
    expect(chosen).toMatchObject({ add: { ok: true }, favorite: null })

    const engineer = completeDraft({ class: 'combatant', nex: 5, origin: 'engineer', equipmentChoices: ['revolver', 'pistola'] })
    expect(rowOf(engineer, 'protecao-leve').favorite).toEqual({ power: 'favoriteEquipment', label: 'Adicionar com Ferramentas Favoritas' })
    expect(rowOf(engineer, 'katana').favorite).toBeNull()
  })

  it('com a Ajuda: o ataque da arma e a Defesa da proteção como a unidade nova teria', () => {
    const draft = recruit()
    expect(rowOf(draft, 'faca', true).help).toMatch(/^Ataque: Luta /)
    expect(rowOf(draft, 'protecao-leve', true).help).toBe('Defesa: +5 com ela.')
    expect(rowOf(draft, 'corda', true).help).toBeNull()
  })

  it('o tipo e a busca escolhem o que aparece, até o limite', () => {
    const rows = getCatalogRows(recruit(), false)
    const names = (shown: { name: string }[]) => shown.map(row => row.name)
    const protections = getShownRows(rows, 'protection', '', 12)
    expect(names(protections.shown)).toEqual(['Proteção Leve', 'Proteção Pesada', 'Escudo'])
    expect(protections).toMatchObject({ found: 3, more: 0 })
    const rifles = getShownRows(rows, 'all', 'fuzil', 12)
    expect(rifles.found).toBe(3)
    expect(rifles.shown.every(row => row.name.startsWith('Fuzil'))).toBe(true)
    // A busca acha também pelo tipo da linha, sem acento.
    expect(names(getShownRows(rows, 'all', 'protecao', 12).shown)).toEqual(['Proteção Leve', 'Proteção Pesada', 'Escudo'])
    const all = getShownRows(rows, 'all', '', 12)
    expect(all).toMatchObject({ found: EQUIPMENTS.length, more: EQUIPMENTS.length - 12 })
    expect(all.shown).toHaveLength(12)
    expect(getShownRows(rows, 'weapon', 'escudo', 12).found).toBe(0)
  })
})
