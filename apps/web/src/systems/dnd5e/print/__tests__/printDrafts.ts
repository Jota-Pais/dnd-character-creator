import { EMPTY_DRAFT, type CharacterDraft, type ClassEntry } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'

/** Uma classe da multiclasse, com as escolhas dadas. */
function added(classId: string, level: number, over: Partial<Omit<ClassEntry, 'classId' | 'level'>> = {}): ClassEntry {
  return {
    classId,
    level,
    classChoices: structuredClone(EMPTY_DRAFT.classChoices),
    spellChoices: { cantrips: [], spells: [] },
    asiChoices: [],
    hpRolls: [],
    ...over,
  }
}

/** Krusk, meio-orc bárbaro 1 marinheiro: a ficha completa dos testes. */
export const KRUSK: CharacterDraft = structuredClone(COMPLETE_DRAFT)

/** Krusk Arcano: bárbaro 2 / mago 1, com três truques e seis magias no grimório. */
export const KRUSK_ARCANO: CharacterDraft = {
  ...structuredClone(COMPLETE_DRAFT),
  name: 'Krusk Arcano',
  level: 3,
  abilityScores: { STR: 15, DEX: 12, CON: 14, INT: 13, WIS: 10, CHA: 8 },
  additionalClasses: [added('wizard', 1, {
    spellChoices: {
      cantrips: ['fire-bolt', 'light', 'mage-hand'],
      spells: ['shield', 'magic-missile', 'mage-armor', 'burning-hands', 'feather-fall', 'sleep'],
    },
  })],
  multiclass: true,
}

/**
 * Lyra, alta elfa barda 6 do Colégio do Conhecimento, a conjuradora pura: a Especialização (◉), o
 * Pau para Toda Obra, os Segredos Mágicos Adicionais, as Mãos Mágicas da raça repetidas nas da
 * classe e uma cota de malha comprada sem proficiência e sem a Força da tabela.
 */
export const LYRA: CharacterDraft = {
  ...structuredClone(COMPLETE_DRAFT),
  name: 'Lyra',
  level: 6,
  race: 'elf',
  subrace: 'high-elf',
  raceChoices: { cantrip: 'mage-hand', languages: ['dwarvish'] },
  class: 'bard',
  classChoices: {
    ...structuredClone(EMPTY_DRAFT.classChoices),
    skills: ['deception', 'persuasion', 'sleight-of-hand'],
    subclass: 'college-of-lore',
    expertiseItems: ['performance', 'persuasion'],
    tools: ['lute', 'flute', 'drum'],
    subclassExtras: { skills: ['arcana', 'history', 'insight'] },
    progressionChoices: { 'lore-magical-secrets-6': ['fireball', 'counterspell'] },
  },
  spellChoices: {
    cantrips: ['mage-hand', 'vicious-mockery', 'minor-illusion'],
    spells: ['healing-word', 'dissonant-whispers', 'faerie-fire', 'heroism', 'shatter', 'invisibility', 'suggestion', 'hypnotic-pattern', 'speak-with-dead'],
  },
  abilityScores: { STR: 8, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 15 },
  asiChoices: [{ kind: 'asi', abilities: ['CHA', 'CHA'] }],
  background: 'entertainer',
  backgroundChoices: { tools: ['lyre'] },
  equipment: {
    method: 'wealth',
    classResolutions: [],
    rolledGold: 125,
    purchasedItems: [
      { itemId: 'chain-mail', quantity: 1, source: 'purchased' },
      { itemId: 'rapier', quantity: 1, source: 'purchased' },
    ],
  },
}

/**
 * Zariel, tiefling guerreira 5 (Mestre de Batalha, Estilo Defesa) / bruxa 2 (Corruptor), com o
 * Iniciado em Magia de clérigo no 4º nível de guerreira: as manobras com a CD, as invocações, a Magia
 * de Pacto, o Ataque Extra, as magias inatas da raça, a resistência a fogo e os idiomas exóticos do
 * sábio, com a Especialidade dele para o lápis.
 */
export const ZARIEL: CharacterDraft = {
  ...structuredClone(COMPLETE_DRAFT),
  name: 'Zariel',
  level: 7,
  race: 'tiefling',
  subrace: null,
  raceChoices: {},
  class: 'fighter',
  classChoices: {
    ...structuredClone(EMPTY_DRAFT.classChoices),
    skills: ['athletics', 'intimidation'],
    subclass: 'battle-master',
    fightingStyle: 'defense',
    subclassExtras: { tools: ['smiths-tools'] },
    progressionChoices: { 'battle-master-maneuvers-3': ['aparar', 'ataque-de-precisao', 'ataque-ameacador'] },
  },
  abilityScores: { STR: 15, DEX: 12, CON: 14, INT: 8, WIS: 10, CHA: 13 },
  asiChoices: [{ kind: 'feat', featId: 'iniciado-em-magia' }],
  featSelections: { 'iniciado-em-magia': { spellClass: 'cleric', cantrips: ['sacred-flame', 'guidance'], spells: ['cure-wounds'] } },
  additionalClasses: [added('warlock', 2, {
    classChoices: {
      ...structuredClone(EMPTY_DRAFT.classChoices),
      subclass: 'the-fiend',
      progressionChoices: { 'warlock-invocations-2': ['explosao-agonizante', 'armadura-de-sombras'] },
    },
    spellChoices: { cantrips: ['eldritch-blast', 'minor-illusion'], spells: ['hex', 'armor-of-agathys', 'witch-bolt'] },
  })],
  multiclass: true,
  background: 'sage',
  backgroundChoices: { languages: ['draconic', 'abyssal'] },
  equipment: {
    method: 'wealth',
    classResolutions: [],
    rolledGold: 175,
    purchasedItems: [
      { itemId: 'chain-mail', quantity: 1, source: 'purchased' },
      { itemId: 'shield', quantity: 1, source: 'purchased' },
      { itemId: 'longsword', quantity: 1, source: 'purchased' },
    ],
  },
}
