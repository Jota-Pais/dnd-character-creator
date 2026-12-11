/**
 * Fichas para os testes das pendências: os construtores (`draft`, `entry`) e um leque grande de
 * fichas completas, em branco e meio preenchidas em cada classe, raça, antecedente e talento, com os
 * casos que já deram problema (perícia repetida, Segredos Mágicos, Dádiva do Pacto, totens). As
 * pendências por área do draft (pendingReasons.test.ts) e as por etapa do criador
 * (creatorSteps.test.ts) passam pelo mesmo leque.
 */
import { EMPTY_DRAFT, type CharacterDraft, type ClassEntry } from '../../types/character'
import { COMPLETE_DRAFT } from '../../../../test/fixtures'
import { CLASSES } from '../classUtils'
import { RACES } from '../raceUtils'
import { BACKGROUNDS } from '../backgroundUtils'
import { getSpellsByClass } from '../spellUtils'
import { ifProficientDrafts } from './equipmentCases'
import { preparedSpellDrafts } from './preparedCases'

export function draft(over: Partial<CharacterDraft>): CharacterDraft {
  return { ...structuredClone(COMPLETE_DRAFT), ...over }
}

export function entry(over: Partial<ClassEntry> & { classId: string }): ClassEntry {
  return {
    level: 1,
    classChoices: structuredClone(EMPTY_DRAFT.classChoices),
    spellChoices: { cantrips: [], spells: [] },
    asiChoices: [],
    hpRolls: [],
    ...over,
  }
}

/** Monge 2 / Druida 1 com a ferramenta do monge escolhida (p. 164: o druida adicional não dá ferramenta). */
export function monkDruidDraft(tools: string[], background: string): CharacterDraft {
  return draft({
    class: 'monk', level: 3, background,
    abilityScores: { STR: 8, DEX: 15, CON: 13, INT: 10, WIS: 14, CHA: 12 },
    classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['acrobatics', 'stealth'], tools },
    additionalClasses: [entry({ classId: 'druid' })],
    multiclass: true,
  })
}

/** Humano Variante com Perito (ferramentas à escolha) e o druida como classe adicional. */
export function peritoDruidDraft(tools: string[]): CharacterDraft {
  return draft({
    race: 'human', subrace: 'variant-human', level: 2,
    abilityScores: { STR: 15, DEX: 14, CON: 13, INT: 10, WIS: 13, CHA: 8 },
    raceChoices: { abilityBonuses: ['STR', 'WIS'], skills: ['insight'], languages: ['elvish'], feat: 'perito' },
    featSelections: { perito: { skills: ['nature', 'stealth'], tools } },
    additionalClasses: [entry({ classId: 'druid' })],
    multiclass: true,
  })
}

export const paladin2: CharacterDraft = draft({
  class: 'paladin', level: 2,
  classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['insight', 'religion'] },
  spellChoices: { cantrips: [], spells: ['bless'] },
})

