import { describe, it, expect } from 'vitest'
import {
  deriveStats,
  getOriginSkills,
  getTrainedSkills,
  getAvailableChoiceGroupOptions,
  getAvailableFreeSkillOptions,
  getInvalidClassSkillPicks,
  getInvalidOriginSkillPicks,
  isOpenChoiceGroup,
  getRequiredFreeSkillCount,
  getFixedSkillOverlapWithOrigin,
  getRitualCost,
  hasFavoredRitualPower,
  hasLaminaMaldita,
  getFavoriteWeaponReduction,
  getFavoriteEquipmentReduction,
  arePowerParamsComplete,
  getEffectiveAttributes,
  getEffectiveAttributesAtNex,
  getInvalidAttributeIncreases,
  getSkillGradeCount,
  getSkillGrade,
  getSkillGradeSteps,
  getEligibleSkillGradeOptions,
  getAvailablePowerOptions,
  getClassPowerOptions,
  getClassPowerCatalog,
  getAvailableTrilhaOptions,
  getTrilhaOptions,
  getVersatilityTrilhaOptions,
  getGrantedRituals,
  getTrilhaGrantedRituals,
  getTrilhaRitualGrants,
  getTrilhaRitualElementIssues,
  getKnownRitualIds,
  getInvalidFavoriteRitual,
  getOriginDefenseBonus,
  getOriginHpBonus,
  getOriginSanityBonus,
  getOriginPeBonus,
  getEffectivePeLimit,
  getRitualDtBonusFromTrilha,
  hasRitualPeLimitBonusFromPresence,
  getParanormalResistanceBonus,
  getMentalParanormalDamageResistance,
  getOriginMentalDamageResistance,
  getConditionalDamageResistances,
  hasCarryCapacityIntellectBonus,
  getWorkToolBonus,
  getTrilhaHpBonus,
  isVersatilityTrilhaValid,
  getActiveVersatility,
  getReachedTrilhaFeaturesWithSource,
  getBonusRitualSlots,
  areBonusRitualSlotsComplete,
  hasExpertAbility,
  getExpertDie,
  getExpertSkillOptions,
  getExpertSkills,
  getInvalidExpertPicks,
  isExpertChoiceComplete,
  getTiedPowerElements,
  getMismatchedPowerElements,
} from '../characterUtils'
import {
  getSheetSkillBonuses,
  getSkillBonusTotal,
  getSkillsWithUnconditionalBonus,
  getConditionalSkillBonuses,
  getConditionalDefenseBonuses,
  getExtraDamageDiceNotes,
  getSheetExplosives,
  getResolvedAbilityNotes,
  splitResolvedNotes,
  getEffectiveCreditLimit,
  resolveDtInText,
  getAbilityDt,
  getDefenseReactions,
  isDodgeCondition,
  isBlockCondition,
} from '../sheetEffects'
import { bonusRitualElementKey, getMaxRitualCircle } from '../ritualUtils'
import { getCursedDerivedStats } from '../curseUtils'
import { getClassAbilitySteps, getOrdemClass } from '../classUtils'
import { ORIGINS, getOrigin } from '../originUtils'
import { SKILLS } from '../skillUtils'
import { EMPTY_DRAFT } from '../../types/character'
import type { OrdemCharacterDraft } from '../../types/character'
import type { OrdemRitual } from '../../types/ritual'

function makeDraft(overrides: Partial<OrdemCharacterDraft>): OrdemCharacterDraft {
  return { ...EMPTY_DRAFT, attributes: { ...EMPTY_DRAFT.attributes }, ...overrides }
}

describe('deriveStats', () => {
  // Ruling do usuário (2026-07-12): os valores "iniciais" valem no NEX 0%, e 0→5% já é um novo
  // nível de exposição — ocultista NEX 5% com Vig 1 tem 16 PV (12+1 + 2+1).
  it('NEX 0%: valores iniciais puros (combatente: 20+Vig, 2+Pre, SAN 12)', () => {
    const combatant = getOrdemClass('combatant')!
    const stats = deriveStats(combatant, { agility: 1, strength: 1, intellect: 1, presence: 2, vigor: 3 }, 0)
    expect(stats).toEqual({ hp: 23, pe: 4, sanity: 12, defense: 11 })
  })

  it('ocultista em NEX 5% (1 degrau): 12+Vig + (2+Vig) de PV — Vig 1 dá 16 PV', () => {
    const occultist = getOrdemClass('occultist')!
    const stats = deriveStats(occultist, { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 1 }, 5)
    expect(stats.hp).toBe(16)
    const stats2 = deriveStats(occultist, { agility: 1, strength: 1, intellect: 1, presence: 3, vigor: 0 }, 5)
    expect(stats2).toEqual({ hp: 14, pe: 14, sanity: 25, defense: 11 })
  })

  it('especialista em NEX 5%: 16+Vig + (3+Vig)', () => {
    const specialist = getOrdemClass('specialist')!
    const stats = deriveStats(specialist, { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 1 }, 5)
    expect(stats).toEqual({ hp: 21, pe: 8, sanity: 20, defense: 11 })
  })

  it('combatente em NEX 10% (2 degraus desde o 0%)', () => {
    const combatant = getOrdemClass('combatant')!
    const stats = deriveStats(combatant, { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 1 }, 10)
    // NEX0%: 20+1=21 PV, 2+1=3 PE, 12 SAN. +2 degraus: +4+1=5 PV, +2+1=3 PE, +3 SAN cada.
    expect(stats).toEqual({ hp: 31, pe: 9, sanity: 18, defense: 11 })
  })

  it('ocultista em NEX 99% (20 degraus desde o 0%)', () => {
    const occultist = getOrdemClass('occultist')!
    const stats = deriveStats(occultist, { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 1 }, 99)
    expect(stats).toEqual({ hp: 13 + 20 * 3, pe: 5 + 20 * 5, sanity: 20 + 20 * 5, defense: 11 })
  })

  it('Defesa = 10 + Agilidade + bônus de proteção (livro pág. 43)', () => {
    const combatant = getOrdemClass('combatant')!
    // Agilidade 3, sem proteção → 13
    expect(deriveStats(combatant, { agility: 3, strength: 1, intellect: 1, presence: 1, vigor: 1 }, 5).defense).toBe(13)
    // Agilidade 2 + proteção +2 → 14
    expect(deriveStats(combatant, { agility: 2, strength: 1, intellect: 1, presence: 1, vigor: 1 }, 5, 2).defense).toBe(14)
  })
})

describe('getOriginSkills', () => {
  it('retorna as 2 perícias fixas de uma origem normal', () => {
    const draft = makeDraft({ origin: 'academic' })
    expect(getOriginSkills(draft)).toEqual(['science', 'investigation'])
  })

  it('amnésico usa as escolhas do jogador no lugar do mestre', () => {
    const draft = makeDraft({ origin: 'amnesiac', originGmSkillChoices: ['stealth', 'perception'] })
    expect(getOriginSkills(draft)).toEqual(['stealth', 'perception'])
  })

  it('sem origem escolhida retorna vazio', () => {
    expect(getOriginSkills(makeDraft({}))).toEqual([])
  })
})

describe('getTrainedSkills', () => {
  it('junta perícias de origem, fixas de classe, grupos de escolha e escolhas livres, sem duplicar', () => {
    const draft = makeDraft({
      origin: 'academic', // science, investigation
      class: 'occultist', // fixed: occultism, willpower
      classChoiceGroupPicks: [],
      classFreeSkillChoices: ['medicine', 'technology'],
    })
    expect(getTrainedSkills(draft).sort()).toEqual(
      ['science', 'investigation', 'occultism', 'willpower', 'medicine', 'technology'].sort(),
    )
  })

  it('dedup: se a mesma perícia aparecer em origem e escolha livre, conta uma vez só', () => {
    const draft = makeDraft({
      origin: 'academic', // science, investigation
      class: 'occultist',
      classFreeSkillChoices: ['science', 'medicine'],
    })
    const skills = getTrainedSkills(draft)
    expect(skills.filter(s => s === 'science')).toHaveLength(1)
  })
})

describe('getAvailableChoiceGroupOptions — regra do livro: perícia já recebida pela origem exclui a opção', () => {
  it('combatente com origem Militar (Pontaria, Tática) não pode escolher Pontaria de novo no grupo Luta/Pontaria', () => {
    const combatant = getOrdemClass('combatant')!
    const draft = makeDraft({ origin: 'military', class: 'combatant' }) // military: aim, tactics
    const options = getAvailableChoiceGroupOptions(draft, combatant, 0) // grupo: fighting | aim
    expect(options).toEqual(['fighting'])
  })

  it('sem conflito com a origem, as duas opções do grupo continuam disponíveis', () => {
    const combatant = getOrdemClass('combatant')!
    const draft = makeDraft({ origin: 'academic', class: 'combatant' }) // academic: science, investigation
    const options = getAvailableChoiceGroupOptions(draft, combatant, 0)
    expect(options.sort()).toEqual(['aim', 'fighting'].sort())
  })

  it('o Amnésico combatente com Luta e Pontaria: o grupo vira uma escolha livre (p. 22, M36)', () => {
    const combatant = getOrdemClass('combatant')!
    const draft = makeDraft({
      origin: 'amnesiac', originGmSkillChoices: ['fighting', 'aim'], class: 'combatant', classChoiceGroupPicks: [null, 'fortitude'],
    })
    expect(isOpenChoiceGroup(draft, combatant, 0)).toBe(true)
    expect(isOpenChoiceGroup(draft, combatant, 1)).toBe(false)
    // Qualquer perícia que a ficha ainda não tem: sem Luta e Pontaria (a origem) e sem Fortitude (o outro grupo).
    const options = getAvailableChoiceGroupOptions(draft, combatant, 0)
    expect(options).toHaveLength(SKILLS.length - 3)
    expect(options).toContain('crime')
    expect(options).not.toContain('fighting')
    expect(options).not.toContain('fortitude')
    // Com só uma das duas, o grupo continua o dele.
    expect(isOpenChoiceGroup({ ...draft, originGmSkillChoices: ['fighting', 'stealth'] }, combatant, 0)).toBe(false)
    expect(getAvailableChoiceGroupOptions({ ...draft, originGmSkillChoices: ['fighting', 'stealth'] }, combatant, 0)).toEqual(['aim'])
    // O outro grupo não oferece a escolhida no aberto.
    expect(getAvailableChoiceGroupOptions({ ...draft, classChoiceGroupPicks: ['fortitude', null] }, combatant, 1)).toEqual(['reflexes'])
    // A escolha de fora do grupo vale no aberto; a que repete a origem, não.
    expect(getInvalidClassSkillPicks({ ...draft, classChoiceGroupPicks: ['crime', 'fortitude'] }, combatant)).toEqual([])
    expect(getInvalidClassSkillPicks({ ...draft, classChoiceGroupPicks: ['fighting', 'fortitude'] }, combatant)).toEqual([
      { source: 'group', index: 0, skillId: 'fighting', issue: 'origin' },
    ])
  })
})

describe('getAvailableFreeSkillOptions', () => {
  it('exclui perícias já garantidas por origem, fixas de classe e grupos de escolha já feitos', () => {
    const occultist = getOrdemClass('occultist')!
    const draft = makeDraft({
      origin: 'academic', // science, investigation
      class: 'occultist', // fixed: occultism, willpower
    })
    const allIds = SKILLS.map(s => s.id)
    const available = getAvailableFreeSkillOptions(draft, occultist, allIds)
    expect(available).not.toContain('science')
    expect(available).not.toContain('investigation')
    expect(available).not.toContain('occultism')
    expect(available).not.toContain('willpower')
    expect(available).toContain('medicine')
  })
})

describe('a perícia escolhida que repete (p. 22, M8 da sexta auditoria)', () => {
  const combatant = getOrdemClass('combatant')!
  const occultist = getOrdemClass('occultist')!

  it('a ficha certa não tem nenhuma', () => {
    const draft = makeDraft({
      origin: 'academic', class: 'combatant',
      classChoiceGroupPicks: ['fighting', 'fortitude'], classFreeSkillChoices: ['medicine', 'technology'],
    })
    expect(getInvalidClassSkillPicks(draft, combatant)).toEqual([])
  })

  it('a origem trocada depois: o grupo e a livre que ela passou a dar', () => {
    // Lutador: Luta e Reflexos. "Se receber uma perícia que já havia recebido pela origem, escolha outra."
    const draft = makeDraft({
      origin: 'brawler', class: 'combatant',
      classChoiceGroupPicks: ['fighting', 'fortitude'], classFreeSkillChoices: ['reflexes', 'medicine'],
    })
    expect(getInvalidClassSkillPicks(draft, combatant)).toEqual([
      { source: 'group', index: 0, skillId: 'fighting', issue: 'origin' },
      { source: 'free', index: 0, skillId: 'reflexes', issue: 'origin' },
    ])
  })

  it('a livre que repete a fixa da classe, um grupo ou outra livre', () => {
    const draft = makeDraft({
      origin: 'academic', class: 'occultist',
      classFreeSkillChoices: ['occultism', 'medicine', 'medicine', 'science'],
    })
    expect(getInvalidClassSkillPicks(draft, occultist)).toEqual([
      { source: 'free', index: 0, skillId: 'occultism', issue: 'fixed' },
      { source: 'free', index: 2, skillId: 'medicine', issue: 'free' },
      { source: 'free', index: 3, skillId: 'science', issue: 'origin' },
    ])
    const fromGroup = makeDraft({
      origin: 'academic', class: 'combatant',
      classChoiceGroupPicks: ['aim', 'reflexes'], classFreeSkillChoices: ['aim', 'medicine'],
    })
    expect(getInvalidClassSkillPicks(fromGroup, combatant)).toEqual([
      { source: 'free', index: 0, skillId: 'aim', issue: 'group' },
    ])
  })

  it('a de fora do grupo e a desconhecida; a escolha de grupo a mais é pendência à parte', () => {
    const draft = makeDraft({
      origin: 'academic', class: 'combatant',
      classChoiceGroupPicks: ['crime', 'nonexistent', 'fighting'], classFreeSkillChoices: ['fighting', 'other'],
    })
    expect(getInvalidClassSkillPicks(draft, combatant)).toEqual([
      { source: 'group', index: 0, skillId: 'crime', issue: 'notInGroup' },
      { source: 'group', index: 1, skillId: 'nonexistent', issue: 'unknown' },
      { source: 'free', index: 1, skillId: 'other', issue: 'unknown' },
    ])
  })

  it('o Amnésico: a perícia marcada duas vezes e a desconhecida', () => {
    expect(getInvalidOriginSkillPicks(makeDraft({ origin: 'amnesiac', originGmSkillChoices: ['stealth', 'perception'] }))).toEqual([])
    expect(getInvalidOriginSkillPicks(makeDraft({ origin: 'amnesiac', originGmSkillChoices: ['stealth', 'stealth'] }))).toEqual([
      { index: 1, skillId: 'stealth', issue: 'repeated' },
    ])
    expect(getInvalidOriginSkillPicks(makeDraft({ origin: 'amnesiac', originGmSkillChoices: ['nonexistent', 'stealth'] }))).toEqual([
      { index: 0, skillId: 'nonexistent', issue: 'unknown' },
    ])
    // A origem com perícias fixas não guarda escolha.
    expect(getInvalidOriginSkillPicks(makeDraft({ origin: 'academic', originGmSkillChoices: ['stealth', 'stealth'] }))).toEqual([])
  })
})

