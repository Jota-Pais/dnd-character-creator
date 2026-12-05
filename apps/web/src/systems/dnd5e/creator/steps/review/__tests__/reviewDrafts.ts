import { EMPTY_DRAFT, type CharacterDraft, type ClassEntry } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'

/** Uma classe da multiclasse, sem escolha nenhuma ainda. */
export const added = (classId: string, level: number): ClassEntry => ({
  classId,
  level,
  classChoices: structuredClone(EMPTY_DRAFT.classChoices),
  spellChoices: { cantrips: [], spells: [] },
  asiChoices: [],
  hpRolls: [],
})

/**
 * Alto Elfo maga com as Mãos Mágicas da raça repetidas na classe e uma cota de malha comprada, sem
 * proficiência: a ficha fecha, com os dois avisos que não travam.
 */
export const THALINDRA: CharacterDraft = {
  ...structuredClone(COMPLETE_DRAFT),
  name: 'Thalindra',
  race: 'elf',
  subrace: 'high-elf',
  raceChoices: { cantrip: 'mage-hand', languages: ['dwarvish'] },
  class: 'wizard',
  classChoices: { ...structuredClone(EMPTY_DRAFT.classChoices), skills: ['investigation', 'insight'] },
  spellChoices: { cantrips: ['mage-hand', 'fire-bolt', 'light'], spells: ['shield', 'magic-missile', 'sleep', 'detect-magic', 'mage-armor', 'feather-fall'] },
  abilityScores: { STR: 8, DEX: 14, CON: 13, INT: 15, WIS: 12, CHA: 10 },
  background: 'sage',
  backgroundChoices: { languages: ['giant', 'goblin'] },
  equipment: { method: 'wealth', classResolutions: [], rolledGold: 100, purchasedItems: [{ itemId: 'chain-mail', quantity: 1, source: 'purchased' }] },
}

/** Krusk no 3º nível, com o Caminho do Furioso, pelos dados: o 2º rolou 3, o 3º ainda não. */
export const KRUSK_3: CharacterDraft = {
  ...structuredClone(COMPLETE_DRAFT),
  level: 3,
  classChoices: { ...structuredClone(COMPLETE_DRAFT.classChoices), subclass: 'berserker' },
  hpMethod: 'roll',
  hpRolls: [3],
}