/** Um leque de fichas — completas, em branco e meio preenchidas em cada classe/raça/antecedente. */
export function corpus(): CharacterDraft[] {
  const out: CharacterDraft[] = [structuredClone(EMPTY_DRAFT), structuredClone(COMPLETE_DRAFT), paladin2]
  for (const cls of CLASSES) {
    for (const level of [1, 2, 3, 4, 6, 8, 10, 14, 20]) {
      const base = draft({ class: cls.id, level, classChoices: structuredClone(EMPTY_DRAFT.classChoices) })
      out.push(base)
      const sub = cls.subclasses[0]
      out.push(draft({
        class: cls.id, level,
        classChoices: { ...EMPTY_DRAFT.classChoices, skills: cls.skillChoices.from.slice(0, cls.skillChoices.count), subclass: sub?.id ?? null },
        equipment: { method: 'standard', classResolutions: [], rolledGold: null, purchasedItems: [] },
      }))
      for (const s of cls.subclasses) {
        out.push(draft({ class: cls.id, level, classChoices: { ...EMPTY_DRAFT.classChoices, subclass: s.id } }))
      }
    }
    // Como classe adicional, com pré-requisito reprovado (atributos baixos) e aprovado.
    out.push(draft({
      class: 'fighter', level: 5,
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['acrobatics', 'history'], fightingStyle: 'defense', subclass: 'champion' },
      abilityScores: { STR: 8, DEX: 8, CON: 8, INT: 8, WIS: 8, CHA: 8 },
      abilityMethod: 'custom',
      additionalClasses: [entry({ classId: cls.id, level: 2 })],
      multiclass: true,
    }))
  }
  for (const race of RACES) {
    out.push(draft({ race: race.id, subrace: null, raceChoices: {} }))
    for (const sub of race.subraces) out.push(draft({ race: race.id, subrace: sub.id, raceChoices: {} }))
  }
  for (const feat of ['perito', 'poliglota', 'mestre-de-armas', 'atleta', 'resiliente', 'adepto-marcial', 'iniciado-em-magia', 'adepto-elemental']) {
    out.push(draft({ race: 'human', subrace: 'variant-human', raceChoices: { abilityBonuses: ['STR', 'DEX'], skills: ['insight'], feat } }))
    out.push(draft({ level: 4, asiChoices: [{ kind: 'feat', featId: feat }] }))
    out.push(draft({ level: 4, asiChoices: [{ kind: 'feat', featId: feat, abilities: ['STR'] }] }))
  }
  for (const bg of BACKGROUNDS) out.push(draft({ background: bg.id, backgroundChoices: {} }))
  out.push(
    draft({ abilityMethod: 'standard-array', abilityScores: { STR: 15, DEX: 15, CON: 13, INT: 12, WIS: 10, CHA: 8 } }),
    draft({ abilityMethod: 'point-buy', abilityScores: { STR: 15, DEX: 15, CON: 15, INT: 15, WIS: 15, CHA: 15 } }),
    draft({ abilityMethod: 'point-buy', abilityScores: { STR: 15, DEX: 15, CON: 15, INT: 8, WIS: 8, CHA: 8 } }),
    draft({ abilityMethod: 'roll', rolledValues: [10, 11, 12] }),
    draft({ abilityMethod: 'roll', rolledValues: [10, 11, 12, 13, 14, 15] }),
    draft({ abilityMethod: 'custom', abilityScores: { STR: 20, DEX: 15, CON: 13, INT: 12, WIS: 10, CHA: 8 } }),
    draft({ abilityScores: { STR: 15, DEX: null, CON: 13, INT: 12, WIS: 10, CHA: 8 } }),
    draft({ level: 4, asiChoices: [{ kind: 'asi', abilities: ['STR'] }] }),
    draft({ level: 8, abilityMethod: 'custom', abilityScores: { STR: 18, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 }, asiChoices: [{ kind: 'asi', abilities: ['STR', 'STR'] }, { kind: 'asi', abilities: ['STR', 'STR'] }] }),
    draft({ level: 4, additionalClasses: [entry({ classId: 'fighter', level: 4 })], multiclass: true }),
    draft({ equipment: { method: 'wealth', classResolutions: [], rolledGold: null, purchasedItems: [] } }),
    draft({ class: null, equipment: { method: 'standard', classResolutions: [], rolledGold: null, purchasedItems: [] } }),
    draft({ class: 'fighter', equipment: { method: 'standard', classResolutions: [{ optionIndex: 0, pickedIds: [] }, { optionIndex: 1, pickedIds: ['longsword'] }], rolledGold: null, purchasedItems: [] } }),
    draft({
      class: 'fighter', level: 8,
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['acrobatics', 'history'], fightingStyle: 'defense', subclass: 'eldritch-knight' },
      spellChoices: { cantrips: ['fire-bolt', 'light'], spells: ['magic-missile', 'sleep', 'charm-person', 'fog-cloud', 'shield', 'burning-hands'] },
    }),
  )
  out.push(...bardSecretsDrafts(), ...pactBoonDrafts(), ...draconicAncestorDrafts(), ...totemWarriorDrafts(), ...martialAdeptDrafts(), ...magicInitiateDrafts())
  out.push(...repeatedProficiencyDrafts(), ...repeatedFeatDrafts(), ...chosenCantripDrafts(), ...expertiseDrafts(), ...ifProficientDrafts(), ...preparedSpellDrafts())
  return out
}