describe('getRequiredFreeSkillCount', () => {
  it('combatente: 1 + Intelecto', () => {
    const combatant = getOrdemClass('combatant')!
    const draft = makeDraft({ attributes: { agility: 1, strength: 1, intellect: 2, presence: 1, vigor: 1 } })
    expect(getRequiredFreeSkillCount(draft, combatant)).toBe(3)
  })

  it('especialista: 7 + Intelecto', () => {
    const specialist = getOrdemClass('specialist')!
    const draft = makeDraft({ attributes: { agility: 1, strength: 1, intellect: 0, presence: 1, vigor: 1 } })
    expect(getRequiredFreeSkillCount(draft, specialist)).toBe(7)
  })

  it('ocultista: 3 + Intelecto', () => {
    const occultist = getOrdemClass('occultist')!
    const draft = makeDraft({ attributes: { agility: 1, strength: 1, intellect: 3, presence: 1, vigor: 1 } })
    expect(getRequiredFreeSkillCount(draft, occultist)).toBe(6)
  })

  // F20: "Se receber uma perícia que já havia recebido pela origem, escolha outra" (pág. 25).
  it('perícia FIXA da classe repetida da origem vira +1 escolha livre (Vítima dá Vontade; Ocultista tem Vontade fixa)', () => {
    const occultist = getOrdemClass('occultist')!
    const draft = makeDraft({
      origin: 'victim', // reflexes + willpower
      attributes: { agility: 1, strength: 1, intellect: 3, presence: 1, vigor: 1 },
    })
    expect(getFixedSkillOverlapWithOrigin(draft, occultist)).toEqual(['willpower'])
    expect(getRequiredFreeSkillCount(draft, occultist)).toBe(7) // 3 + Int 3 + 1 da repetida
    // A perícia continua treinada uma vez só (não acumula).
    const trained = getTrainedSkills(draft)
    expect(trained.filter(s => s === 'willpower')).toHaveLength(1)
  })

  // M2 da sexta auditoria: "Caso seu Intelecto aumente, você aprende uma perícia adicional para cada ponto" (p. 15).
  it('o Aumento de Atributo no Intelecto dá uma perícia livre a mais; o de um NEX acima do da ficha, não', () => {
    const combatant = getOrdemClass('combatant')!
    const attributes = { agility: 1, strength: 1, intellect: 2, presence: 1, vigor: 2 }
    const increased = makeDraft({ nex: 20, attributes, attributeIncreaseChoices: ['intellect'] })
    expect(getRequiredFreeSkillCount(increased, combatant)).toBe(4) // 1 + Int 3
    const dormant = makeDraft({ nex: 20, attributes, attributeIncreaseChoices: ['vigor', 'intellect'] })
    expect(getRequiredFreeSkillCount(dormant, combatant)).toBe(3) // o aumento do NEX 50% ainda não vale
  })

  it('origem sem colisão com as fixas não altera a contagem', () => {
    const occultist = getOrdemClass('occultist')!
    const draft = makeDraft({
      origin: 'academic', // science + investigation
      attributes: { agility: 1, strength: 1, intellect: 3, presence: 1, vigor: 1 },
    })
    expect(getFixedSkillOverlapWithOrigin(draft, occultist)).toEqual([])
    expect(getRequiredFreeSkillCount(draft, occultist)).toBe(6)
  })
})

describe('personalização da ficha (F24) — Ritual Predileto e Lâmina Maldita', () => {
  const amaldicoarArma = { id: 'amaldicoar-arma', circle: 1 } as OrdemRitual
  const outroRitual = { id: 'eletrocussao', circle: 1 } as OrdemRitual
  const ritual3 = { id: 'qualquer', circle: 3 } as OrdemRitual

  it('custo base segue a Tabela 5.2 (1º = 1 PE, 3º = 6 PE)', () => {
    expect(getRitualCost(makeDraft({}), outroRitual)).toEqual({ cost: 1, notes: [] })
    expect(getRitualCost(makeDraft({}), ritual3)).toEqual({ cost: 6, notes: [] })
  })

  it('Ritual Predileto reduz −1 PE só no ritual escolhido, e só com o poder', () => {
    const comPoder = makeDraft({ nex: 15, powerChoices: ['favored-ritual'], favoriteRitual: 'qualquer' })
    expect(getRitualCost(comPoder, ritual3).cost).toBe(5)
    expect(getRitualCost(comPoder, outroRitual).cost).toBe(1) // não é o predileto
    // Escolha marcada sem o poder não reduz nada.
    const semPoder = makeDraft({ favoriteRitual: 'qualquer' })
    expect(getRitualCost(semPoder, ritual3).cost).toBe(6)
  })

  it('poder concedido pela Versatilidade também conta', () => {
    const draft = makeDraft({ nex: 50, versatilityChoice: { kind: 'power', powerId: 'favored-ritual' }, favoriteRitual: 'qualquer' })
    expect(hasFavoredRitualPower(draft)).toBe(true)
    expect(getRitualCost(draft, ritual3).cost).toBe(5)
  })

  // M5 e M37 da sexta auditoria: "Você aprende o ritual Amaldiçoar Arma. Se já o conhece, seu custo
  // é reduzido em –1 PE" (p. 35), em qualquer elemento (decisão do dono de 2026-12-10).
  it('Lâmina Maldita: quem aprende o Amaldiçoar Arma pela trilha paga o custo do círculo', () => {
    const lamina = makeDraft({ class: 'occultist', trilha: 'paranormal-blade', nex: 10 })
    expect(hasLaminaMaldita(lamina)).toBe(true)
    expect(getTrilhaGrantedRituals(lamina).map(g => g.ritual.id)).toEqual(['amaldicoar-arma'])
    expect(getRitualCost(lamina, amaldicoarArma, 'blood')).toEqual({ cost: 1, notes: [] })
    // O ritual guardado num espaço acima do NEX não conta como conhecido.
    const dormant = { ...lamina, ritualChoices: [null, null, null, null, 'amaldicoar-arma'] }
    expect(getTrilhaGrantedRituals(dormant).map(g => g.ritual.id)).toEqual(['amaldicoar-arma'])
    expect(getRitualCost(dormant, amaldicoarArma, 'blood').cost).toBe(1)
  })

  it('Lâmina Maldita: quem já conhecia o Amaldiçoar Arma, em qualquer elemento, paga −1 PE, e a trilha não o ensina de novo', () => {
    const known = makeDraft({
      class: 'occultist', trilha: 'paranormal-blade', nex: 10,
      ritualChoices: ['amaldicoar-arma'], ritualElementChoices: { 0: 'knowledge', 'granted:amaldicoar-arma': 'blood' },
    })
    expect(getTrilhaGrantedRituals(known)).toEqual([])
    expect(getTrilhaRitualGrants(known)).toMatchObject([{ ritual: { id: 'amaldicoar-arma' }, knownElsewhere: true, costReduction: 1 }])
    expect(getRitualCost(known, amaldicoarArma, 'knowledge')).toEqual({ cost: 0, notes: ['Lâmina Maldita −1'] })
    // Pelo Aprender Ritual também.
    const learned = makeDraft({
      class: 'occultist', trilha: 'paranormal-blade', nex: 15, powerChoices: ['transcend'],
      paranormalPowerChoices: { 'slot-0': { powerId: 'learn-ritual', ritualId: 'amaldicoar-arma', ritualElement: 'death' } },
    })
    expect(getTrilhaGrantedRituals(learned)).toEqual([])
    expect(getRitualCost(learned, amaldicoarArma, 'death')).toEqual({ cost: 0, notes: ['Lâmina Maldita −1'] })
    // Acumula com o predileto; nunca abaixo de 0.
    const dupla = { ...known, nex: 15, powerChoices: ['favored-ritual'], favoriteRitual: 'amaldicoar-arma' }
    expect(getRitualCost(dupla, amaldicoarArma, 'knowledge')).toEqual({ cost: 0, notes: ['predileto −1', 'Lâmina Maldita −1'] })
    // Outra trilha não reduz.
    expect(getRitualCost(makeDraft({ trilha: 'graduado', nex: 10 }), amaldicoarArma).cost).toBe(1)
  })
})

describe('getFavoriteWeaponReduction (trilha Aniquilador — A Favorita)', () => {
  it('escala com o NEX: 0 antes de 10%, I/II/III/IV em NEX 10/40/65/99', () => {
    expect(getFavoriteWeaponReduction(makeDraft({ trilha: 'annihilator', nex: 5 }))).toBe(0)
    expect(getFavoriteWeaponReduction(makeDraft({ trilha: 'annihilator', nex: 10 }))).toBe(1)
    expect(getFavoriteWeaponReduction(makeDraft({ trilha: 'annihilator', nex: 40 }))).toBe(2)
    expect(getFavoriteWeaponReduction(makeDraft({ trilha: 'annihilator', nex: 65 }))).toBe(3)
    expect(getFavoriteWeaponReduction(makeDraft({ trilha: 'annihilator', nex: 99 }))).toBe(4)
  })

  it('outra trilha não reduz nada', () => {
    expect(getFavoriteWeaponReduction(makeDraft({ trilha: 'graduado', nex: 99 }))).toBe(0)
    expect(getFavoriteWeaponReduction(makeDraft({ trilha: null, nex: 99 }))).toBe(0)
  })

  it('Versatilidade pra Aniquilador só concede "A Favorita" (redução fixa em I, não escala)', () => {
    const draft = makeDraft({
      trilha: 'graduado', nex: 99,
      versatilityChoice: { kind: 'trilha', trilhaId: 'annihilator' },
    })
    expect(getFavoriteWeaponReduction(draft)).toBe(1)
  })
})

describe('getFavoriteEquipmentReduction (origem Engenheiro — Ferramentas Favoritas)', () => {
  it('I fixo pra quem tem a origem, independente do NEX', () => {
    expect(getFavoriteEquipmentReduction(makeDraft({ origin: 'engineer', nex: 5 }))).toBe(1)
    expect(getFavoriteEquipmentReduction(makeDraft({ origin: 'engineer', nex: 99 }))).toBe(1)
  })

  it('outra origem não reduz nada', () => {
    expect(getFavoriteEquipmentReduction(makeDraft({ origin: 'drifter', nex: 99 }))).toBe(0)
    expect(getFavoriteEquipmentReduction(makeDraft({ origin: null, nex: 99 }))).toBe(0)
  })

  // M27 da sexta auditoria: o poder declara o efeito nos dados, como as outras origens.
  it('vem do efeito declarado no poder da origem', () => {
    expect(getOrigin('engineer')!.power.effects).toEqual({ favoriteEquipmentReduction: 1 })
    expect(ORIGINS.filter(origin => origin.power.effects?.favoriteEquipmentReduction).map(origin => origin.id)).toEqual(['engineer'])
  })
})

describe('poderes com escolha embutida (F27)', () => {
  it('Treinamento em Perícia: destreinada vira treinada; já treinada sobe de grau no espaço do NEX 35%+', () => {
    const draft = makeDraft({
      class: 'occultist', // Ocultismo/Vontade fixas
      nex: 45,
      powerChoices: [null, null, 'skill-training'],
      powerParams: { 'slot-2': ['stealth', 'occultism'] },
    })
    expect(getTrainedSkills(draft)).toContain('stealth')
    expect(getSkillGrade(draft, 'stealth')).toBe('treinado')
    expect(getSkillGrade(draft, 'occultism')).toBe('veterano') // já era treinada pela classe
    // O do espaço do NEX 15% só treina, mesmo numa ficha de NEX maior (M34).
    const early = makeDraft({ class: 'occultist', nex: 45, powerChoices: ['skill-training'], powerParams: { 'slot-0': ['stealth', 'occultism'] } })
    expect(getSkillGrade(early, 'occultism')).toBe('treinado')
  })

  it('validação: poder com parâmetro pendente bloqueia; preenchido libera', () => {
    const pendente = makeDraft({ nex: 15, powerChoices: ['skill-training'] })
    expect(arePowerParamsComplete(pendente)).toBe(false)
    expect(arePowerParamsComplete(makeDraft({
      nex: 15,
      powerChoices: ['skill-training'],
      powerParams: { 'slot-0': ['stealth', 'perception'] },
    }))).toBe(true)
    // Poder sem parâmetro não exige nada.
    expect(arePowerParamsComplete(makeDraft({ nex: 15, powerChoices: ['potent-ritual'] }))).toBe(true)
    // M4 da sexta auditoria: o poder de um espaço acima do NEX fica guardado e não é cobrado.
    expect(arePowerParamsComplete({ ...pendente, nex: 10 })).toBe(true)
    expect(arePowerParamsComplete(makeDraft({ nex: 45, versatilityChoice: { kind: 'power', powerId: 'skill-training' } }))).toBe(true)
  })

  it('Mestre em Elemento: −1 PE nos rituais do elemento escolhido', () => {
    const draft = makeDraft({
      nex: 15,
      powerChoices: ['element-master'],
      powerParams: { 'slot-0': ['energy'] },
    })
    const ritualEnergia = { id: 'eletrocussao', circle: 1, elements: ['energy'] } as OrdemRitual
    const ritualMorte = { id: 'decadencia', circle: 1, elements: ['death'] } as OrdemRitual
    expect(getRitualCost(draft, ritualEnergia)).toEqual({ cost: 0, notes: ['Mestre em Elemento −1'] })
    expect(getRitualCost(draft, ritualMorte).cost).toBe(1)
  })

  it('Tatuagem Ritualística: −1 PE só em ritual de alcance pessoal que mira "você"', () => {
    const comTatuagem = makeDraft({ nex: 15, powerChoices: ['ritualistic-tattoo'] })
    const armaduraDeSangue = { id: 'armadura-de-sangue', circle: 1, elements: ['blood'], range: 'pessoal', target: 'você' } as OrdemRitual
    // Pessoal mas área centrada em você (não "você" como alvo) — não conta, mesmo com alcance pessoal.
    const deteccaoDeAmeacas = { id: 'deteccao-de-ameacas', circle: 2, elements: ['knowledge'], range: 'pessoal', target: 'esfera de 18m de raio' } as OrdemRitual
    expect(getRitualCost(comTatuagem, armaduraDeSangue)).toEqual({ cost: 0, notes: ['Tatuagem Ritualística −1'] })
    expect(getRitualCost(comTatuagem, deteccaoDeAmeacas)).toEqual({ cost: 3, notes: [] })
    // Sem o poder, nenhuma redução.
    const semPoder = makeDraft({})
    expect(getRitualCost(semPoder, armaduraDeSangue).cost).toBe(1)
  })
})

