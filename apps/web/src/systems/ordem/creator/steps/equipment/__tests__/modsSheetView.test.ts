import { describe, it, expect } from 'vitest'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { SECOND_APRIMORADO, toggleModification } from '../equipmentPatches'
import { getModsSheetView } from '../modsSheetView'
import { geared, recruit } from './drafts'

function sheet(draft: OrdemCharacterDraft, uid: string) {
  return getModsSheetView(draft, uid)!
}

const pick = (items: { value: string }[], value: string) => items.find(item => item.value === value)

describe('a folha Modificar', () => {
  it('a unidade que não está na ficha, ou que o app não conhece, não abre a folha', () => {
    expect(getModsSheetView(recruit(['faca']), 'faca#2')).toBeNull()
    expect(getModsSheetView(recruit(['canhao']), 'canhao')).toBeNull()
  })

  it('as modificações do item, e a que não combina com a marcada fica apagada, com o motivo', () => {
    const view = sheet(recruit(['protecao-leve'], { patente: 'operador', equipmentModifications: { 'protecao-leve': ['reforcada'] } }), 'protecao-leve')
    expect(view).toMatchObject({ label: 'Proteção Leve', category: 'Categoria II', breakdown: 'I do item, +I de modificação', modifiable: true })
    expect(view.mods.map(item => item.value)).toEqual(['discreta-protecao', 'reforcada'])
    expect(pick(view.mods, 'discreta-protecao')).toMatchObject({ checked: false, disabled: true, reason: 'Não combina com Reforçada.' })
    expect(pick(view.mods, 'reforcada')).toMatchObject({ checked: true })
    expect(pick(view.mods, 'reforcada')).not.toHaveProperty('disabled', true)
  })

  // M19: a ficha de fora com as duas marcadas, ou com a que não vale para o item, mostra-as para tirar.
  it('as duas que não combinam ficam marcadas, com o motivo; a que não vale para o item também', () => {
    const both = sheet(recruit(['protecao-leve'], { patente: 'agente-especial', equipmentModifications: { 'protecao-leve': ['reforcada', 'discreta-protecao'] } }), 'protecao-leve')
    expect(pick(both.mods, 'reforcada')).toMatchObject({ checked: true, reason: 'Não combina com Discreta: tire uma das duas (p. 62).' })
    expect(pick(both.mods, 'discreta-protecao')).toMatchObject({ checked: true, reason: 'Não combina com Reforçada: tire uma das duas (p. 62).' })
    expect(pick(both.mods, 'reforcada')).not.toHaveProperty('disabled', true)
    const rope = sheet(recruit(['corda'], { equipmentModifications: { corda: ['mira-laser'] } }), 'corda')
    expect(rope.modifiable).toBe(true)
    expect(rope.mods).toEqual([expect.objectContaining({ value: 'mira-laser', checked: true, reason: 'Não vale para esse item.' })])
  })

  // M22: o Kit de Perícia não dá bônus em perícia, e o Aprimorado e a Função Adicional não aparecem nele (p. 64).
  it('o Kit de Perícia só tem a Discreto e a Instrumental; o Aprimorado já aplicado fica, para tirar', () => {
    expect(sheet(recruit(['kit-pericia']), 'kit-pericia').mods.map(item => item.value)).toEqual(['discreto-acessorio', 'instrumental'])
    const old = sheet(recruit(['kit-pericia'], { patente: 'operador', equipmentModifications: { 'kit-pericia': ['aprimorado'] } }), 'kit-pericia')
    expect(pick(old.mods, 'aprimorado')).toMatchObject({ checked: true, reason: 'Não vale para esse item.' })
  })

  it('a modificação que tira o item da vaga fica apagada, com o motivo; a que passaria de IV também', () => {
    const revolver = sheet(recruit(['revolver']), 'revolver')
    expect(pick(revolver.mods, 'tatica')).toMatchObject({
      checked: false,
      disabled: true,
      reason: 'Sem vaga: Recruta não tem vaga de categoria II ou maior para 1 item.',
    })

    // A Proteção Pesada (II) com duas modificações já é IV.
    const heavy = sheet(recruit(['protecao-pesada'], { patente: 'agente-elite', equipmentModifications: { 'protecao-pesada': ['antibombas', 'blindada'] } }), 'protecao-pesada')
    expect(heavy.category).toBe('Categoria IV')
    expect(pick(heavy.mods, 'reforcada')).toMatchObject({ checked: false, disabled: true, reason: 'Passaria da categoria IV (p. 53).' })
    // Desmarcar sempre pode.
    expect(pick(heavy.mods, 'blindada')).toMatchObject({ checked: true })
    expect(pick(heavy.mods, 'blindada')).not.toHaveProperty('disabled', true)
  })

  it('o Aprimorado pela segunda vez: só com a Função Adicional, depois do primeiro', () => {
    const base = recruit(['vestimenta'], { patente: 'oficial-operacoes', equipmentModifications: { vestimenta: ['funcao-adicional'] } })
    expect(pick(sheet(base, 'vestimenta').mods, SECOND_APRIMORADO)).toMatchObject({
      name: 'Aprimorado, 2ª vez',
      checked: false,
      disabled: true,
      reason: 'Marque o Aprimorado antes.',
    })
    const once = { ...base, ...toggleModification(base, 'vestimenta', 'aprimorado') }
    expect(once.equipmentModifications.vestimenta).toEqual(['funcao-adicional', 'aprimorado'])
    expect(pick(sheet(once, 'vestimenta').mods, SECOND_APRIMORADO)).toMatchObject({ checked: false })
    expect(pick(sheet(once, 'vestimenta').mods, SECOND_APRIMORADO)).not.toHaveProperty('disabled', true)
    const twice = { ...once, ...toggleModification(once, 'vestimenta', SECOND_APRIMORADO) }
    expect(twice.equipmentModifications.vestimenta).toEqual(['funcao-adicional', 'aprimorado', 'aprimorado'])
    expect(pick(sheet(twice, 'vestimenta').mods, SECOND_APRIMORADO)).toMatchObject({ checked: true })
    expect(sheet(twice, 'vestimenta').category).toBe('Categoria IV')
    // Desmarcar o Aprimorado tira as duas; a segunda sai sozinha.
    expect({ ...twice, ...toggleModification(twice, 'vestimenta', SECOND_APRIMORADO) }.equipmentModifications.vestimenta).toEqual([
      'funcao-adicional',
      'aprimorado',
    ])
    expect({ ...twice, ...toggleModification(twice, 'vestimenta', 'aprimorado') }.equipmentModifications.vestimenta).toEqual(['funcao-adicional'])
  })

  it('a maldição de elemento oposto à marcada fica apagada, com o motivo (p. 144)', () => {
    const view = sheet(geared(), 'faca')
    expect(view.cursable).toBe(true)
    expect(view.cursesNote).toBeNull()
    expect(pick(view.curses, 'lancinante')).toMatchObject({ name: 'Lancinante', element: 'blood', checked: true })
    expect(pick(view.curses, 'lancinante')).not.toHaveProperty('reason')
    expect(pick(view.curses, 'ritualistica')).toMatchObject({
      checked: false,
      disabled: true,
      reason: 'Oposta a Lancinante, de Sangue: elementos opostos não ficam no mesmo item (p. 144).',
    })
    // Uma ficha de fora com as duas: as duas ficam marcadas, com o motivo, para tirar uma.
    const both = sheet(geared({ equipmentCurses: { faca: ['lancinante', 'ritualistica'], 'faca#2': ['antielemento'] } }), 'faca')
    expect(pick(both.curses, 'ritualistica')).toMatchObject({ checked: true, reason: 'Oposta a Lancinante (p. 144).' })
    expect(pick(both.curses, 'ritualistica')).not.toHaveProperty('disabled', true)
  })

  it('abaixo de Agente Especial, a lista de maldições só mostra as aplicadas, para tirar', () => {
    const operator = sheet(recruit(['faca'], { patente: 'operador' }), 'faca')
    expect(operator.curses).toEqual([])
    expect(operator.cursesNote).toBe('Item amaldiçoado só vai a Agente Especial ou acima (p. 144). Sua patente é Operador.')
    const cursed = sheet(recruit(['faca'], { patente: 'operador', equipmentCurses: { faca: ['lancinante'] } }), 'faca')
    expect(cursed.curses.map(item => [item.value, item.checked])).toEqual([['lancinante', true]])
  })
})