/**
 * O truque escolhido na raça (o Alto Elfo, da lista de mago) e na subclasse (o Acólito da
 * Natureza, de druida): sem, da lista, de outra lista, magia que não é truque e o texto livre do
 * campo de antes do seletor — na classe inicial e na adicional.
 */
export function chosenCantripDrafts(): CharacterDraft[] {
  const highElf = (cantrip?: string) => draft({
    race: 'elf', subrace: 'high-elf',
    raceChoices: { languages: ['dwarvish'], ...(cantrip ? { cantrip } : {}) },
  })
  const nature = (cantrip?: string) => ({
    ...structuredClone(EMPTY_DRAFT.classChoices),
    subclass: 'nature-domain',
    subclassExtras: { skills: ['nature'], ...(cantrip ? { cantrip } : {}) },
  })
  const cantrips = [undefined, 'druidcraft', 'fire-bolt', 'cure-wounds', 'Arte Druídica']
  return [
    ...[undefined, 'fire-bolt', 'sacred-flame', 'sleep'].map(highElf),
    ...cantrips.map(c => draft({ class: 'cleric', classChoices: { ...nature(c), skills: ['insight', 'medicine'] } })),
    ...cantrips.map(c => draft({
      class: 'fighter', level: 3,
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['acrobatics', 'history'], fightingStyle: 'defense' },
      additionalClasses: [entry({ classId: 'cleric', classChoices: nature(c) })],
      multiclass: true,
    })),
  ]
}

export const ALERT = { kind: 'feat' as const, featId: 'alerta' }

export const VARIANT_HUMAN_ALERT: Partial<CharacterDraft> = {
  race: 'human', subrace: 'variant-human',
  raceChoices: { abilityBonuses: ['STR', 'DEX'], skills: ['insight'], languages: ['elvish'], feat: 'alerta' },
}

/**
 * O mesmo talento em dois espaços (p. 167), com e sem a repetição: nos Incrementos do bárbaro 8, no
 * Humano Variante e num Incremento, entre as classes da multiclasse, o Adepto Elemental (que o livro
 * deixa repetir) e o espaço que o nível ainda não alcança.
 */
export function repeatedFeatDrafts(): CharacterDraft[] {
  const adept = { kind: 'feat' as const, featId: 'adepto-elemental' }
  return [
    draft({ level: 8, asiChoices: [ALERT, ALERT] }),
    draft({ level: 8, asiChoices: [ALERT, { kind: 'feat', featId: 'sortudo' }] }),
    draft({ level: 4, asiChoices: [ALERT, ALERT] }),
    draft({ ...VARIANT_HUMAN_ALERT, level: 4, asiChoices: [ALERT] }),
    draft({ level: 8, asiChoices: [adept, adept], featSelections: { 'adepto-elemental': { damageType: 'fire' } } }),
    draft({ level: 8, asiChoices: [ALERT], additionalClasses: [entry({ classId: 'fighter', level: 4, asiChoices: [ALERT] })], multiclass: true }),
  ]
}

/**
 * Perícia e ferramenta repetidas entre fontes (p. 125), com e sem a repetição: na lista da classe
 * (pelo antecedente e pela raça), na subclasse, na classe da multiclasse, na raça, no antecedente e
 * no talento (pelo espaço de ASI e pelo Humano Variante). O Domínio do Conhecimento repete sem
 * pendência.
 */