// M4 da sexta auditoria: o poder escolhido acima do NEX da ficha fica guardado, sem entrar nas contas.
describe('o poder de classe guardado acima do NEX', () => {
  it('não treina perícia, não sobe grau e não dá efeito', () => {
    const draft = makeDraft({
      class: 'occultist', // Ocultismo e Vontade fixas
      nex: 30,
      powerChoices: ['skill-training', 'skill-training', 'favored-ritual'],
      powerParams: { 'slot-0': ['stealth', 'crime'], 'slot-1': ['piloting', 'arts'] },
      favoriteRitual: 'qualquer',
    })
    expect(getTrainedSkills(draft)).toEqual(expect.arrayContaining(['stealth', 'crime', 'piloting', 'arts']))
    const lowered = { ...draft, nex: 15 }
    expect(getTrainedSkills(lowered)).not.toContain('piloting')
    expect(getSkillGrade(lowered, 'arts')).toBe('destreinado')
    // O Ritual Predileto do NEX 45% ainda não chegou.
    expect(hasFavoredRitualPower(draft)).toBe(false)
    expect(hasFavoredRitualPower({ ...draft, nex: 45 })).toBe(true)
  })

  it('a Versatilidade guardada antes do NEX 50% também dorme, poder ou trilha', () => {
    const power = makeDraft({ nex: 45, versatilityChoice: { kind: 'power', powerId: 'favored-ritual' } })
    expect(hasFavoredRitualPower(power)).toBe(false)
    expect(hasFavoredRitualPower({ ...power, nex: 50 })).toBe(true)
    const trilha = makeDraft({ class: 'occultist', trilha: 'scholar', nex: 45, versatilityChoice: { kind: 'trilha', trilhaId: 'paranormal-blade' } })
    expect(hasLaminaMaldita(trilha)).toBe(false)
    expect(getGrantedRituals(trilha).map(g => g.ritual.id)).not.toContain('amaldicoar-arma')
    expect(hasLaminaMaldita({ ...trilha, nex: 50 })).toBe(true)
  })
})

describe('getRitualDtBonusFromTrilha / hasRitualPeLimitBonusFromPresence', () => {
  it('Rituais Eficientes (Graduado NEX 65%) soma +5 na DT de todos os rituais', () => {
    expect(getRitualDtBonusFromTrilha(makeDraft({ class: 'occultist', trilha: 'scholar', nex: 65 }))).toBe(5)
    expect(getRitualDtBonusFromTrilha(makeDraft({ class: 'occultist', trilha: 'scholar', nex: 60 }))).toBe(0)
    expect(getRitualDtBonusFromTrilha(makeDraft({ class: 'occultist', trilha: 'conduit', nex: 99 }))).toBe(0)
  })

  it('Presença Poderosa (Intuitivo NEX 40%) soma Presença ao limite de PE só pra rituais', () => {
    expect(hasRitualPeLimitBonusFromPresence(makeDraft({ class: 'occultist', trilha: 'intuitive', nex: 40 }))).toBe(true)
    expect(hasRitualPeLimitBonusFromPresence(makeDraft({ class: 'occultist', trilha: 'intuitive', nex: 10 }))).toBe(false)
    expect(hasRitualPeLimitBonusFromPresence(makeDraft({ class: 'occultist', trilha: 'conduit', nex: 99 }))).toBe(false)
  })
})

describe('Resistências (Grupo D): Mente Sã, Inabalável, Eu Já Sabia', () => {
  it('Mente Sã (Intuitivo NEX 10%) soma +5 em testes de resistência paranormal', () => {
    expect(getParanormalResistanceBonus(makeDraft({ class: 'occultist', trilha: 'intuitive', nex: 10 }))).toBe(5)
    expect(getParanormalResistanceBonus(makeDraft({ class: 'occultist', trilha: 'intuitive', nex: 5 }))).toBe(0)
    expect(getParanormalResistanceBonus(makeDraft({ class: 'occultist', trilha: 'conduit', nex: 99 }))).toBe(0)
  })

  it('Inabalável (Intuitivo NEX 65%) dá resistência a dano mental e paranormal 10', () => {
    expect(getMentalParanormalDamageResistance(makeDraft({ class: 'occultist', trilha: 'intuitive', nex: 65 }))).toBe(10)
    expect(getMentalParanormalDamageResistance(makeDraft({ class: 'occultist', trilha: 'intuitive', nex: 60 }))).toBe(0)
  })

  it('Eu Já Sabia (Teórico da Conspiração) dá resistência a dano mental igual ao Intelecto recebido', () => {
    expect(getOriginMentalDamageResistance(makeDraft({ origin: 'conspiracy-theorist' }), 4)).toBe(4)
    expect(getOriginMentalDamageResistance(makeDraft({ origin: 'conspiracy-theorist' }), 0)).toBe(0)
    expect(getOriginMentalDamageResistance(makeDraft({ origin: 'academic' }), 4)).toBe(0)
  })

  it('Inabalável e Eu Já Sabia são independentes (fontes diferentes, mesma NEX/origem não interfere)', () => {
    const draft = makeDraft({ class: 'occultist', trilha: 'intuitive', nex: 65, origin: 'conspiracy-theorist' })
    expect(getMentalParanormalDamageResistance(draft)).toBe(10)
    expect(getOriginMentalDamageResistance(draft, 3)).toBe(3)
  })

  it('Casca Grossa (Tropa de Choque NEX 10%): RD igual ao Vigor, condicional a "ao bloquear"', () => {
    const draft = makeDraft({ class: 'combatant', trilha: 'shock-trooper', nex: 10, attributes: { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 3 } })
    expect(getConditionalDamageResistances(draft)).toEqual([{ name: 'Casca Grossa', value: 'vigor', condition: 'ao bloquear' }])
    expect(getConditionalDamageResistances(makeDraft({ class: 'combatant', trilha: 'shock-trooper', nex: 5 }))).toEqual([])
  })

  it('Inquebrável (Tropa de Choque NEX 99%): RD 5 fixa, condicional a "enquanto estiver machucado"', () => {
    const draft = makeDraft({ class: 'combatant', trilha: 'shock-trooper', nex: 99 })
    expect(getConditionalDamageResistances(draft)).toContainEqual({ name: 'Inquebrável', value: 5, condition: 'enquanto estiver machucado' })
  })
})

describe('Bônus de perícia de todas as fontes', () => {
  it('Gatuno (Infiltrador NEX 40%): +5 incondicional em Atletismo e Crime', () => {
    const draft = makeDraft({ class: 'specialist', trilha: 'infiltrator', nex: 40 })
    expect(getSkillBonusTotal(draft, 'athletics')).toBe(5)
    expect(getSkillBonusTotal(draft, 'crime')).toBe(5)
    // Antes do NEX da feature, nada.
    expect(getSkillBonusTotal(makeDraft({ class: 'specialist', trilha: 'infiltrator', nex: 10 }), 'athletics')).toBe(0)
  })

  it('Iniciativa Aprimorada (Operações Especiais NEX 10%): +5 incondicional em Iniciativa', () => {
    const draft = makeDraft({ class: 'combatant', trilha: 'special-operations', nex: 10 })
    expect(getSkillBonusTotal(draft, 'initiative')).toBe(5)
  })

  it('bônus condicionais NÃO somam no total da perícia', () => {
    const draft = makeDraft({ class: 'specialist', nex: 15, powerChoices: ['hacker'] })
    expect(getSkillBonusTotal(draft, 'technology')).toBe(0)
    expect(getConditionalSkillBonuses(draft)).toEqual([
      { source: 'Hacker', condition: 'para invadir sistemas', value: 5, skillIds: ['technology'] },
    ])
  })

  it('Envolto em Mistério agrupa as 2 perícias numa linha só', () => {
    const draft = makeDraft({ class: 'occultist', nex: 15, powerChoices: ['shrouded-in-mystery'] })
    expect(getConditionalSkillBonuses(draft)).toEqual([
      {
        source: 'Envolto em Mistério',
        condition: 'contra quem não é treinado em Ocultismo',
        value: 5,
        skillIds: ['deception', 'intimidation'],
      },
    ])
  })

  it('Acalentar (origem Religioso): +5 em Religião só para acalmar', () => {
    const draft = makeDraft({ origin: 'religious' })
    expect(getSkillBonusTotal(draft, 'religion')).toBe(0)
    expect(getConditionalSkillBonuses(draft)).toEqual([
      { source: 'Acalentar', condition: 'para acalmar', value: 5, skillIds: ['religion'] },
    ])
  })

  it('poderes paranormais continuam entrando no total (Sensitivo +5 em 3 perícias)', () => {
    const draft = makeDraft({
      class: 'combatant', nex: 15,
      powerChoices: ['transcend'],
      paranormalPowerChoices: { 'slot-0': { powerId: 'sensitive' } },
    })
    expect(getSkillBonusTotal(draft, 'diplomacy')).toBe(5)
    expect(getSkillBonusTotal(draft, 'intimidation')).toBe(5)
    expect(getSkillBonusTotal(draft, 'insight')).toBe(5)
  })

  it('fontes diferentes na mesma perícia somam, e a lista traz a fonte de cada uma', () => {
    // Iniciativa Aprimorada (+5 Iniciativa) e o poder de classe Hacker (condicional).
    const draft = makeDraft({
      class: 'combatant', trilha: 'special-operations', nex: 10,
      powerChoices: ['skill-training'],
    })
    const sources = getSheetSkillBonuses(draft).map(b => b.source)
    expect(sources).toContain('Iniciativa Aprimorada')
    expect(getSkillsWithUnconditionalBonus(draft)).toEqual(['initiative'])
  })

  it('bônus de ITENS não acumulam: entra só o maior (p. 63)', () => {
    const draft = makeDraft({
      class: 'combatant',
      equipmentChoices: ['utensilio', 'vestimenta'],
      equipmentModifications: { utensilio: ['aprimorado'] }, // +5
      accessorySkillChoices: { utensilio: ['diplomacy'], vestimenta: ['diplomacy'] }, // +2
    })
    // +5 e +2 na mesma perícia → 5, não 7.
    expect(getSkillBonusTotal(draft, 'diplomacy')).toBe(5)
  })

  it('bônus de item soma com bônus de HABILIDADE (o não-acúmulo é só entre itens)', () => {
    const draft = makeDraft({
      class: 'combatant', nex: 15,
      powerChoices: ['transcend'],
      paranormalPowerChoices: { 'slot-0': { powerId: 'sensitive' } }, // +5 Diplomacia (habilidade)
      equipmentChoices: ['utensilio'],
      accessorySkillChoices: { utensilio: ['diplomacy'] }, // +2 (item)
    })
    expect(getSkillBonusTotal(draft, 'diplomacy')).toBe(7)
  })

  it('a penalidade de carga soma sempre, mesmo com bônus de item na mesma perícia', () => {
    const draft = makeDraft({
      class: 'combatant',
      // Força 2 → capacidade 10: a proteção pesada (5) + utensílio (1) cabem sem sobrecarga,
      // pra o teste isolar a penalidade da Proteção Pesada.
      attributes: { agility: 1, strength: 2, intellect: 1, presence: 1, vigor: 1 },
      equipmentChoices: ['protecao-pesada', 'utensilio'],
      accessorySkillChoices: { utensilio: ['crime'] }, // Crime tem penalidade de carga
    })
    expect(getSkillBonusTotal(draft, 'crime')).toBe(2 - 5)
  })

  it('sobrecarga acumula com a penalidade da Proteção Pesada nas perícias de carga', () => {
    const draft = makeDraft({
      class: 'combatant',
      // Força 1 → capacidade 5; proteção pesada (5) + utensílio (1) = 6 → sobrecarregado.
      equipmentChoices: ['protecao-pesada', 'utensilio'],
      accessorySkillChoices: { utensilio: ['crime'] },
    })
    expect(getSkillBonusTotal(draft, 'crime')).toBe(2 - 5 - 5)
  })

  it('poder de outra classe via Expansão de Conhecimento também traz o bônus', () => {
    const draft = makeDraft({
      class: 'combatant',
      nex: 30,
      powerChoices: ['transcend', 'transcend'],
      classFreeSkillChoices: ['technology'], // pré-requisito do Hacker
      paranormalPowerChoices: {
        'slot-0': { powerId: 'sensitive' }, // dá Conhecimento 1 para a Expansão
        'slot-1': { powerId: 'knowledge-expansion', classPowerId: 'hacker' },
      },
    })
    expect(getConditionalSkillBonuses(draft).map(b => b.source)).toContain('Hacker')
  })
})

