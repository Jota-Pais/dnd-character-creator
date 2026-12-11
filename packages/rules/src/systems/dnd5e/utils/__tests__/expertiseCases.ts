/**
 * A Especialização (ladino, p. 91) e a Aptidão (bardo, p. 54) certas, faltando, sobrando (o nível
 * baixou depois) e as que deixaram de valer: sem a proficiência, já dobrada por outra fonte (o
 * Domínio do Conhecimento, a classe anterior da multiclasse, p. 175) e fora do que a característica
 * alcança (ficha importada). Os mesmos casos do branch `grimorio` (draftCorpus.ts), que já tem a
 * regra no motor.
 */
import { EMPTY_DRAFT, type CharacterDraft, type ClassEntry } from '../../types/character'
import { COMPLETE_DRAFT } from '../../../../test/fixtures'

function draft(over: Partial<CharacterDraft>): CharacterDraft {
  return { ...structuredClone(COMPLETE_DRAFT), ...over }
}

function entry(over: Partial<ClassEntry> & { classId: string }): ClassEntry {
  return {
    level: 1,
    classChoices: structuredClone(EMPTY_DRAFT.classChoices),
    spellChoices: { cantrips: [], spells: [] },
    asiChoices: [],
    hpRolls: [],
    ...over,
  }
}

/** As fichas de `expertiseCases`, para o leque das pendências. */
export function expertiseDrafts(): CharacterDraft[] {
  return Object.values(expertiseCases())
}

/** As fichas, pelo nome do caso. */
export function expertiseCases() {
  const rogue = (expertiseItems: string[], level = 1) => draft({
    class: 'rogue', level,
    classChoices: {
      ...EMPTY_DRAFT.classChoices,
      skills: ['stealth', 'deception', 'insight', 'investigation'], expertiseItems, subclass: level >= 3 ? 'thief' : null,
    },
  })
  const bard = (expertiseItems: string[], level: number, background = 'sailor') => draft({
    class: 'bard', level, background,
    classChoices: {
      ...EMPTY_DRAFT.classChoices,
      skills: ['acrobatics', 'history', 'performance'], tools: ['lute', 'flute', 'drum'], expertiseItems,
      subclass: level >= 3 ? 'college-of-valor' : null,
    },
  })
  const clericRogue = (rogueExpertise: string[]) => draft({
    class: 'cleric', level: 2,
    abilityScores: { STR: 8, DEX: 13, CON: 12, INT: 10, WIS: 15, CHA: 14 },
    classChoices: {
      ...EMPTY_DRAFT.classChoices, skills: ['insight', 'medicine'],
      subclass: 'knowledge-domain', subclassExtras: { skills: ['arcana', 'history'], languages: ['elvish', 'dwarvish'] },
    },
    additionalClasses: [entry({ classId: 'rogue', classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['stealth'], expertiseItems: rogueExpertise } })],
    multiclass: true,
  })
  const bardRogue = (rogueExpertise: string[]) => draft({
    class: 'bard', level: 4,
    abilityScores: { STR: 8, DEX: 14, CON: 12, INT: 10, WIS: 13, CHA: 15 },
    classChoices: {
      ...EMPTY_DRAFT.classChoices,
      skills: ['acrobatics', 'deception', 'performance'], tools: ['lute', 'flute', 'drum'],
      expertiseItems: ['acrobatics', 'deception'], subclass: 'college-of-valor',
    },
    additionalClasses: [entry({ classId: 'rogue', classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['stealth'], expertiseItems: rogueExpertise } })],
    multiclass: true,
  })
  return {
    rogue: rogue(['stealth', 'thieves-tools']),
    rogueMissing: rogue(['stealth']),
    rogueBackgroundSkill: rogue(['stealth', 'athletics']),
    rogueNotProficient: rogue(['stealth', 'arcana']),
    rogueExcess: rogue(['stealth', 'deception', 'insight', 'thieves-tools']),
    rogue6: rogue(['stealth', 'deception', 'insight', 'thieves-tools'], 6),
    rogueTwice: rogue(['stealth', 'stealth']),
    rogueNotEligible: rogue(['stealth', 'lute']),
    bard: bard(['acrobatics', 'history'], 3),
    bardTooEarly: bard(['acrobatics', 'history'], 2),
    bardThievesTools: { ...bard(['acrobatics', 'thieves-tools'], 3, 'criminal'), backgroundChoices: { tools: ['dice-set'] } },
    bardNotProficient: bard(['acrobatics', 'persuasion'], 3),
    clericRogue: clericRogue(['stealth', 'insight']),
    clericRogueDoubled: clericRogue(['stealth', 'arcana']),
    bardRogue: bardRogue(['stealth', 'perception']),
    bardRogueDoubled: bardRogue(['stealth', 'acrobatics']),
    barbarianWithExpertise: draft({ classChoices: { ...COMPLETE_DRAFT.classChoices, expertiseItems: ['survival'] } }),
  }
}