export function repeatedProficiencyDrafts(): CharacterDraft[] {
  const fighter = (skills: string[], background: string) => draft({
    class: 'fighter', background,
    classChoices: { ...EMPTY_DRAFT.classChoices, skills, fightingStyle: 'defense' },
  })
  const bard = (subclassSkills: string[], bgTools: string[]) => draft({
    class: 'bard', level: 3, background: 'entertainer', backgroundChoices: { tools: bgTools },
    classChoices: {
      ...EMPTY_DRAFT.classChoices,
      skills: ['acrobatics', 'deception', 'insight'], tools: ['lute', 'flute', 'drum'], expertiseItems: ['deception', 'insight'],
      subclass: 'college-of-lore', subclassExtras: { skills: subclassSkills },
    },
  })
  const halfElf = (skills: string[]) => draft({
    race: 'half-elf', background: 'acolyte',
    raceChoices: { abilityBonuses: ['STR', 'DEX'], skills, languages: ['dwarvish'] },
  })
  const peritoAsi = (skills: string[]) => draft({ level: 4, asiChoices: [{ kind: 'feat', featId: 'perito' }], featSelections: { perito: { skills } } })
  const peritoRace = (skills: string[]) => draft({
    race: 'human', subrace: 'variant-human',
    raceChoices: { abilityBonuses: ['STR', 'DEX'], skills: ['insight'], languages: ['elvish'], feat: 'perito' },
    featSelections: { perito: { skills } },
  })
  const dwarf = (tools: string[]) => draft({
    race: 'dwarf', subrace: 'hill-dwarf', raceChoices: { tools: ['smiths-tools'] },
    class: 'fighter', level: 3,
    classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['acrobatics', 'history'], fightingStyle: 'defense', subclass: 'battle-master', subclassExtras: { tools } },
  })
  const ranger = (skills: string[]) => draft({
    class: 'barbarian', level: 3,
    abilityScores: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 13, CHA: 8 },
    additionalClasses: [entry({ classId: 'ranger', level: 2, classChoices: { ...EMPTY_DRAFT.classChoices, skills, fightingStyle: 'archery' } })],
    multiclass: true,
  })
  return [
    fighter(['athletics', 'perception'], 'sailor'),
    fighter(['athletics', 'perception'], 'acolyte'),
    fighter(['intimidation', 'history'], 'acolyte'),
    draft({ classChoices: { ...COMPLETE_DRAFT.classChoices, skills: ['intimidation', 'survival'] } }),
    bard(['deception', 'arcana', 'history'], ['viol']),
    bard(['arcana', 'history', 'nature'], ['lute']),
    bard(['arcana', 'history', 'nature'], ['viol']),
    draft({
      class: 'cleric', background: 'sage',
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['insight', 'medicine'], subclass: 'knowledge-domain', subclassExtras: { skills: ['arcana', 'history'], languages: ['elvish', 'dwarvish'] } },
    }),
    halfElf(['insight', 'stealth']),
    halfElf(['arcana', 'stealth']),
    peritoAsi(['athletics', 'stealth', 'arcana']),
    peritoAsi(['nature', 'stealth', 'arcana']),
    peritoRace(['insight', 'stealth', 'arcana']),
    peritoRace(['nature', 'stealth', 'arcana']),
    dwarf(['smiths-tools']),
    dwarf(['masons-tools']),
    ranger(['survival']),
    ranger(['stealth']),
    // Druida como classe adicional: não dá ferramenta (p. 164), então o Kit de Herbalismo do Perito
    // só repete quando outra fonte o dá de fato (Eremita). O monge escolhe ferramenta de artesão ou
    // instrumento musical (p. 103): o Kit de Herbalismo dele fica marcado, com o motivo.
    monkDruidDraft(['lute'], 'sailor'),
    monkDruidDraft(['herbalism-kit'], 'sailor'),
    monkDruidDraft(['herbalism-kit'], 'hermit'),
    rockGnomeMonk(['tinkers-tools']),
    rockGnomeMonk(['brewers-tools']),
    peritoDruidDraft(['herbalism-kit']),
    peritoDruidDraft(['navigators-tools']),
  ]
}

/** Monge gnomo das rochas: as Ferramentas de Funileiro já vêm da sub-raça (p. 37). */
function rockGnomeMonk(tools: string[]): CharacterDraft {
  return draft({
    race: 'gnome', subrace: 'rock-gnome', class: 'monk',
    classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['acrobatics', 'stealth'], tools },
  })
}

/**
 * A Especialização (ladino, p. 91) e a Aptidão (bardo, p. 54) certas, faltando, sobrando (o nível
 * baixou depois) e as que deixaram de valer: sem a proficiência, já dobrada por outra fonte (o
 * Domínio do Conhecimento, a classe anterior da multiclasse, p. 175) e fora do que a característica
 * alcança (ficha importada).
 */