describe('resolveDtInText (DT de habilidades, p. 80)', () => {
  it('troca a sigla pelo número: 10 + limite de PE + atributo', () => {
    const draft = makeDraft({
      class: 'combatant', nex: 25,
      attributes: { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 3 },
    })
    // NEX 25% → limite de PE 5 (Tabela 1.2); Vigor 3 → DT 18.
    expect(resolveDtInText(draft, 'teste de Vontade (DT Vig)')).toBe('teste de Vontade (DT 18 — Vig)')
    expect(getAbilityDt(draft, 'vigor')).toBe(18)
  })

  it('resolve mais de uma DT no mesmo texto, cada uma com seu atributo', () => {
    const draft = makeDraft({
      nex: 5,
      attributes: { agility: 3, strength: 1, intellect: 2, presence: 1, vigor: 1 },
    })
    // NEX 5% → limite 1. Agi 3 → 14; Int 2 → 13.
    expect(resolveDtInText(draft, 'Reflexos (DT Int) ou Vontade (DT Agi)'))
      .toBe('Reflexos (DT 13 — Int) ou Vontade (DT 14 — Agi)')
  })

  it('não mexe em DT numérica que o livro já dá fechada', () => {
    const draft = makeDraft({ nex: 5 })
    expect(resolveDtInText(draft, 'teste de Atualidades (DT 20)')).toBe('teste de Atualidades (DT 20)')
  })

  it('usa o atributo COM maldições (a ficha inteira usa)', () => {
    const semCarisma = makeDraft({
      nex: 5, attributes: { agility: 1, strength: 1, intellect: 1, presence: 2, vigor: 1 },
    })
    const comCarisma = makeDraft({
      ...semCarisma,
      patente: 'agente-elite',
      equipmentChoices: ['utensilio'],
      equipmentCurses: { utensilio: ['carisma'] },
    })
    expect(getAbilityDt(comCarisma, 'presence')).toBe(getAbilityDt(semCarisma, 'presence') + 1)
  })
})

describe('Degraus da habilidade de classe (Tabelas 1.3 a 1.5; M26 da sexta auditoria)', () => {
  const combatant = getOrdemClass('combatant')!
  const specialist = getOrdemClass('specialist')!
  const occultist = getOrdemClass('occultist')!

  it('o maior degrau alcançado de cada habilidade, na ordem em que elas chegam', () => {
    expect(getClassAbilitySteps(combatant, 5)).toEqual([{ nex: 5, name: 'Ataque Especial', value: '2 PE, +5' }])
    expect(getClassAbilitySteps(combatant, 50).map(step => step.value)).toEqual(['3 PE, +10'])
    expect(getClassAbilitySteps(combatant, 99).map(step => step.value)).toEqual(['5 PE, +20'])
    expect(getClassAbilitySteps(specialist, 35).map(step => `${step.name} (${step.value})`)).toEqual(['Perito (3 PE, +1d8)'])
    expect(getClassAbilitySteps(specialist, 75).map(step => `${step.name} (${step.value})`))
      .toEqual(['Perito (4 PE, +1d10)', 'Engenhosidade (expert)'])
    expect(getClassAbilitySteps(occultist, 55).map(step => step.value)).toEqual(['3º círculo'])
    expect(getClassAbilitySteps(combatant, 0)).toEqual([])
  })

  it('os degraus dos dados batem com as contas do motor (Perito e círculos)', () => {
    for (const nex of [5, 10, 25, 40, 55, 70, 85, 99]) {
      const perito = getClassAbilitySteps(specialist, nex).find(step => step.name === 'Perito')!
      const die = getExpertDie(nex)
      expect(perito.value).toBe(`${die.pe} PE, +${die.die}`)
      expect(getClassAbilitySteps(occultist, nex)[0].value).toBe(`${getMaxRitualCircle(nex)}º círculo`)
    }
  })
})

describe('Notas com valores resolvidos', () => {
  it('a habilidade de classe ganha o degrau do NEX; a escada da trilha fica só no texto', () => {
    // M26: a descrição lista a escada inteira, e a nota diz o degrau do NEX da ficha, no fim da linha
    // da habilidade (splitResolvedNotes), nunca numa linha à parte.
    const note = (draft: OrdemCharacterDraft, source: string) =>
      getResolvedAbilityNotes(draft).find(n => n.source === source)?.note
    expect(note(makeDraft({ class: 'combatant', nex: 25 }), 'Ataque Especial')).toBe('no seu NEX: 3 PE, +10')
    expect(note(makeDraft({ class: 'specialist', nex: 45 }), 'Eclético, Perito e Engenhosidade'))
      .toBe('no seu NEX: Perito (3 PE, +1d8) e Engenhosidade (veterano)')
    expect(note(makeDraft({ class: 'occultist', nex: 85 }), 'Escolhido pelo Outro Lado')).toBe('no seu NEX: 4º círculo')
    expect(getResolvedAbilityNotes(makeDraft({ class: null, nex: 25 }))).toEqual([])

    const medico = makeDraft({
      class: 'specialist', trilha: 'field-medic', nex: 65, classFreeSkillChoices: ['medicine'],
    })
    expect(getResolvedAbilityNotes(medico).map(n => n.source)).not.toContain('Paramédico')
  })

  it('Criar Selo resolve o máximo de selos pela Presença', () => {
    const draft = makeDraft({
      class: 'occultist', nex: 15, powerChoices: ['create-seal'],
      attributes: { agility: 1, strength: 1, intellect: 1, presence: 4, vigor: 1 },
    })
    expect(getResolvedAbilityNotes(draft).find(n => n.source === 'Criar Selo')?.note)
      .toBe('pode manter até 4 selos criados (Presença)')
  })

  it('Técnica Medicinal resolve o bônus de cura pelo Intelecto', () => {
    const draft = makeDraft({
      class: 'specialist', origin: 'healthcare-worker',
      attributes: { agility: 1, strength: 1, intellect: 3, presence: 1, vigor: 1 },
    })
    expect(getResolvedAbilityNotes(draft).find(n => n.source === 'Técnica Medicinal')?.note)
      .toBe('some +3 (Intelecto) no total de PV que curar')
  })

  it('splitResolvedNotes manda a nota pra linha da habilidade e guarda as órfãs', () => {
    const notes = [
      { source: 'Criar Selo', note: 'pode manter até 4 selos criados (Presença)' },
      { source: 'Habilidade que não está impressa', note: 'nota órfã' },
    ]
    const { inline, leftovers } = splitResolvedNotes(notes, ['Criar Selo', undefined])
    expect(inline.get('Criar Selo')).toBe('pode manter até 4 selos criados (Presença)')
    expect(inline.size).toBe(1)
    expect(leftovers).toEqual([{ source: 'Habilidade que não está impressa', note: 'nota órfã' }])
  })

  it('Patrocinador da Ordem (Magnata) sobe o limite de crédito um degrau', () => {
    // Recruta = Baixo → Médio.
    expect(getEffectiveCreditLimit(makeDraft({ origin: 'tycoon', patente: 'recruta' })))
      .toEqual({ level: 'Médio', source: 'Patrocinador da Ordem' })
    // Sem a origem, o crédito é o da Patente.
    expect(getEffectiveCreditLimit(makeDraft({ patente: 'recruta' }))).toEqual({ level: 'Baixo', source: null })
    // Teto: Ilimitado não sobe mais.
    expect(getEffectiveCreditLimit(makeDraft({ origin: 'tycoon', patente: 'agente-elite' })).level).toBe('Ilimitado')
  })
})

describe('getSheetExplosives (DT = 10 + limite de PE + atributo, p. 80)', () => {
  const agi3int2 = { agility: 3, strength: 1, intellect: 2, presence: 1, vigor: 1 }

  it('granada de fragmentação: Reflexos DT Agi, com dano e área', () => {
    // NEX 25% → limite de PE 5 (Tabela 1.2); Agilidade 3 → DT 18.
    const draft = makeDraft({ class: 'specialist', nex: 25, attributes: agi3int2, equipmentChoices: ['granada-fragmentacao'] })
    expect(getSheetExplosives(draft)).toEqual([{
      uid: 'granada-fragmentacao',
      name: 'Granada de Fragmentação',
      count: 1,
      damage: '8d6 perfuração',
      area: 'raio de 6m',
      range: 'Médio',
      resistance: { skill: 'Reflexos', dt: 18, effect: 'reduz o dano à metade', notes: [] },
    }])
  })

  it('unidades idênticas colapsam numa linha só, com a contagem (4 granadas = 1 teste ×4)', () => {
    const draft = makeDraft({
      class: 'specialist', nex: 25, attributes: agi3int2,
      equipmentChoices: ['granada-fragmentacao', 'granada-fragmentacao#2', 'granada-fragmentacao#3', 'granada-fragmentacao#4'],
    })
    const explosives = getSheetExplosives(draft)
    expect(explosives).toHaveLength(1)
    expect(explosives[0].name).toBe('Granada de Fragmentação')
    expect(explosives[0].count).toBe(4)
  })

  it('explosivos diferentes continuam em linhas separadas', () => {
    const draft = makeDraft({
      class: 'specialist', nex: 25, attributes: agi3int2,
      equipmentChoices: ['granada-fragmentacao', 'granada-fragmentacao#2', 'granada-fumaca'],
    })
    expect(getSheetExplosives(draft).map(e => `${e.name} ×${e.count}`)).toEqual([
      'Granada de Fragmentação ×2',
      'Granada de Fumaça ×1',
    ])
  })

  it('mina antipessoal usa DT Int, não DT Agi', () => {
    const draft = makeDraft({ class: 'specialist', nex: 25, attributes: agi3int2, equipmentChoices: ['mina-antipessoal'] })
    expect(getSheetExplosives(draft)[0].resistance?.dt).toBe(10 + 5 + 2) // Intelecto 2
  })

  it('granada de fumaça não permite teste de resistência nem causa dano', () => {
    const draft = makeDraft({ class: 'specialist', nex: 25, attributes: agi3int2, equipmentChoices: ['granada-fumaca'] })
    expect(getSheetExplosives(draft)[0].resistance).toBeNull()
    expect(getSheetExplosives(draft)[0].damage).toBeNull()
  })

  it('Perito em Explosivos soma o Intelecto na DT, com a nota da fonte', () => {
    const draft = makeDraft({
      class: 'specialist', nex: 25, attributes: agi3int2,
      powerChoices: ['explosives-expert'],
      equipmentChoices: ['granada-fragmentacao'],
    })
    const resistance = getSheetExplosives(draft)[0].resistance!
    expect(resistance.dt).toBe(10 + 5 + 3 + 2) // limite + Agi + Intelecto
    expect(resistance.notes).toEqual(['Perito em Explosivos +2'])
  })

  it('itens que não são explosivos ficam de fora', () => {
    const draft = makeDraft({ class: 'specialist', equipmentChoices: ['pistola', 'corda'] })
    expect(getSheetExplosives(draft)).toEqual([])
  })
})

describe('Defesa condicional e dados de dano por NEX', () => {
  it('Reflexos Defensivos: +5 em Defesa e em testes de resistência, com a condição', () => {
    const draft = makeDraft({ class: 'combatant', nex: 15, powerChoices: ['defensive-reflexes'] })
    expect(getConditionalDefenseBonuses(draft)).toEqual([
      { value: 5, condition: 'contra inimigos em alcance curto', appliesToResistanceTests: true, source: 'Reflexos Defensivos' },
    ])
  })

  it('Inquebrável (Tropa de Choque NEX 99%): +10 na Defesa enquanto machucado', () => {
    const draft = makeDraft({ class: 'combatant', trilha: 'shock-trooper', nex: 99 })
    expect(getConditionalDefenseBonuses(draft)).toContainEqual({
      value: 10, condition: 'enquanto estiver machucado', source: 'Inquebrável',
    })
    // Em NEX 65% a feature ainda não foi alcançada.
    expect(getConditionalDefenseBonuses(makeDraft({ class: 'combatant', trilha: 'shock-trooper', nex: 65 }))).toEqual([])
  })

  it('Ataque Furtivo (Infiltrador): o dado resolve pelo NEX, sem mostrar a escada', () => {
    const at = (nex: number) => getExtraDamageDiceNotes(makeDraft({ class: 'specialist', trilha: 'infiltrator', nex }))
    expect(at(10)).toEqual([{ source: 'Ataque Furtivo', dice: '1d6' }])
    expect(at(40)).toEqual([{ source: 'Ataque Furtivo', dice: '2d6' }])
    expect(at(65)).toEqual([{ source: 'Ataque Furtivo', dice: '3d6' }])
    expect(at(99)).toEqual([{ source: 'Ataque Furtivo', dice: '4d6' }])
    expect(at(5)).toEqual([])
  })
})

