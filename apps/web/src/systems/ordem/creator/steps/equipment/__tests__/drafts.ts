import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { completeDraft } from '@rpg/rules/test/ordemFixtures'

/**
 * A ficha equipada do leque do motor (`loadouts`, que o pacote não exporta): seis unidades, cinco de
 * categoria II pela maldição ou pela modificação, na patente Oficial de Operações. Tem maldição com e
 * sem escolha, a Função Adicional, a Instrumental, o kit e o item de elemento, tudo escolhido.
 */
export function geared(overrides: Partial<OrdemCharacterDraft> = {}): OrdemCharacterDraft {
  return completeDraft({
    class: 'combatant',
    nex: 35,
    patente: 'oficial-operacoes',
    attributes: { agility: 2, strength: 3, intellect: 1, presence: 1, vigor: 2 },
    equipmentChoices: ['faca', 'faca#2', 'utensilio', 'vestimenta', 'kit-pericia', 'amarras-elemento'],
    equipmentCurses: { faca: ['lancinante'], 'faca#2': ['antielemento'] },
    equipmentCurseChoices: { 'faca#2:antielemento': 'blood' },
    equipmentModifications: { vestimenta: ['funcao-adicional'], utensilio: ['instrumental'] },
    accessorySkillChoices: { utensilio: ['stealth'], vestimenta: ['diplomacy', 'intimidation'] },
    kitSkillChoices: { 'kit-pericia': 'medicine', utensilio: 'crime' },
    equipmentElementChoices: { 'amarras-elemento': 'energy' },
    ...overrides,
  })
}

/** Um Combatente de NEX 5% (Força 1: 5 espaços, o dobro 10) na Recruta, com os itens dados. */
export function recruit(equipmentChoices: string[] = [], overrides: Partial<OrdemCharacterDraft> = {}): OrdemCharacterDraft {
  return completeDraft({ class: 'combatant', nex: 5, equipmentChoices, ...overrides })
}