export function expertiseDrafts(): CharacterDraft[] {
  return Object.values(expertiseCases())
}

/** As fichas de `expertiseDrafts`, pelo nome do caso. */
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

/**
 * Adepto Marcial (p. 167) sem, com uma, com duas manobras e com uma que o Mestre de Batalha já
 * ensina — pelo espaço de ASI e pelo Humano Variante, com e sem o arquétipo.
 */
export function martialAdeptDrafts(): CharacterDraft[] {
  const out: CharacterDraft[] = []
  const picks: (string[] | undefined)[] = [undefined, ['aparar'], ['aparar', 'ataque-de-precisao'], ['ataque-de-precisao', 'contra-atacar']]
  const fighter = (subclass: string) => ({
    class: 'fighter', level: 4,
    classChoices: {
      ...structuredClone(EMPTY_DRAFT.classChoices),
      skills: ['acrobatics', 'history'], fightingStyle: 'defense', subclass,
      progressionChoices: { 'battle-master-maneuvers-3': ['aparar', 'derrubar', 'inspirar'] },
    },
  })
  for (const maneuvers of picks) {
    const featSelections: CharacterDraft['featSelections'] = maneuvers ? { 'adepto-marcial': { maneuvers } } : {}
    out.push(draft({ level: 4, asiChoices: [{ kind: 'feat', featId: 'adepto-marcial' }], featSelections }))
    for (const subclass of ['battle-master', 'champion']) {
      out.push(draft({ ...fighter(subclass), asiChoices: [{ kind: 'feat', featId: 'adepto-marcial' }], featSelections }))
      out.push(draft({
        ...fighter(subclass),
        race: 'human', subrace: 'variant-human',
        raceChoices: { abilityBonuses: ['STR', 'DEX'], skills: ['insight'], feat: 'adepto-marcial' },
        featSelections,
      }))
    }
  }
  return out
}

/**
 * Iniciado em Magia (p. 170) sem classe, com classe fora do talento, com escolhas faltando, com
 * magia de outra lista e completo — pelo espaço de ASI e pelo Humano Variante, num bárbaro e num
 * mago (truque repetido com o da classe: aviso, não pendência).
 */
export function magicInitiateDrafts(): CharacterDraft[] {
  const out: CharacterDraft[] = []
  const picks: (CharacterDraft['featSelections'][string] | undefined)[] = [
    undefined,
    { spellClass: 'paladin', spells: ['cure-wounds'] },
    { spellClass: 'wizard' },
    { spellClass: 'wizard', cantrips: ['fire-bolt'] },
    { spellClass: 'wizard', cantrips: ['fire-bolt', 'light'], spells: ['cure-wounds'] },
    { spellClass: 'wizard', cantrips: ['fire-bolt', 'light'], spells: ['sleep'] },
    { spellClass: 'cleric', cantrips: ['sacred-flame', 'guidance'], spells: ['cure-wounds'] },
  ]
  const wizard = {
    class: 'wizard',
    classChoices: { ...structuredClone(EMPTY_DRAFT.classChoices), skills: ['arcana', 'history'] },
    spellChoices: { cantrips: ['fire-bolt', 'light', 'mage-hand'], spells: ['sleep', 'shield'] },
  }
  for (const selections of picks) {
    const featSelections: CharacterDraft['featSelections'] = selections ? { 'iniciado-em-magia': selections } : {}
    for (const cls of [{}, wizard]) {
      out.push(draft({ ...cls, level: 4, asiChoices: [{ kind: 'feat', featId: 'iniciado-em-magia' }], featSelections }))
      out.push(draft({
        ...cls,
        race: 'human', subrace: 'variant-human',
        raceChoices: { abilityBonuses: ['STR', 'DEX'], skills: ['insight'], feat: 'iniciado-em-magia' },
        featSelections,
      }))
    }
  }
  return out
}

/**
 * Feiticeiros da Linhagem Dracônica sem e com o Ancestral Dracônico (p. 80), e com a escolha
 * guardada de quando eram dracônicos mas hoje na Magia Selvagem — na classe primária e como
 * classe da multiclasse.
 */