describe('getDefenseReactions (ações especiais de defesa, p. 88)', () => {
  it('sem treino em Reflexos nem Fortitude, nenhuma reação aparece', () => {
    // Ocultista: fixas Ocultismo e Vontade — nada de Reflexos/Fortitude.
    expect(getDefenseReactions(makeDraft({ class: 'occultist' }), 12)).toEqual({})
  })

  it('Esquiva (Reflexos treinado): Defesa + modificador de Reflexos', () => {
    const draft = makeDraft({ class: 'combatant', classFreeSkillChoices: ['reflexes'] })
    expect(getDefenseReactions(draft, 12).dodge).toEqual({ total: 17, included: [] })
    expect(getDefenseReactions(draft, 12).block).toBeUndefined()
  })

  it('o grau de treinamento sobe o modificador (veterano +10)', () => {
    const draft = makeDraft({
      class: 'combatant', nex: 35,
      classFreeSkillChoices: ['reflexes'],
      skillGradeChoices: [['reflexes']],
    })
    expect(getDefenseReactions(draft, 12).dodge?.total).toBe(22)
  })

  it('Bloqueio (Fortitude treinada): RD igual ao bônus de Fortitude', () => {
    const draft = makeDraft({ class: 'combatant', classFreeSkillChoices: ['fortitude'] })
    expect(getDefenseReactions(draft, 12).block).toEqual({ total: 5, included: [] })
    expect(getDefenseReactions(draft, 12).dodge).toBeUndefined()
  })

  it('Campo Protetor entra somado na esquiva, com a fonte nomeada', () => {
    // Campo Protetor exige Energia 1: o Afortunado no slot anterior (NEX 15) satisfaz o
    // pré-requisito no slot de NEX 30.
    const draft = makeDraft({
      class: 'combatant', nex: 30,
      classFreeSkillChoices: ['reflexes'],
      powerChoices: ['transcend', 'transcend'],
      paranormalPowerChoices: { 'slot-0': { powerId: 'fortunate' }, 'slot-1': { powerId: 'protective-field' } },
    })
    expect(getDefenseReactions(draft, 12).dodge).toEqual({
      total: 22, included: [{ source: 'Campo Protetor', value: 5 }],
    })
  })

  it('Casca Grossa soma o Vigor na RD do bloqueio, com a fonte nomeada', () => {
    const draft = makeDraft({
      class: 'combatant', trilha: 'shock-trooper', nex: 10,
      classFreeSkillChoices: ['fortitude'],
      attributes: { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 3 },
    })
    expect(getDefenseReactions(draft, 12).block).toEqual({
      total: 8, included: [{ source: 'Casca Grossa', value: 3 }],
    })
  })

  it('as condições de esquiva e bloqueio são reconhecidas; as demais, não', () => {
    expect(isDodgeCondition('ao usar a ação esquiva')).toBe(true)
    expect(isBlockCondition('ao bloquear')).toBe(true)
    expect(isDodgeCondition('enquanto estiver machucado')).toBe(false)
    expect(isBlockCondition('contra inimigos em alcance curto')).toBe(false)
  })
})

describe('Perito (habilidade do Especialista)', () => {
  // Especialista: 7 escolhas livres + Intelecto; aqui bastam algumas treinadas.
  const especialista = (over: Partial<OrdemCharacterDraft> = {}) => makeDraft({
    class: 'specialist',
    classFreeSkillChoices: ['athletics', 'crime', 'fighting', 'aim'],
    ...over,
  })

  it('só o Especialista tem a habilidade', () => {
    expect(hasExpertAbility(especialista())).toBe(true)
    expect(hasExpertAbility(makeDraft({ class: 'combatant' }))).toBe(false)
    expect(hasExpertAbility(makeDraft({ class: 'occultist' }))).toBe(false)
  })

  it('o dado e o custo crescem com o NEX (Tabela 1.4)', () => {
    expect(getExpertDie(5)).toEqual({ pe: 2, die: '1d6' })
    expect(getExpertDie(20)).toEqual({ pe: 2, die: '1d6' })
    expect(getExpertDie(25)).toEqual({ pe: 3, die: '1d8' })
    expect(getExpertDie(55)).toEqual({ pe: 4, die: '1d10' })
    expect(getExpertDie(85)).toEqual({ pe: 5, die: '1d12' })
    expect(getExpertDie(99)).toEqual({ pe: 5, die: '1d12' })
  })

  it('as opções são as perícias TREINADAS, sem Luta e Pontaria', () => {
    const options = getExpertSkillOptions(especialista())
    expect(options).toContain('athletics')
    expect(options).toContain('crime')
    expect(options).not.toContain('fighting')
    expect(options).not.toContain('aim')
  })

  it('exige as 2 escolhas para completar a etapa de perícias', () => {
    expect(isExpertChoiceComplete(especialista())).toBe(false)
    expect(isExpertChoiceComplete(especialista({ expertSkillChoices: ['athletics'] }))).toBe(false)
    expect(isExpertChoiceComplete(especialista({ expertSkillChoices: ['athletics', 'crime'] }))).toBe(true)
  })

  it('as outras classes não têm nada a preencher', () => {
    expect(isExpertChoiceComplete(makeDraft({ class: 'combatant' }))).toBe(true)
    expect(getExpertSkills(makeDraft({ class: 'combatant', expertSkillChoices: ['athletics'] }))).toEqual([])
  })

  it('escolha que deixou de ser treinada (ou é Luta/Pontaria) é descartada', () => {
    // 'stealth' não está mais entre as treinadas → sai.
    const draft = especialista({ expertSkillChoices: ['athletics', 'stealth'] })
    expect(getExpertSkills(draft)).toEqual(['athletics'])
    expect(isExpertChoiceComplete(draft)).toBe(false)
    // Luta nunca vale, mesmo treinada.
    expect(getExpertSkills(especialista({ expertSkillChoices: ['fighting', 'crime'] }))).toEqual(['crime'])
  })

  it('a marcada que não vale fica guardada e reprova, mesmo com as duas válidas (p. 28, M11)', () => {
    const extra = especialista({ expertSkillChoices: ['athletics', 'crime', 'fighting'] })
    expect(getInvalidExpertPicks(extra)).toEqual([{ index: 2, skillId: 'fighting', issue: 'forbidden' }])
    expect(isExpertChoiceComplete(extra)).toBe(false)
    expect(getExpertSkills(extra)).toEqual(['athletics', 'crime'])
    const untrained = especialista({ expertSkillChoices: ['athletics', 'crime', 'stealth'] })
    expect(getInvalidExpertPicks(untrained)).toEqual([{ index: 2, skillId: 'stealth', issue: 'untrained' }])
    expect(isExpertChoiceComplete(untrained)).toBe(false)
    // A marcada duas vezes vale uma vez só, e a ficha a mostra uma vez.
    const twice = especialista({ expertSkillChoices: ['athletics', 'athletics'] })
    expect(getInvalidExpertPicks(twice)).toEqual([{ index: 1, skillId: 'athletics', issue: 'repeated' }])
    expect(isExpertChoiceComplete(twice)).toBe(false)
    expect(getExpertSkills(twice)).toEqual(['athletics'])
    expect(getInvalidExpertPicks(especialista({ expertSkillChoices: ['athletics', 'alquimia'] })))
      .toEqual([{ index: 1, skillId: 'alquimia', issue: 'unknown' }])
    // Fora do Especialista, nada a conferir.
    expect(getInvalidExpertPicks(makeDraft({ class: 'combatant', expertSkillChoices: ['fighting'] }))).toEqual([])
  })
})

describe('getBonusRitualSlots (Graduado: Saber Ampliado + Grimório Ritualístico)', () => {
  const scholar = (nex: number, overrides: Partial<OrdemCharacterDraft> = {}) =>
    makeDraft({ class: 'occultist', trilha: 'scholar', nex, ...overrides })

  it('Saber Ampliado (NEX 10%) abre 1 slot de 1º círculo', () => {
    const slots = getBonusRitualSlots(scholar(10))
    expect(slots).toHaveLength(1)
    expect(slots[0].circles).toEqual([1])
    expect(slots[0].featureName).toBe('Saber Ampliado')
  })

  it('não abre nada antes do NEX da feature', () => {
    expect(getBonusRitualSlots(scholar(5))).toEqual([])
  })

  it('abre +1 slot por círculo liberado depois da feature (2º/3º/4º)', () => {
    expect(getBonusRitualSlots(scholar(25)).map(s => s.circles)).toEqual([[1], [2]])
    // NEX 55%: 1º + 2º + 3º do Saber Ampliado; o Grimório (NEX 40%) traz INT slots + o 3º.
    const at55 = getBonusRitualSlots(scholar(55, { attributes: { agility: 1, strength: 1, intellect: 2, presence: 1, vigor: 1 } }))
    expect(at55.filter(s => s.featureName === 'Saber Ampliado').map(s => s.circles)).toEqual([[1], [2], [3]])
    expect(at55.filter(s => s.featureName === 'Grimório Ritualístico').map(s => s.circles))
      .toEqual([[1, 2], [1, 2], [3]])
  })

  it('Grimório Ritualístico usa o Intelecto no NEX em que a feature foi recebida (40%)', () => {
    const base = { agility: 1, strength: 1, intellect: 2, presence: 1, vigor: 1 }
    // Aumento de Atributo do NEX 20% em Intelecto conta (veio antes do NEX 40%).
    const comAumento = scholar(40, { attributes: base, attributeIncreaseChoices: ['intellect'] })
    expect(getBonusRitualSlots(comAumento).filter(s => s.featureName === 'Grimório Ritualístico')).toHaveLength(3)
    // Aumento do NEX 50% NÃO conta (veio depois da feature).
    const depois = scholar(50, { attributes: base, attributeIncreaseChoices: [null, 'intellect'] })
    expect(getBonusRitualSlots(depois).filter(s => s.featureName === 'Grimório Ritualístico')).toHaveLength(2)
  })

  it('a Versatilidade (NEX 50%) concede Saber Ampliado só com os círculos posteriores ao 50%', () => {
    const draft = makeDraft({
      class: 'occultist', trilha: 'conduit', nex: 85,
      versatilityChoice: { kind: 'trilha', trilhaId: 'scholar' },
    })
    // 1º (base) + 3º (NEX 55%) + 4º (NEX 85%); o 2º foi liberado no NEX 25%, antes da feature.
    expect(getBonusRitualSlots(draft).map(s => s.circles)).toEqual([[1], [3], [4]])
  })

  it('resolve o ritual e o elemento escolhidos, e ignora ritual fora do círculo do slot', () => {
    const key = 'scholar-10-base-0'
    const ok = scholar(10, { bonusRitualChoices: { [key]: 'amaldicoar-arma' } })
    expect(getBonusRitualSlots(ok)[0].ritual?.id).toBe('amaldicoar-arma')
    // Multi-elemento sem elemento escolhido = incompleto.
    expect(getBonusRitualSlots(ok)[0].complete).toBe(false)
    expect(areBonusRitualSlotsComplete(ok)).toBe(false)

    const comElemento = scholar(10, {
      bonusRitualChoices: { [key]: 'amaldicoar-arma' },
      ritualElementChoices: { [bonusRitualElementKey(key)]: 'blood' },
    })
    expect(getBonusRitualSlots(comElemento)[0].complete).toBe(true)
    expect(areBonusRitualSlotsComplete(comElemento)).toBe(true)

    // Ritual de 2º círculo num slot travado no 1º é descartado.
    const foraDoCirculo = scholar(10, { bonusRitualChoices: { [key]: 'aprimorar-fisico' } })
    expect(getBonusRitualSlots(foraDoCirculo)[0].ritual).toBeNull()

    // O elemento sai da lista do ritual (Amaldiçoar Arma, p. 124; M18 da sexta auditoria).
    const semOElemento = scholar(10, {
      bonusRitualChoices: { [key]: 'amaldicoar-arma' },
      ritualElementChoices: { [bonusRitualElementKey(key)]: 'fear' },
    })
    expect(getBonusRitualSlots(semOElemento)[0]).toMatchObject({ element: 'fear', complete: false })
    expect(areBonusRitualSlotsComplete(semOElemento)).toBe(false)
  })

  it('os rituais dos slots bônus entram em getGrantedRituals com a fonte', () => {
    const key = 'scholar-10-base-0'
    const draft = scholar(10, { bonusRitualChoices: { [key]: 'armadura-de-sangue' } })
    const entry = getGrantedRituals(draft).find(g => g.ritual.id === 'armadura-de-sangue')
    expect(entry?.source).toBe('Saber Ampliado (Trilha Graduado)')
    expect(entry?.element).toBe('blood')
  })

  // M16 da sexta auditoria: cada ritual se conhece uma vez, e o de mais de um elemento uma vez por
  // elemento (F32). O espaço bônus que repete quem veio antes, na ordem da etapa, fica guardado, sem
  // ensinar o ritual de novo, até a troca.
  it('o espaço bônus que repete um ritual já conhecido fica incompleto e não ensina de novo (M16)', () => {
    const key = 'scholar-10-base-0'
    const fromOccultist = scholar(10, {
      ritualChoices: ['armadura-de-sangue', null, null, null],
      bonusRitualChoices: { [key]: 'armadura-de-sangue' },
    })
    expect(getBonusRitualSlots(fromOccultist)[0]).toMatchObject({ repeatedBy: 'Ritual 1 do Ocultista', complete: false })
    expect(areBonusRitualSlotsComplete(fromOccultist)).toBe(false)
    expect(getGrantedRituals(fromOccultist).filter(g => g.ritual.id === 'armadura-de-sangue')).toEqual([])

    // O Aprender Ritual vem antes dos espaços bônus.
    const fromLearn = scholar(15, {
      powerChoices: ['transcend'],
      paranormalPowerChoices: { 'slot-0': { powerId: 'learn-ritual', ritualId: 'armadura-de-sangue' } },
      bonusRitualChoices: { [key]: 'armadura-de-sangue' },
    })
    expect(getBonusRitualSlots(fromLearn)[0].repeatedBy).toBe('Aprender Ritual (Transcender — poder de NEX 15%)')

    // Entre dois espaços bônus, o de depois é que troca. No NEX 40%: os dois do Saber Ampliado (o
    // 1º círculo e o 2º) e os dois do Grimório Ritualístico (Intelecto 2).
    const twice = scholar(40, {
      attributes: { agility: 1, strength: 1, intellect: 2, presence: 1, vigor: 1 },
      bonusRitualChoices: { [key]: 'armadura-de-sangue', 'scholar-40-base-1': 'armadura-de-sangue' },
    })
    expect(getBonusRitualSlots(twice).map(slot => slot.repeatedBy)).toEqual([null, null, null, 'Saber Ampliado (Trilha Graduado)'])

    // O Amaldiçoar Arma se repete só no mesmo elemento.
    const curse = (element: 'blood' | 'death') => scholar(10, {
      ritualChoices: ['amaldicoar-arma', null, null, null],
      ritualElementChoices: { 0: 'blood', [bonusRitualElementKey(key)]: element },
      bonusRitualChoices: { [key]: 'amaldicoar-arma' },
    })
    expect(getBonusRitualSlots(curse('blood'))[0]).toMatchObject({ repeatedBy: 'Ritual 1 do Ocultista', complete: false })
    expect(getBonusRitualSlots(curse('death'))[0]).toMatchObject({ repeatedBy: null, complete: true })
  })
})

