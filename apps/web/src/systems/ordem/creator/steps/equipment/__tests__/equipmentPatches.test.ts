import { describe, it, expect } from 'vitest'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import {
  addUnit,
  removeUnit,
  setAccessorySkill,
  setCurseChoice,
  setItemElement,
  setKitSkill,
  setWeaponSkill,
  toggleCurse,
  togglePower,
  type DraftPatch,
} from '../equipmentPatches'
import { geared, recruit } from './drafts'

const apply = (draft: OrdemCharacterDraft, patch: DraftPatch): OrdemCharacterDraft => ({ ...draft, ...patch })

describe('as mudanças da etapa Equipamento', () => {
  it('a unidade nova ganha o próximo nome livre e chega limpa', () => {
    const { patch, uid } = addUnit(recruit(['faca']), 'faca')
    expect(uid).toBe('faca#2')
    expect(patch.equipmentChoices).toEqual(['faca', 'faca#2'])
    // O que uma unidade de mesmo nome deixou (uma ficha de fora) não passa para a nova.
    const stale = recruit(['faca'], { equipmentCurses: { 'faca#2': ['lancinante'] }, equipmentCurseChoices: { 'faca#2:antielemento': 'blood' } })
    const added = apply(stale, addUnit(stale, 'faca').patch)
    expect(added.equipmentCurses).toEqual({})
    expect(added.equipmentCurseChoices).toEqual({})
    // O "Adicionar como" marca o item como o favorito do poder.
    expect(addUnit(recruit(), 'katana', 'favoriteWeapon').patch.favoriteWeapon).toBe('katana')
  })

  it('remover tira a unidade e tudo o que ela guardava; o que marca o item fica', () => {
    const draft = geared({ favoriteWeapon: 'faca', utilityBackpackItem: 'vestimenta' })
    const withoutFaca2 = apply(draft, removeUnit(draft, 'faca#2'))
    expect(withoutFaca2.equipmentChoices).toEqual(['faca', 'utensilio', 'vestimenta', 'kit-pericia', 'amarras-elemento'])
    expect(withoutFaca2.equipmentCurses).toEqual({ faca: ['lancinante'] })
    expect(withoutFaca2.equipmentCurseChoices).toEqual({})
    expect(withoutFaca2.favoriteWeapon).toBe('faca')

    const withoutVestimenta = apply(draft, removeUnit(draft, 'vestimenta'))
    expect(withoutVestimenta.equipmentModifications).toEqual({ utensilio: ['instrumental'] })
    expect(withoutVestimenta.accessorySkillChoices).toEqual({ utensilio: ['stealth'] })
    expect(withoutVestimenta.utilityBackpackItem).toBeNull()

    const withoutUtensilio = apply(draft, removeUnit(draft, 'utensilio'))
    expect(withoutUtensilio.kitSkillChoices).toEqual({ 'kit-pericia': 'medicine' })
    expect(apply(draft, removeUnit(draft, 'amarras-elemento')).equipmentElementChoices).toEqual({})
  })

  it('a perícia do acessório por espaço: desmarcar esvazia o espaço e mantém o do outro', () => {
    const draft = recruit(['vestimenta'], { equipmentModifications: { vestimenta: ['funcao-adicional'] } })
    const second = apply(draft, setAccessorySkill(draft, 'vestimenta', 1, 'diplomacy'))
    expect(second.accessorySkillChoices.vestimenta).toEqual(['', 'diplomacy'])
    const both = apply(second, setAccessorySkill(second, 'vestimenta', 0, 'stealth'))
    expect(both.accessorySkillChoices.vestimenta).toEqual(['stealth', 'diplomacy'])
    expect(apply(both, setAccessorySkill(both, 'vestimenta', 1, null)).accessorySkillChoices.vestimenta).toEqual(['stealth'])
    expect(apply(both, setAccessorySkill(both, 'vestimenta', 0, null)).accessorySkillChoices.vestimenta).toEqual(['', 'diplomacy'])
    const one = apply(both, setAccessorySkill(both, 'vestimenta', 1, null))
    expect(apply(one, setAccessorySkill(one, 'vestimenta', 0, null)).accessorySkillChoices).toEqual({})
  })

  it('o kit, o elemento, a escolha da maldição e a perícia de ataque: `null` (ou a automática) tira a chave', () => {
    const draft = geared()
    expect(apply(draft, setKitSkill(draft, 'kit-pericia', 'technology')).kitSkillChoices['kit-pericia']).toBe('technology')
    expect(apply(draft, setKitSkill(draft, 'kit-pericia', null)).kitSkillChoices).toEqual({ utensilio: 'crime' })
    expect(apply(draft, setItemElement(draft, 'amarras-elemento', 'death')).equipmentElementChoices).toEqual({ 'amarras-elemento': 'death' })
    expect(apply(draft, setItemElement(draft, 'amarras-elemento', null)).equipmentElementChoices).toEqual({})
    expect(apply(draft, setCurseChoice(draft, 'faca#2', 'antielemento', null)).equipmentCurseChoices).toEqual({})
    const occult = apply(draft, setWeaponSkill(draft, 'faca', 'occultism'))
    expect(occult.weaponSkillChoices).toEqual({ faca: 'occultism' })
    expect(apply(occult, setWeaponSkill(occult, 'faca', 'auto')).weaponSkillChoices).toEqual({})
  })

  it('a maldição tirada guarda a escolha dela: marcar de novo a traz de volta', () => {
    const draft = geared()
    const off = apply(draft, toggleCurse(draft, 'faca#2', 'antielemento'))
    expect(off.equipmentCurses).toEqual({ faca: ['lancinante'] })
    expect(off.equipmentCurseChoices).toEqual({ 'faca#2:antielemento': 'blood' })
    expect(apply(off, toggleCurse(off, 'faca#2', 'antielemento')).equipmentCurses['faca#2']).toEqual(['antielemento'])
  })

  it('os poderes: a Mochila escolhe a unidade; a Favorita, o item; marcar de novo tira', () => {
    const draft = geared()
    expect(togglePower(draft, 'vestimenta', 'backpack')).toEqual({ utilityBackpackItem: 'vestimenta' })
    expect(togglePower({ ...draft, utilityBackpackItem: 'vestimenta' }, 'vestimenta', 'backpack')).toEqual({ utilityBackpackItem: null })
    expect(togglePower(draft, 'faca#2', 'favoriteWeapon')).toEqual({ favoriteWeapon: 'faca' })
    expect(togglePower({ ...draft, favoriteWeapon: 'faca' }, 'faca', 'favoriteWeapon')).toEqual({ favoriteWeapon: null })
    expect(togglePower(draft, 'utensilio', 'favoriteEquipment')).toEqual({ favoriteEquipment: 'utensilio' })
    expect(togglePower(draft, 'faca', 'workTool')).toEqual({ workToolWeapon: 'faca' })
  })
})