export function draconicAncestorDrafts(): CharacterDraft[] {
  const out: CharacterDraft[] = []
  const variants: [string, Record<string, string[]>][] = [
    ['draconic-bloodline', {}],
    ['draconic-bloodline', { 'draconic-ancestor-1': ['red'] }],
    ['wild-magic', { 'draconic-ancestor-1': ['red'] }],
  ]
  for (const level of [1, 6]) {
    for (const [subclass, progressionChoices] of variants) {
      const classChoices = { ...structuredClone(EMPTY_DRAFT.classChoices), skills: ['arcana', 'persuasion'], subclass, progressionChoices }
      out.push(draft({ class: 'sorcerer', level, classChoices }))
      out.push(draft({
        level: level + 1,
        abilityMethod: 'custom',
        abilityScores: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 13 },
        additionalClasses: [entry({ classId: 'sorcerer', level, classChoices: { ...classChoices, skills: [] } })],
        multiclass: true,
      }))
    }
  }
  return out
}

/**
 * Guerreiros Totêmicos (p. 50) com nenhuma, uma, duas e as três escolhas de animal — Totem
 * Espiritual (3º), Aspecto da Besta (6º), Sintonia Totêmica (14º) — nos níveis em que cada uma é
 * liberada, na classe primária e como classe da multiclasse.
 */
export function totemWarriorDrafts(): CharacterDraft[] {
  const variants: Record<string, string[]>[] = [
    {},
    { 'totem-warrior-totem-3': ['bear'] },
    { 'totem-warrior-totem-3': ['bear'], 'totem-warrior-aspect-6': ['eagle'] },
    { 'totem-warrior-totem-3': ['bear'], 'totem-warrior-aspect-6': ['eagle'], 'totem-warrior-attunement-14': ['wolf'] },
    { 'totem-warrior-totem-3': ['bear', 'wolf'] },
  ]
  const out: CharacterDraft[] = []
  for (const level of [3, 6, 14]) {
    for (const progressionChoices of variants) {
      const classChoices = { ...structuredClone(COMPLETE_DRAFT.classChoices), subclass: 'totem-warrior', progressionChoices }
      out.push(draft({ class: 'barbarian', level, classChoices }))
      out.push(draft({
        class: 'fighter', level: level + 1,
        classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['acrobatics', 'history'], fightingStyle: 'defense', subclass: 'champion' },
        abilityMethod: 'custom',
        abilityScores: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 },
        additionalClasses: [entry({ classId: 'barbarian', level, classChoices: { ...classChoices, skills: [] } })],
        multiclass: true,
      }))
    }
  }
  return out
}

/**
 * Bruxos com e sem Dádiva do Pacto (p. 58-59): sem pacto, cada pacto, Tomo com os truques
 * faltando/completos/com magia de 1º nível, invocação com e sem o pacto que ela exige — na classe
 * primária e como classe da multiclasse.
 */
export function pactBoonDrafts(): CharacterDraft[] {
  const base = { 'warlock-invocations-2': ['armadura-de-sombras', 'visao-diabolica'] }
  const variants: Record<string, string[]>[] = [
    base,
    { ...base, 'warlock-pact-boon-3': ['pact-of-the-blade'] },
    { ...base, 'warlock-pact-boon-3': ['pact-of-the-chain'], 'warlock-pact-tome-cantrips-3': ['guidance'] },
    { ...base, 'warlock-pact-boon-3': ['pact-of-the-tome'] },
    { ...base, 'warlock-pact-boon-3': ['pact-of-the-tome'], 'warlock-pact-tome-cantrips-3': ['guidance', 'fire-bolt', 'sacred-flame'] },
    { ...base, 'warlock-pact-boon-3': ['pact-of-the-tome'], 'warlock-pact-tome-cantrips-3': ['guidance', 'fire-bolt', 'shield'] },
    { ...base, 'warlock-pact-boon-3': ['pact-of-the-blade'], 'warlock-invocations-5': ['lamina-sedenta'] },
    { ...base, 'warlock-pact-boon-3': ['pact-of-the-chain'], 'warlock-invocations-5': ['lamina-sedenta'] },
    { 'warlock-invocations-2': ['voz-do-mestre-das-correntes', 'livro-de-segredos-antigos'] },
  ]
  const out: CharacterDraft[] = []
  for (const level of [2, 3, 5]) {
    for (const progressionChoices of variants) {
      const classChoices = { ...structuredClone(EMPTY_DRAFT.classChoices), skills: ['arcana', 'deception'], subclass: 'fiend', progressionChoices }
      out.push(draft({ class: 'warlock', level, classChoices }))
      out.push(draft({
        level: level + 1,
        additionalClasses: [entry({ classId: 'warlock', level, classChoices })],
        multiclass: true,
      }))
    }
  }
  return out
}