describe('getTrilhaHpBonus (Casca Grossa, Tropa de Choque NEX 10%)', () => {
  it('+1 PV por degrau de NEX alcançado, retroativo', () => {
    // NEX 10% = 2 degraus desde o 0% (0→5→10).
    expect(getTrilhaHpBonus(makeDraft({ class: 'combatant', trilha: 'shock-trooper', nex: 10 }))).toBe(2)
    // NEX 99% = 20 degraus.
    expect(getTrilhaHpBonus(makeDraft({ class: 'combatant', trilha: 'shock-trooper', nex: 99 }))).toBe(20)
  })

  it('só conta a partir do NEX da feature e só na trilha certa', () => {
    expect(getTrilhaHpBonus(makeDraft({ class: 'combatant', trilha: 'shock-trooper', nex: 5 }))).toBe(0)
    expect(getTrilhaHpBonus(makeDraft({ class: 'combatant', trilha: 'warrior', nex: 99 }))).toBe(0)
  })

  it('a Versatilidade (NEX 50%) que concede Casca Grossa também dá o PV', () => {
    const draft = makeDraft({
      class: 'combatant', trilha: 'warrior', nex: 50,
      versatilityChoice: { kind: 'trilha', trilhaId: 'shock-trooper' },
    })
    expect(getTrilhaHpBonus(draft)).toBe(10)
  })

  // M13 da sexta auditoria: "o primeiro poder de uma trilha de combatente que não a sua" (p. 26).
  it('a Versatilidade com a própria trilha não vale: fica guardada, sem repetir a habilidade', () => {
    const cls = getOrdemClass('combatant')!
    const own = makeDraft({
      class: 'combatant', trilha: 'shock-trooper', nex: 50,
      versatilityChoice: { kind: 'trilha', trilhaId: 'shock-trooper' },
    })
    expect(isVersatilityTrilhaValid(own, cls, 'shock-trooper')).toBe(false)
    expect(isVersatilityTrilhaValid(own, cls, 'warrior')).toBe(true)
    expect(getActiveVersatility(own)).toBeNull()
    expect(own.versatilityChoice).toEqual({ kind: 'trilha', trilhaId: 'shock-trooper' })
    // A Casca Grossa vem uma vez, pela trilha: 1 PV por degrau de NEX.
    expect(getTrilhaHpBonus(own)).toBe(10)
    expect(getReachedTrilhaFeaturesWithSource(own).filter(item => item.source === 'Versatilidade')).toEqual([])
  })

  it('entra no PV final da ficha', () => {
    const cls = getOrdemClass('combatant')!
    const base = makeDraft({ class: 'combatant', trilha: 'warrior', nex: 10 })
    const cascaGrossa = makeDraft({ class: 'combatant', trilha: 'shock-trooper', nex: 10 })
    expect(getCursedDerivedStats(cascaGrossa, cls).hp - getCursedDerivedStats(base, cls).hp).toBe(2)
  })
})

describe('hasCarryCapacityIntellectBonus (Inventário Otimizado, Técnico NEX 10%)', () => {
  it('só vale a partir do NEX 10% da trilha Técnico', () => {
    expect(hasCarryCapacityIntellectBonus(makeDraft({ class: 'specialist', trilha: 'technician', nex: 10 }))).toBe(true)
    expect(hasCarryCapacityIntellectBonus(makeDraft({ class: 'specialist', trilha: 'technician', nex: 5 }))).toBe(false)
    expect(hasCarryCapacityIntellectBonus(makeDraft({ class: 'specialist', trilha: 'field-medic', nex: 99 }))).toBe(false)
  })
})

describe('getWorkToolBonus (Ferramenta de Trabalho, origem Operário)', () => {
  it('Operário dá +1; outras origens não dão nada', () => {
    expect(getWorkToolBonus(makeDraft({ origin: 'laborer' }))).toBe(1)
    expect(getWorkToolBonus(makeDraft({ origin: 'academic' }))).toBe(0)
    expect(getWorkToolBonus(makeDraft({ origin: null }))).toBe(0)
  })
})

describe('getEffectiveAttributes', () => {
  it('sem aumentos, devolve os atributos base', () => {
    const draft = makeDraft({ attributes: { agility: 2, strength: 0, intellect: 3, presence: 3, vigor: 1 } })
    expect(getEffectiveAttributes(draft)).toEqual({ agility: 2, strength: 0, intellect: 3, presence: 3, vigor: 1 })
  })

  it('aplica os aumentos de atributo escolhidos', () => {
    const draft = makeDraft({
      nex: 80,
      attributes: { agility: 2, strength: 0, intellect: 3, presence: 3, vigor: 1 },
      attributeIncreaseChoices: ['strength', 'strength', 'vigor'],
    })
    expect(getEffectiveAttributes(draft)).toEqual({ agility: 2, strength: 2, intellect: 3, presence: 3, vigor: 2 })
  })

  it('nunca ultrapassa o teto 5', () => {
    const draft = makeDraft({
      nex: 99,
      attributes: { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 2 },
      attributeIncreaseChoices: ['vigor', 'vigor', 'vigor', 'vigor'],
    })
    expect(getEffectiveAttributes(draft).vigor).toBe(5)
  })

  // M12 da sexta auditoria: "Você não pode aumentar um atributo além de 5 desta forma" (p. 26).
  it('o +1 que passaria de 5 e o que não é atributo ficam guardados, sem somar, e não valem', () => {
    const above = makeDraft({
      nex: 99,
      attributes: { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 3 },
      attributeIncreaseChoices: ['vigor', 'vigor', 'vigor', 'agility'],
    })
    expect(getInvalidAttributeIncreases(above)).toEqual([{ index: 2, nex: 80, attribute: 'vigor', issue: 'aboveCap' }])
    expect(getEffectiveAttributes(above)).toMatchObject({ vigor: 5, agility: 2 })
    // No NEX 50%, os dois primeiros ainda cabem: o terceiro dorme.
    expect(getInvalidAttributeIncreases({ ...above, nex: 50 })).toEqual([])

    const unknown = makeDraft({ nex: 50, attributeIncreaseChoices: ['sorte', 'vigor'] as unknown as OrdemCharacterDraft['attributeIncreaseChoices'] })
    expect(getInvalidAttributeIncreases(unknown)).toEqual([{ index: 0, nex: 20, attribute: 'sorte', issue: 'unknown' }])
    const effective = getEffectiveAttributes(unknown)
    expect(Object.keys(effective).sort()).toEqual(['agility', 'intellect', 'presence', 'strength', 'vigor'])
    expect(effective.vigor).toBe(unknown.attributes.vigor + 1)
  })

  // M1 da sexta auditoria: "Em NEX 20%, e novamente em NEX 50%, 80% e 95%, aumente um atributo" (p. 26).
  it('o aumento guardado acima do NEX da ficha fica dormente, também nos números', () => {
    const draft = makeDraft({
      nex: 20,
      class: 'combatant',
      attributes: { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 1 },
      attributeIncreaseChoices: ['vigor', 'vigor', 'presence'],
    })
    expect(getEffectiveAttributes(draft)).toEqual({ agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 2 })
    expect(getEffectiveAttributesAtNex(draft, 50).vigor).toBe(3)
    // Os PV da ficha contam só o Vigor 2: 20 + 2 + 4 × (4 + 2).
    expect(getCursedDerivedStats(draft, getOrdemClass('combatant')!).hp).toBe(46)
  })

  // F16: aumentar Vigor/Presença via Aumento de Atributo recalcula PV/PE retroativamente,
  // como se o valor novo valesse desde o NEX 5% (PV/PE máximos são derivados, pág. 36).
  it('F16: +1 Vigor (Aumento de Atributo) aumenta o PV retroativamente em todos os degraus de NEX', () => {
    const combatant = getOrdemClass('combatant')!
    const base = makeDraft({ attributes: { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 1 } })
    const increased = makeDraft({
      nex: 20,
      attributes: { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 1 },
      attributeIncreaseChoices: ['vigor'],
    })
    // NEX 20% = 4 degraus desde o 0%. Vigor 1→2: +1 no inicial e +1 por degrau = +5 PV.
    const hpBefore = deriveStats(combatant, getEffectiveAttributes(base), 20).hp
    const hpAfter = deriveStats(combatant, getEffectiveAttributes(increased), 20).hp
    expect(hpBefore).toBe(20 + 1 + 4 * (4 + 1)) // 41
    expect(hpAfter).toBe(20 + 2 + 4 * (4 + 2)) // 46
    expect(hpAfter - hpBefore).toBe(1 + 4)
  })

  it('F16: +1 Presença (Aumento de Atributo) aumenta o PE retroativamente em todos os degraus de NEX', () => {
    const occultist = getOrdemClass('occultist')!
    const increased = makeDraft({
      nex: 50,
      attributes: { agility: 1, strength: 1, intellect: 1, presence: 2, vigor: 0 },
      attributeIncreaseChoices: ['presence'],
    })
    // NEX 50% = 10 degraus desde o 0%. Presença efetiva 3: PE = 4+3 + 10×(4+3).
    expect(deriveStats(occultist, getEffectiveAttributes(increased), 50).pe).toBe(4 + 3 + 10 * (4 + 3))
  })
})

describe('getSkillGradeCount (Grau de Treinamento, p. 26)', () => {
  // M35 da sexta auditoria: o Intelecto de agora, com todos os aumentos alcançados (decisão do dono de 2026-12-10).
  it('conta a base da classe e o Intelecto do NEX da ficha, com os aumentos', () => {
    const attributes = { agility: 1, strength: 1, intellect: 2, presence: 2, vigor: 2 }
    const combatant = getOrdemClass('combatant')!
    expect(getSkillGradeCount(makeDraft({ nex: 35, attributes }), combatant)).toBe(3)
    const raised = makeDraft({ nex: 80, attributes, attributeIncreaseChoices: ['vigor', 'vigor', 'intellect'] })
    expect(getSkillGradeCount(raised, combatant)).toBe(4)
    expect(getSkillGradeCount(raised, getOrdemClass('specialist')!)).toBe(8)
    // O aumento de um NEX acima do da ficha ainda não vale.
    expect(getSkillGradeCount({ ...raised, nex: 70 }, combatant)).toBe(3)
  })
})

describe('getSkillGrade', () => {
  it('perícia não treinada é destreinado', () => {
    const draft = makeDraft({ origin: 'academic' }) // science, investigation
    expect(getSkillGrade(draft, 'occultism')).toBe('destreinado')
  })

  it('perícia treinada (origem/classe) começa em treinado', () => {
    const draft = makeDraft({ origin: 'academic' })
    expect(getSkillGrade(draft, 'science')).toBe('treinado')
  })

  it('cada escolha de Grau de Treinamento sobe um grau (treinado → veterano → expert)', () => {
    const draft = makeDraft({ origin: 'academic', nex: 35, skillGradeChoices: [['science']] })
    expect(getSkillGrade(draft, 'science')).toBe('veterano')

    const draft2 = makeDraft({ origin: 'academic', nex: 70, skillGradeChoices: [['science'], ['science']] })
    expect(getSkillGrade(draft2, 'science')).toBe('expert')
  })

  it('não passa de expert mesmo com escolhas demais', () => {
    const draft = makeDraft({ origin: 'academic', nex: 99, skillGradeChoices: [['science'], ['science'], ['science']] })
    expect(getSkillGrade(draft, 'science')).toBe('expert')
  })

  it('o grau guardado num NEX acima do da ficha dorme', () => {
    const draft = makeDraft({ origin: 'academic', nex: 35, skillGradeChoices: [['science'], ['science']] })
    expect(getSkillGrade(draft, 'science')).toBe('veterano')
    expect(getSkillGrade({ ...draft, nex: 30 }, 'science')).toBe('treinado')
  })
})

