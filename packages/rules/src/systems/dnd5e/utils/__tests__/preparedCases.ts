import { EMPTY_DRAFT, type BaseAbilityScores, type CharacterDraft } from '../../types/character'
import { COMPLETE_DRAFT } from '../../../../test/fixtures'
import { getCantrips, getSpellsByLevel } from '../spellUtils'

/** As primeiras N de 1º nível da lista da classe, sem as que a lista de `avoid` também tem. */
export function firstSpells(classId: string, n: number, avoid?: string): string[] {
  return getSpellsByLevel(classId, 1)
    .filter(s => !avoid || !s.classes.some(c => c === avoid))
    .slice(0, n)
    .map(s => s.id)
}

/** Os primeiros N truques da lista da classe, sem os que a lista de `avoid` também tem. */
export function firstCantrips(classId: string, n: number, avoid?: string): string[] {
  return getCantrips(classId)
    .filter(s => !avoid || !s.classes.some(c => c === avoid))
    .slice(0, n)
    .map(s => s.id)
}

/**
 * O clérigo da Luz (as magias do domínio não estão na lista do clérigo, e nenhuma escolha repete),
 * com os truques do nível (3 até o 3º) e `prepared` magias marcadas. A Sabedoria base é 15: o anão
 * da colina a leva a 16 (+3), o exemplo do livro (p. 65); o meio-orc a deixa em 15 (+2).
 */
export function clericPreparing(
  level: number,
  prepared: number,
  { race = 'dwarf', subrace = 'hill-dwarf', wis = 15 }: { race?: string; subrace?: string | null; wis?: number } = {},
): CharacterDraft {
  return {
    ...structuredClone(COMPLETE_DRAFT),
    race,
    subrace,
    raceChoices: {},
    class: 'cleric',
    level,
    classChoices: { ...structuredClone(EMPTY_DRAFT.classChoices), skills: ['history', 'insight'], subclass: 'light-domain' },
    abilityScores: { STR: 13, DEX: 12, CON: 14, INT: 8, WIS: wis, CHA: 10 },
    spellChoices: { cantrips: firstCantrips('cleric', 3), spells: firstSpells('cleric', prepared) },
  }
}

/**
 * Clérigo 3 / druida 2 com Sabedoria 16 (a do anão da colina): cada classe prepara pela conta dela,
 * no nível que tem nela (p. 166) — o clérigo 6, o druida 5. Os truques e as magias do druida ficam
 * fora da lista do clérigo, para nenhuma repetir.
 */
export function clericDruidPreparing(clericPrepared: number, druidPrepared: number): CharacterDraft {
  return {
    ...clericPreparing(5, clericPrepared),
    multiclass: true,
    additionalClasses: [{
      classId: 'druid',
      level: 2,
      classChoices: { ...structuredClone(EMPTY_DRAFT.classChoices), subclass: 'circle-of-the-moon' },
      spellChoices: { cantrips: firstCantrips('druid', 2, 'cleric'), spells: firstSpells('druid', druidPrepared, 'cleric') },
      asiChoices: [],
      hpRolls: [],
    }],
  }
}

/** O paladino meio-orc com `prepared` magias marcadas; o Carisma não ganha bônus da raça. */
export function paladinPreparing(level: number, prepared: number, cha = 14): CharacterDraft {
  const scores: BaseAbilityScores = cha === 14
    ? { STR: 15, DEX: 10, CON: 13, INT: 8, WIS: 12, CHA: 14 }
    : { STR: 15, DEX: 13, CON: 14, INT: 12, WIS: 10, CHA: cha }
  return {
    ...structuredClone(COMPLETE_DRAFT),
    class: 'paladin',
    level,
    classChoices: {
      ...structuredClone(EMPTY_DRAFT.classChoices),
      skills: ['insight', 'religion'],
      fightingStyle: level >= 2 ? 'defense' : null,
      subclass: level >= 3 ? 'oath-of-devotion' : null,
    },
    abilityScores: scores,
    spellChoices: { cantrips: [], spells: firstSpells('paladin', prepared) },
  }
}

/**
 * O mago humano 3 com Inteligência 16 e o grimório cheio (6 + 2 por nível depois do 1º, p. 96): a
 * etapa pede o grimório, e ele prepara dele na mesa — nenhuma preparada a pedir.
 */
export function wizardWithSpellbook(): CharacterDraft {
  return {
    ...structuredClone(COMPLETE_DRAFT),
    race: 'human',
    subrace: null,
    raceChoices: {},
    class: 'wizard',
    level: 3,
    classChoices: { ...structuredClone(EMPTY_DRAFT.classChoices), skills: ['arcana', 'history'], subclass: 'evocation' },
    abilityScores: { STR: 8, DEX: 14, CON: 13, INT: 15, WIS: 12, CHA: 10 },
    spellChoices: { cantrips: firstCantrips('wizard', 3), spells: firstSpells('wizard', 10) },
  }
}

/** O leque do teste de cobertura dos motivos: abaixo, na conta e acima, em cada classe que prepara. */
export function preparedSpellDrafts(): CharacterDraft[] {
  return [
    ...[0, 1, 5, 6, 7].map(n => clericPreparing(3, n)),
    ...[0, 5].map(n => clericPreparing(3, n, { race: 'half-orc', subrace: null })),
    ...[0, 1].map(n => clericPreparing(1, n, { race: 'half-orc', subrace: null, wis: 8 })),
    clericDruidPreparing(4, 3),
    clericDruidPreparing(6, 3),
    clericDruidPreparing(6, 5),
    paladinPreparing(1, 0),
    ...[3, 4].map(n => paladinPreparing(5, n)),
    ...[0, 1].map(n => paladinPreparing(2, n, 8)),
    wizardWithSpellbook(),
  ]
}