/**
 * Bardos 10/14/18 com Segredos Mágicos (magia e truque, ocupando vaga das colunas) e as escolhas
 * da etapa Magias faltando, exatas e sobrando — exercita os ramos de Segredos dos motivos. Mais
 * Segredos truque além da coluna e acima do nível conjurável, que reprovam a etapa Classe.
 */
export function bardSecretsDrafts(): CharacterDraft[] {
  const SECRETS = ['fire-bolt', 'fireball', 'counterspell', 'cone-of-cold', 'haste', 'revivify']
  const cantripPool = getSpellsByClass('bard').filter(s => s.level === 0).map(s => s.id)
  const spellPool = getSpellsByClass('bard').filter(s => s.level >= 1 && s.level <= 5 && !SECRETS.includes(s.id)).map(s => s.id)
  const known: Record<number, number> = { 10: 14, 14: 18, 18: 22 }
  const slotsByLevel: Record<number, Record<string, string[]>> = {
    10: { 'bard-magical-secrets-10': ['fire-bolt', 'fireball'] },
    14: { 'bard-magical-secrets-10': ['fire-bolt', 'fireball'], 'bard-magical-secrets-14': ['counterspell', 'cone-of-cold'] },
    18: {
      'bard-magical-secrets-10': ['fire-bolt', 'fireball'],
      'bard-magical-secrets-14': ['counterspell', 'cone-of-cold'],
      'bard-magical-secrets-18': ['haste', 'revivify'],
    },
  }
  const classChoices = (progressionChoices: Record<string, string[]>) => ({
    ...structuredClone(EMPTY_DRAFT.classChoices),
    skills: ['acrobatics', 'deception', 'performance'],
    tools: ['lute', 'flute', 'pan-flute'],
    // A Aptidão é de perícias que o bardo tem: as da classe e a Intimidação do meio-orc.
    expertiseItems: ['acrobatics', 'deception', 'performance', 'intimidation'],
    subclass: 'college-of-valor',
    progressionChoices,
  })
  const out: CharacterDraft[] = []
  for (const level of [10, 14, 18]) {
    const progressionChoices = slotsByLevel[level]
    const spellSecrets = Object.values(progressionChoices).flat().filter(id => id !== 'fire-bolt').length
    const spellsExact = known[level] - spellSecrets
    for (const cantrips of [2, 3, 4]) {
      for (const spells of [spellsExact - 1, spellsExact, spellsExact + 2]) {
        out.push(draft({
          class: 'bard', level,
          classChoices: classChoices(progressionChoices),
          spellChoices: { cantrips: cantripPool.slice(0, cantrips), spells: spellPool.slice(0, spells) },
        }))
      }
    }
  }
  const tooManyCantrips = {
    'bard-magical-secrets-10': ['fire-bolt', 'shillelagh'],
    'bard-magical-secrets-14': ['sacred-flame', 'ray-of-frost'],
    'bard-magical-secrets-18': ['eldritch-blast', 'guidance'],
  }
  out.push(
    draft({ class: 'bard', level: 18, classChoices: classChoices(tooManyCantrips), spellChoices: { cantrips: [], spells: spellPool.slice(0, 22) } }),
    draft({ class: 'bard', level: 10, classChoices: classChoices({ 'bard-magical-secrets-10': ['wish', 'fireball'] }), spellChoices: { cantrips: cantripPool.slice(0, 4), spells: spellPool.slice(0, 13) } }),
  )
  return out
}