describe('o grau das perícias, na ordem do NEX (p. 26; M9, M10 e M34 da sexta auditoria)', () => {
  // Acadêmico: Ciências e Investigação; Ocultista: Ocultismo e Vontade.
  const base = (overrides: Partial<OrdemCharacterDraft>) => makeDraft({ origin: 'academic', class: 'occultist', ...overrides })
  const where = (draft: OrdemCharacterDraft) => getSkillGradeSteps(draft).map(step => `${step.kind}:${step.key}@${step.nex}`)

  it('o Grau de Treinamento sobe só a treinada: a destreinada, a repetida e a desconhecida ficam marcadas, sem subir', () => {
    const draft = base({ nex: 35, skillGradeChoices: [['science', 'science', 'stealth', 'alquimia']] })
    const [grade] = getSkillGradeSteps(draft)
    expect(grade.options).toEqual(['science', 'investigation', 'occultism', 'willpower'])
    expect(grade.invalid).toEqual([
      { index: 1, skillId: 'science', issue: 'repeated' },
      { index: 2, skillId: 'stealth', issue: 'untrained' },
      { index: 3, skillId: 'alquimia', issue: 'unknown' },
    ])
    expect(getSkillGrade(draft, 'science')).toBe('veterano')
    expect(getSkillGrade(draft, 'stealth')).toBe('destreinado')
    // Na ordem das treinadas: a origem, as fixas da classe.
    expect(getEligibleSkillGradeOptions(draft, 0)).toEqual(['science', 'investigation', 'occultism', 'willpower'])
  })

  it('a expert não sobe mais: nem no Grau de Treinamento, nem no Treinamento em Perícia', () => {
    const draft = base({
      nex: 75, skillGradeChoices: [['science'], ['science']],
      powerChoices: [null, null, null, null, 'skill-training'], powerParams: { 'slot-4': ['science', 'stealth'] },
    })
    expect(where(draft)).toEqual(['grade:0@35', 'grade:1@70', 'training:slot-4@75'])
    const [, at70, at75] = getSkillGradeSteps(draft)
    expect(at70.before.science).toBe('veterano')
    expect(at75.invalid).toEqual([{ index: 0, skillId: 'science', issue: 'expert' }])
    expect(at75.options).not.toContain('science')
    expect(getSkillGrade(draft, 'science')).toBe('expert')
    const third = base({ nex: 70, skillGradeChoices: [['science'], ['science', 'science']] })
    expect(getSkillGradeSteps(third)[1].invalid).toEqual([{ index: 1, skillId: 'science', issue: 'repeated' }])
  })

  it('o Treinamento em Perícia conta pelo NEX do espaço do poder (M34)', () => {
    // No espaço do NEX 15%, só treina; no do 45%, a treinada vira veterana.
    const draft = base({
      nex: 45,
      powerChoices: ['skill-training', null, 'skill-training'],
      powerParams: { 'slot-0': ['stealth', 'science'], 'slot-2': ['stealth', 'occultism'] },
    })
    expect(where(draft)).toEqual(['training:slot-0@15', 'grade:0@35', 'training:slot-2@45'])
    const [at15, , at45] = getSkillGradeSteps(draft)
    expect(at15.invalid).toEqual([{ index: 1, skillId: 'science', issue: 'needsNex35' }])
    expect(at15.options).toContain('stealth')
    expect(at15.options).not.toContain('science')
    expect(at45.options).toContain('science')
    expect(at45.invalid).toEqual([])
    expect(getSkillGrade(draft, 'science')).toBe('treinado')
    expect(getSkillGrade(draft, 'stealth')).toBe('veterano')
    expect(getSkillGrade(draft, 'occultism')).toBe('veterano')

    // A veterana só vira expert num espaço do NEX 70% em diante.
    const veteran = base({
      nex: 45, skillGradeChoices: [['science']],
      powerChoices: [null, null, 'skill-training'], powerParams: { 'slot-2': ['science', 'stealth'] },
    })
    expect(getSkillGradeSteps(veteran)[1].invalid).toEqual([{ index: 0, skillId: 'science', issue: 'needsNex70' }])
    expect(getSkillGrade(veteran, 'science')).toBe('veterano')
    const late = base({
      nex: 75, skillGradeChoices: [['science'], ['occultism']],
      powerChoices: [null, null, null, null, 'skill-training'], powerParams: { 'slot-4': ['science', 'occultism'] },
    })
    expect(getSkillGrade(late, 'science')).toBe('expert')
    expect(getSkillGrade(late, 'occultism')).toBe('expert')
  })

  it('o Treinamento em Perícia da Versatilidade vem no NEX 50%', () => {
    const draft = base({
      nex: 50, skillGradeChoices: [['science']],
      versatilityChoice: { kind: 'power', powerId: 'skill-training' }, powerParams: { versatility: ['occultism', 'science'] },
    })
    expect(where(draft)).toEqual(['grade:0@35', 'training:versatility@50'])
    expect(getSkillGradeSteps(draft)[1].invalid).toEqual([{ index: 1, skillId: 'science', issue: 'needsNex70' }])
    expect(getSkillGrade(draft, 'occultism')).toBe('veterano')
  })
})

describe('getAvailablePowerOptions', () => {
  it('exclui poderes já escolhidos que não são repetíveis', () => {
    const combatant = getOrdemClass('combatant')!
    const draft = makeDraft({ class: 'combatant', powerChoices: ['heavy-weapons'] })
    const options = getAvailablePowerOptions(draft, combatant)
    expect(options.find(p => p.id === 'heavy-weapons')).toBeUndefined()
  })

  it('mantém poderes repetíveis (Transcender, Treinamento em Perícia) mesmo já escolhidos', () => {
    const combatant = getOrdemClass('combatant')!
    const draft = makeDraft({ class: 'combatant', powerChoices: ['transcend'] })
    const options = getAvailablePowerOptions(draft, combatant)
    expect(options.find(p => p.id === 'transcend')).toBeDefined()
  })

  it('só lista poderes da classe (Ocultista não vê poderes de Combatente)', () => {
    const occultist = getOrdemClass('occultist')!
    const draft = makeDraft({ class: 'occultist' })
    const options = getAvailablePowerOptions(draft, occultist)
    expect(options.find(p => p.id === 'heavy-weapons')).toBeUndefined()
    expect(options.find(p => p.id === 'create-seal')).toBeDefined()
  })

  it('com slotIndex, isenta a própria escolha do slot da exclusão (senão o slot nunca aparece marcado)', () => {
    const combatant = getOrdemClass('combatant')!
    const draft = makeDraft({
      class: 'combatant',
      attributes: { agility: 1, strength: 2, intellect: 1, presence: 1, vigor: 1 },
      powerChoices: ['heavy-weapons', 'heavy-blow'],
    })

    // Slot 0 (escolheu heavy-weapons): a própria escolha continua na lista dele.
    const slot0Options = getAvailablePowerOptions(draft, combatant, 0)
    expect(slot0Options.find(p => p.id === 'heavy-weapons')).toBeDefined()
    // ...mas o que o slot 1 escolheu não aparece pro slot 0.
    expect(slot0Options.find(p => p.id === 'heavy-blow')).toBeUndefined()

    // Slot 1 (escolheu heavy-blow): idem, ao contrário.
    const slot1Options = getAvailablePowerOptions(draft, combatant, 1)
    expect(slot1Options.find(p => p.id === 'heavy-blow')).toBeDefined()
    expect(slot1Options.find(p => p.id === 'heavy-weapons')).toBeUndefined()
  })

  it('sem slotIndex (uso da Versatilidade), exclui qualquer poder já escolhido em algum slot regular', () => {
    const combatant = getOrdemClass('combatant')!
    const draft = makeDraft({ class: 'combatant', powerChoices: ['heavy-weapons'] })
    const options = getAvailablePowerOptions(draft, combatant)
    expect(options.find(p => p.id === 'heavy-weapons')).toBeUndefined()
  })

  it('filtra pré-requisitos de atributo, NEX, perícia e poder anterior no instante da aquisição', () => {
    const combatant = getOrdemClass('combatant')!
    const initial = makeDraft({ class: 'combatant', nex: 15 })
    const initialOptions = getAvailablePowerOptions(initial, combatant, 0)
    expect(initialOptions.find(p => p.id === 'heavy-weapons')).toBeUndefined()
    expect(initialOptions.find(p => p.id === 'heavy-armor-proficiency')).toBeUndefined()
    expect(initialOptions.find(p => p.id === 'sure-shot')).toBeUndefined()

    const at30 = makeDraft({
      class: 'combatant', nex: 30,
      attributes: { agility: 1, strength: 2, intellect: 1, presence: 1, vigor: 1 },
      classChoiceGroupPicks: ['fighting', 'fortitude'],
      powerChoices: ['heavy-weapons'],
    })
    expect(getAvailablePowerOptions(at30, combatant, 1).find(p => p.id === 'heavy-armor-proficiency')).toBeDefined()

    const at45 = makeDraft({
      ...at30,
      nex: 45,
      powerChoices: ['heavy-weapons', 'heavy-armor-proficiency'],
    })
    expect(getAvailablePowerOptions(at45, combatant, 2).find(p => p.id === 'war-tank')).toBeDefined()
  })
})

describe('getClassPowerOptions (catálogo de um ponto de escolha)', () => {
  const combatant = getOrdemClass('combatant')!

  it('lista TODOS os poderes da classe, inclusive os bloqueados', () => {
    const options = getClassPowerOptions(makeDraft({ class: 'combatant', nex: 15 }), combatant, 0)
    expect(options).toHaveLength(19)
    expect(options.some(o => !o.available)).toBe(true)
  })

  it('explica o pré-requisito de atributo com o valor que falta', () => {
    const draft = makeDraft({
      class: 'combatant', nex: 15,
      attributes: { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 1 },
    })
    const heavyWeapons = getClassPowerOptions(draft, combatant, 0).find(o => o.power.id === 'heavy-weapons')
    expect(heavyWeapons?.available).toBe(false)
    expect(heavyWeapons?.reasons).toEqual(['Requer Força 2 (você tem 1)'])
  })

  it('explica o pré-requisito de NEX com o NEX da escolha', () => {
    const draft = makeDraft({
      class: 'combatant', nex: 15,
      attributes: { agility: 1, strength: 2, intellect: 1, presence: 1, vigor: 1 },
    })
    const heavyArmor = getClassPowerOptions(draft, combatant, 0).find(o => o.power.id === 'heavy-armor-proficiency')
    expect(heavyArmor?.available).toBe(false)
    expect(heavyArmor?.reasons.some(r => r.includes('NEX'))).toBe(true)
  })

  it('poder não-repetível já escolhido em outro slot vem com o motivo, não escondido', () => {
    const draft = makeDraft({
      class: 'combatant', nex: 30,
      attributes: { agility: 1, strength: 2, intellect: 1, presence: 1, vigor: 1 },
      powerChoices: ['heavy-weapons'],
    })
    const option = getClassPowerOptions(draft, combatant, 1).find(o => o.power.id === 'heavy-weapons')
    expect(option?.available).toBe(false)
    expect(option?.reasons).toEqual(['Já escolhido em outro poder (não é repetível)'])
  })

  it('concorda com getAvailablePowerOptions (mesma regra, uma fonte)', () => {
    const draft = makeDraft({ class: 'combatant', nex: 30, powerChoices: ['heavy-blow'] })
    expect(getClassPowerOptions(draft, combatant, 1).filter(o => o.available).map(o => o.power.id))
      .toEqual(getAvailablePowerOptions(draft, combatant, 1).map(p => p.id))
  })
})

describe('Mestre em Elemento: o elemento do Especialista (p. 34, M6 da sexta auditoria)', () => {
  const occultist = getOrdemClass('occultist')!
  const withSpecialist = (overrides: Partial<OrdemCharacterDraft> = {}) => makeDraft({
    class: 'occultist', nex: 45,
    powerChoices: ['element-specialist', 'create-seal'],
    powerParams: { 'slot-0': ['blood'] },
    ...overrides,
  })

  it('o espaço do NEX 45% oferece o Mestre a quem tem o Especialista, em qualquer elemento', () => {
    expect(getAvailablePowerOptions(withSpecialist(), occultist, 2).map(p => p.id)).toContain('element-master')
    expect(getClassPowerCatalog(withSpecialist(), occultist, 3).find(e => e.power.id === 'element-master')?.targetSlot).toBe(2)
    // Sem o Especialista antes, o motivo é o pré-requisito.
    const without = getClassPowerOptions(makeDraft({ class: 'occultist', nex: 45 }), occultist, 2).find(o => o.power.id === 'element-master')
    expect(without?.reasons).toEqual(['Requer Especialista em Elemento no mesmo elemento'])
    // A Versatilidade também o oferece.
    const at50 = withSpecialist({ nex: 50, powerChoices: ['element-specialist', 'create-seal', 'guided-by-the-paranormal'] })
    expect(getAvailablePowerOptions(at50, occultist).map(p => p.id)).toContain('element-master')
  })

  it('o elemento do Mestre fica preso ao do Especialista que veio antes', () => {
    const master = (element: string) => withSpecialist({
      powerChoices: ['element-specialist', 'create-seal', 'element-master'],
      powerParams: { 'slot-0': ['blood'], 'slot-2': [element] },
    })
    expect(getTiedPowerElements(master('blood'))).toEqual([{ key: 'slot-2', powerId: 'element-master', fromPowerId: 'element-specialist', element: 'blood' }])
    expect(getMismatchedPowerElements(master('blood'))).toEqual([])
    expect(getMismatchedPowerElements(master('death'))).toEqual([
      { key: 'slot-2', powerId: 'element-master', fromPowerId: 'element-specialist', element: 'blood', chosen: 'death' },
    ])
    // O Especialista sem elemento: a pendência é a dele, não a do Mestre.
    const noElement = { ...master('death'), powerParams: { 'slot-2': ['death'] } }
    expect(getTiedPowerElements(noElement)).toEqual([])
    expect(getMismatchedPowerElements(noElement)).toEqual([])
  })
})

describe('getClassPowerCatalog (catálogo da etapa Progressão)', () => {
  const combatant = getOrdemClass('combatant')!

  it('encaixa o poder no primeiro slot livre que o aceita', () => {
    const draft = makeDraft({ class: 'combatant', nex: 30 })
    const catalog = getClassPowerCatalog(draft, combatant, 2)
    const transcend = catalog.find(e => e.power.id === 'transcend')
    expect(transcend?.targetSlot).toBe(0)

    // Com o slot 0 ocupado, o próximo alvo é o slot 1.
    const comSlot0 = makeDraft({ class: 'combatant', nex: 30, powerChoices: ['heavy-blow'] })
    expect(getClassPowerCatalog(comSlot0, combatant, 2).find(e => e.power.id === 'transcend')?.targetSlot).toBe(1)
  })

  it('poder que exige NEX alto só encaixa no slot adquirido naquele NEX', () => {
    const draft = makeDraft({
      class: 'combatant', nex: 30,
      attributes: { agility: 1, strength: 2, intellect: 1, presence: 1, vigor: 1 },
      classChoiceGroupPicks: ['fighting', 'fortitude'],
    })
    // Proficiência em Armadura Pesada pede NEX 30%: o slot 0 é adquirido no NEX 15%.
    const entry = getClassPowerCatalog(draft, combatant, 2).find(e => e.power.id === 'heavy-armor-proficiency')
    expect(entry?.targetSlot).toBe(1)
  })

  it('marca o slot em que o poder já está escolhido', () => {
    const draft = makeDraft({ class: 'combatant', nex: 30, powerChoices: ['heavy-blow'] })
    const entry = getClassPowerCatalog(draft, combatant, 2).find(e => e.power.id === 'heavy-blow')
    expect(entry?.chosenSlots).toEqual([0])
    // Não-repetível escolhido: sem alvo novo e sem motivo de bloqueio (o card mostra "escolhido").
    expect(entry?.targetSlot).toBeNull()
    expect(entry?.reasons).toEqual([])
  })

  it('poder repetível pode ocupar mais de um slot e segue escolhível', () => {
    const draft = makeDraft({ class: 'combatant', nex: 30, powerChoices: ['transcend'] })
    const entry = getClassPowerCatalog(draft, combatant, 2).find(e => e.power.id === 'transcend')
    expect(entry?.chosenSlots).toEqual([0])
    expect(entry?.targetSlot).toBe(1)
  })

  it('com todos os slots cheios, o motivo é pedir pra soltar um poder', () => {
    const draft = makeDraft({
      class: 'combatant', nex: 30,
      powerChoices: ['heavy-blow', 'transcend'],
    })
    const entry = getClassPowerCatalog(draft, combatant, 2).find(e => e.power.id === 'martial-artist')
    expect(entry?.targetSlot).toBeNull()
    expect(entry?.reasons).toEqual(['Você já escolheu todos os poderes do seu NEX — solte um para trocar'])
  })

  it('pré-requisito não atendido em nenhum slot livre vem com o motivo do slot mais favorável', () => {
    const draft = makeDraft({
      class: 'combatant', nex: 30,
      attributes: { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 1 },
    })
    const entry = getClassPowerCatalog(draft, combatant, 2).find(e => e.power.id === 'heavy-weapons')
    expect(entry?.targetSlot).toBeNull()
    expect(entry?.reasons).toEqual(['Requer Força 2 (você tem 1)'])
  })
})

