import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'

/** As fichas dos testes da aba Regras (a tela e o modelo). */

/** Mago 3 (Escola de Evocação) com três truques e seis magias no grimório. */
export const WIZARD_3: CharacterDraft = {
  ...structuredClone(COMPLETE_DRAFT),
  name: 'Elminster',
  race: 'human',
  class: 'wizard',
  level: 3,
  abilityScores: { STR: 8, DEX: 14, CON: 13, INT: 15, WIS: 12, CHA: 10 },
  classChoices: { ...structuredClone(COMPLETE_DRAFT.classChoices), skills: ['arcana', 'history'], subclass: 'evocation' },
  spellChoices: {
    cantrips: ['fire-bolt', 'mage-hand', 'light'],
    spells: ['magic-missile', 'shield', 'sleep', 'detect-magic', 'misty-step'],
  },
}

/** Bruxo 3 (Corruptor) com a Dádiva do Pacto dada (e o que mais vier nas escolhas de progressão). */
export function warlock3(progressionChoices: Record<string, string[]>): CharacterDraft {
  return {
    ...structuredClone(COMPLETE_DRAFT),
    name: 'Morgana',
    class: 'warlock',
    level: 3,
    classChoices: {
      ...structuredClone(EMPTY_DRAFT.classChoices),
      skills: ['arcana', 'deception'],
      subclass: 'fiend',
      progressionChoices: { 'warlock-invocations-2': ['armadura-de-sombras', 'visao-diabolica'], ...progressionChoices },
    },
    spellChoices: { cantrips: ['eldritch-blast', 'chill-touch'], spells: [] },
  }
}

export const WARLOCK_TOME = warlock3({
  'warlock-pact-boon-3': ['pact-of-the-tome'],
  'warlock-pact-tome-cantrips-3': ['guidance', 'fire-bolt', 'sacred-flame'],
})

export const MAGIC_INITIATE = 'iniciado-em-magia'
const CLERIC_PICKS = { spellClass: 'cleric', cantrips: ['sacred-flame', 'guidance'], spells: ['cure-wounds'] }

/** Guerreiro 4 (meio-orc), sem conjuração de classe, com Iniciado em Magia de clérigo no 4º nível. */
export const FIGHTER_INITIATE: CharacterDraft = {
  ...structuredClone(COMPLETE_DRAFT),
  name: 'Brom',
  class: 'fighter',
  level: 4,
  classChoices: { ...structuredClone(COMPLETE_DRAFT.classChoices), fightingStyle: 'defense' },
  asiChoices: [{ kind: 'feat', featId: MAGIC_INITIATE }],
  featSelections: { [MAGIC_INITIATE]: CLERIC_PICKS },
}

export const RAGE = 'Fúria: em fúria, você não pode conjurar magias nem se concentrar nelas (pág. 48); entrar em fúria encerra a concentração.'

/** Krusk tiefling bárbaro 3: Taumaturgia e Repreensão Infernal, as magias inatas da raça. */
export const TIEFLING_BARBARIAN: CharacterDraft = { ...structuredClone(COMPLETE_DRAFT), race: 'tiefling', level: 3 }