describe('getAvailableTrilhaOptions / getVersatilityTrilhaOptions', () => {
  it('lista as 5 trilhas da classe', () => {
    const combatant = getOrdemClass('combatant')!
    expect(getAvailableTrilhaOptions(makeDraft({ class: 'combatant' }), combatant)).toHaveLength(5)
  })

  it('exige Medicina treinada para escolher Médico de Campo', () => {
    const specialist = getOrdemClass('specialist')!
    const withoutMedicine = makeDraft({ class: 'specialist' })
    expect(getAvailableTrilhaOptions(withoutMedicine, specialist).find(t => t.id === 'field-medic')).toBeUndefined()

    const withMedicine = makeDraft({ class: 'specialist', classFreeSkillChoices: ['medicine'] })
    expect(getAvailableTrilhaOptions(withMedicine, specialist).find(t => t.id === 'field-medic')).toBeDefined()
  })

  it('versatilidade exclui a trilha já escolhida', () => {
    const combatant = getOrdemClass('combatant')!
    const draft = makeDraft({ class: 'combatant', trilha: 'annihilator' })
    const options = getVersatilityTrilhaOptions(draft, combatant)
    expect(options).toHaveLength(4)
    expect(options.find(o => o.trilha.id === 'annihilator')).toBeUndefined()
  })
})

describe('getTrilhaOptions (catálogo da UI)', () => {
  it('nenhuma trilha é escondida: a bloqueada vem com o motivo', () => {
    const specialist = getOrdemClass('specialist')!
    const options = getTrilhaOptions(makeDraft({ class: 'specialist' }), specialist)
    // Todas as trilhas da classe aparecem, mesmo as com requisito não atendido.
    expect(options).toHaveLength(getAvailableTrilhaOptions(makeDraft({
      class: 'specialist',
      classFreeSkillChoices: ['medicine', 'technology'],
    }), specialist).length)

    const fieldMedic = options.find(o => o.trilha.id === 'field-medic')
    expect(fieldMedic?.available).toBe(false)
    expect(fieldMedic?.reasons).toEqual(['Requer treino em Medicina'])
  })

  it('com o treino exigido, a trilha fica disponível e sem motivo', () => {
    const specialist = getOrdemClass('specialist')!
    const draft = makeDraft({ class: 'specialist', classFreeSkillChoices: ['medicine'] })
    const fieldMedic = getTrilhaOptions(draft, specialist).find(o => o.trilha.id === 'field-medic')
    expect(fieldMedic?.available).toBe(true)
    expect(fieldMedic?.reasons).toEqual([])
  })
})

describe('getGrantedRituals — rituais aprendidos por feature de trilha', () => {
  it('Conduíte NEX 99% concede Canalizar o Medo, com a fonte da trilha', () => {
    const draft = makeDraft({ class: 'occultist', trilha: 'conduit', nex: 99 })
    const granted = getGrantedRituals(draft)
    expect(granted).toHaveLength(1)
    expect(granted[0].ritual.id).toBe('canalizar-o-medo')
    expect(granted[0].source).toBe('Trilha Conduíte')
  })

  it('não concede nada antes de alcançar o NEX da feature (Conduíte em NEX 95%)', () => {
    const draft = makeDraft({ class: 'occultist', trilha: 'conduit', nex: 95 })
    expect(getGrantedRituals(draft)).toHaveLength(0)
  })

  it('sem trilha (ou não-ocultista) não há rituais concedidos', () => {
    expect(getGrantedRituals(makeDraft({ class: 'occultist', trilha: null, nex: 99 }))).toHaveLength(0)
    expect(getGrantedRituals(makeDraft({ class: 'combatant', trilha: 'annihilator', nex: 99 }))).toHaveLength(0)
  })

  it('Lâmina Paranormal concede Amaldiçoar Arma já no NEX 10% e soma Lâmina do Medo no NEX 99%', () => {
    const nex10 = getGrantedRituals(makeDraft({ class: 'occultist', trilha: 'paranormal-blade', nex: 10 }))
    expect(nex10.map(g => g.ritual.id)).toEqual(['amaldicoar-arma'])

    const nex99 = getGrantedRituals(makeDraft({ class: 'occultist', trilha: 'paranormal-blade', nex: 99 }))
    expect(nex99.map(g => g.ritual.id).sort()).toEqual(['amaldicoar-arma', 'lamina-do-medo'])
  })

  it('não duplica um ritual que o jogador já escolheu manualmente', () => {
    const draft = makeDraft({ class: 'occultist', trilha: 'conduit', nex: 99, ritualChoices: ['canalizar-o-medo'] })
    expect(getGrantedRituals(draft)).toHaveLength(0)
  })

  it('Versatilidade concede o ritual da 1ª feature da outra trilha (Lâmina Maldita → Amaldiçoar Arma)', () => {
    const draft = makeDraft({
      class: 'occultist',
      trilha: 'conduit',
      nex: 50,
      versatilityChoice: { kind: 'trilha', trilhaId: 'paranormal-blade' },
    })
    const granted = getGrantedRituals(draft)
    expect(granted.map(g => g.ritual.id)).toEqual(['amaldicoar-arma'])
    expect(granted[0].source).toBe('Versatilidade')
  })

  // M18 da sexta auditoria: "Quando aprender este ritual, escolha um elemento entre Conhecimento,
  // Energia, Morte e Sangue" (Amaldiçoar Arma, p. 124). O da trilha não é exceção.
  it('o Amaldiçoar Arma da trilha pede o elemento, da lista do ritual (M18)', () => {
    const lamina = (elements: OrdemCharacterDraft['ritualElementChoices'] = {}, ritualChoices: (string | null)[] = []) =>
      makeDraft({ class: 'occultist', trilha: 'paranormal-blade', nex: 10, ritualElementChoices: elements, ritualChoices })
    expect(getTrilhaRitualElementIssues(lamina())).toEqual([
      { ritual: expect.objectContaining({ id: 'amaldicoar-arma' }), source: 'Trilha Lâmina Paranormal', element: null },
    ])
    expect(getTrilhaRitualElementIssues(lamina({ 'granted:amaldicoar-arma': 'fear' })).map(issue => issue.element)).toEqual(['fear'])
    expect(getTrilhaRitualElementIssues(lamina({ 'granted:amaldicoar-arma': 'death' }))).toEqual([])
    // Quem já conhece o Amaldiçoar Arma não o aprende pela trilha: o elemento é o do espaço dele.
    expect(getTrilhaRitualElementIssues(lamina({ 0: 'blood' }, ['amaldicoar-arma']))).toEqual([])
  })
})

// M17 da sexta auditoria: "Escolha um ritual que você conhece. Você reduz em –1 PE o custo do
// ritual" (Ritual Predileto, p. 34).
describe('o Ritual Predileto é um ritual que a ficha conhece (M17)', () => {
  const favored = (overrides: Partial<OrdemCharacterDraft>) => makeDraft({
    class: 'occultist', nex: 15, trilha: 'paranormal-blade', powerChoices: ['favored-ritual'],
    ritualChoices: ['armadura-de-sangue', 'cicatrizacao', 'cineraria', 'amaldicoar-tecnologia', 'arma-atroz'],
    ...overrides,
  })

  it('os rituais conhecidos: os dos espaços do Ocultista e os concedidos, cada um uma vez', () => {
    expect(getKnownRitualIds(favored({}))).toEqual([
      'armadura-de-sangue', 'cicatrizacao', 'cineraria', 'amaldicoar-tecnologia', 'arma-atroz', 'amaldicoar-arma',
    ])
    // O espaço dormente (acima do NEX) e o id que o livro não tem não contam.
    expect(getKnownRitualIds(favored({ nex: 10, trilha: null, ritualChoices: ['alquimia', 'cicatrizacao', 'cineraria', 'arma-atroz', 'armadura-de-sangue'] })))
      .toEqual(['cicatrizacao', 'cineraria', 'arma-atroz'])
  })

  it('o predileto que a ficha não conhece fica guardado e é apontado; sem o poder, dorme', () => {
    expect(getInvalidFavoriteRitual(favored({ favoriteRitual: 'cicatrizacao' }))).toBeNull()
    // O ritual que a trilha ensina também é conhecido.
    expect(getInvalidFavoriteRitual(favored({ favoriteRitual: 'amaldicoar-arma' }))).toBeNull()
    expect(getInvalidFavoriteRitual(favored({ favoriteRitual: 'decadencia' }))).toBe('decadencia')
    expect(getInvalidFavoriteRitual(favored({ favoriteRitual: 'alquimia' }))).toBe('alquimia')
    expect(getInvalidFavoriteRitual(favored({ favoriteRitual: null }))).toBeNull()
    expect(getInvalidFavoriteRitual(favored({ favoriteRitual: 'decadencia', powerChoices: ['tireless'] }))).toBeNull()
  })
})

describe('efeitos do poder de origem (Grupo A) — stats base', () => {
  it('getOriginDefenseBonus: Patrulha (Policial) +2; origem ativa/sem efeito = 0', () => {
    expect(getOriginDefenseBonus(makeDraft({ origin: 'police-officer' }))).toBe(2)
    expect(getOriginDefenseBonus(makeDraft({ origin: 'academic' }))).toBe(0)
    expect(getOriginDefenseBonus(makeDraft({ origin: null }))).toBe(0)
  })

  it('getOriginHpBonus: Calejado (Desgarrado) soma 1 PV por degrau de NEX', () => {
    expect(getOriginHpBonus(makeDraft({ origin: 'drifter', nex: 5 }))).toBe(1)
    expect(getOriginHpBonus(makeDraft({ origin: 'drifter', nex: 50 }))).toBe(10)
    expect(getOriginHpBonus(makeDraft({ origin: 'drifter', nex: 99 }))).toBe(20)
    expect(getOriginHpBonus(makeDraft({ origin: 'academic', nex: 99 }))).toBe(0)
  })

  it('getOriginSanityBonus: Cicatrizes (Vítima) soma 1 Sanidade por degrau de NEX', () => {
    expect(getOriginSanityBonus(makeDraft({ origin: 'victim', nex: 99 }))).toBe(20)
    expect(getOriginSanityBonus(makeDraft({ origin: 'victim', nex: 10 }))).toBe(2)
  })

  // M7 da sexta auditoria: o NEX fora da lista (ficha estragada) conta 0 degraus, como no deriveStats.
  it('NEX fora da lista não deixa os ganhos por degrau negativos', () => {
    expect(getOriginHpBonus(makeDraft({ origin: 'drifter', nex: 12 }))).toBe(0)
    expect(getOriginSanityBonus(makeDraft({ origin: 'victim', nex: 12 }))).toBe(0)
    expect(getTrilhaHpBonus(makeDraft({ class: 'combatant', trilha: 'shock-trooper', nex: 12 }))).toBe(0)
    expect(deriveStats(getOrdemClass('combatant')!, { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 1 }, 12).hp).toBe(21)
  })

  it('getOriginPeBonus: Dedicação (Universitário) = +1 fixo e +1 por degrau ímpar {15,25,...,95}', () => {
    expect(getOriginPeBonus(makeDraft({ origin: 'college-student', nex: 10 }))).toBe(1) // só o fixo (15% ainda não)
    expect(getOriginPeBonus(makeDraft({ origin: 'college-student', nex: 15 }))).toBe(2) // fixo + 15%
    expect(getOriginPeBonus(makeDraft({ origin: 'college-student', nex: 25 }))).toBe(3) // fixo + 15,25
    expect(getOriginPeBonus(makeDraft({ origin: 'college-student', nex: 99 }))).toBe(10) // fixo + 9 degraus ímpares
  })

  it('getEffectivePeLimit: Dedicação soma +1 ao limite de PE por turno', () => {
    expect(getEffectivePeLimit(makeDraft({ origin: 'college-student', nex: 10 }))).toBe(3) // base 2 + 1
    expect(getEffectivePeLimit(makeDraft({ origin: 'academic', nex: 10 }))).toBe(2) // base, sem bônus
  })

  it('getCursedDerivedStats aplica os bônus de origem sobre a fórmula da classe', () => {
    const cls = getOrdemClass('combatant')!
    const attrs = { agility: 1, strength: 1, intellect: 1, presence: 1, vigor: 1 }
    const base = makeDraft({ origin: 'academic', nex: 99, attributes: attrs })
    const police = makeDraft({ origin: 'police-officer', nex: 99, attributes: attrs })
    const drifter = makeDraft({ origin: 'drifter', nex: 99, attributes: attrs })
    const victim = makeDraft({ origin: 'victim', nex: 99, attributes: attrs })
    const student = makeDraft({ origin: 'college-student', nex: 99, attributes: attrs })
    expect(getCursedDerivedStats(police, cls).defense - getCursedDerivedStats(base, cls).defense).toBe(2)
    expect(getCursedDerivedStats(drifter, cls).hp - getCursedDerivedStats(base, cls).hp).toBe(20)
    expect(getCursedDerivedStats(victim, cls).sanity - getCursedDerivedStats(base, cls).sanity).toBe(20)
    expect(getCursedDerivedStats(student, cls).pe - getCursedDerivedStats(base, cls).pe).toBe(10)
  })
})
