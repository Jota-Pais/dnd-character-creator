import { describe, it, expect } from 'vitest'
import { EMPTY_DRAFT } from '../../types/character'
import { formatStaleExpertise, getExpertiseDoubledElsewhere, getStaleExpertise, listProficiencyGrants } from '../proficiencyUtils'
import { describeExpertiseLimit, getClass, getClassToolsOutOfList, getExpertiseFeatureName } from '../classUtils'
import { getToolChoiceOptions, getToolsByCategory } from '../backgroundUtils'
import { isStepComplete } from '../draftValidation'
import { draft, expertiseCases } from './draftCorpus'

/** O que a etapa Perícias e idiomas do criador lê do motor. */

describe('as ferramentas de uma escolha por tipo', () => {
  it('o monge escolhe uma ferramenta de artesão ou um instrumento musical (p. 103), nunca a tabela inteira', () => {
    const ids = getToolChoiceOptions('any-tool').map(t => t.id)
    expect(ids).toEqual([...getToolsByCategory('artisan'), ...getToolsByCategory('musical-instrument')].map(t => t.id))
    expect(ids).not.toContain('thieves-tools')
    expect(ids).not.toContain('herbalism-kit')
    expect(ids).not.toContain('land-vehicles')
  })

  it('as outras categorias são as da tabela', () => {
    expect(getToolChoiceOptions('gaming-set')).toEqual(getToolsByCategory('gaming-set'))
    expect(getToolChoiceOptions('artisan')).toEqual(getToolsByCategory('artisan'))
  })

  it('a ferramenta fora da escolha da classe fica marcada até a troca', () => {
    const monk = getClass('monk')!
    expect(getClassToolsOutOfList(monk, ['lute'], false)).toEqual([])
    expect(getClassToolsOutOfList(monk, ['smiths-tools'], false)).toEqual([])
    expect(getClassToolsOutOfList(monk, ['herbalism-kit'], false)).toEqual(['herbalism-kit'])
    // O bardo adicional dá um instrumento (p. 164); a ferramenta de artesão não entra.
    const bard = getClass('bard')!
    expect(getClassToolsOutOfList(bard, ['lute'], true)).toEqual([])
    expect(getClassToolsOutOfList(bard, ['smiths-tools'], true)).toEqual(['smiths-tools'])
    // A classe sem ferramenta à escolha não leva nenhuma.
    expect(getClassToolsOutOfList(getClass('fighter')!, ['lute'], false)).toEqual(['lute'])
  })
})

describe('a Especialização que deixou de valer', () => {
  const cases = expertiseCases()

  it('o nome da característica e o limite do nível', () => {
    const rogue = getClass('rogue')!
    const bard = getClass('bard')!
    expect(getExpertiseFeatureName(rogue)).toBe('Especialização')
    expect(getExpertiseFeatureName(bard)).toBe('Aptidão')
    expect(describeExpertiseLimit(rogue, 1)).toBe('no 1º nível da classe, ela dá 2')
    expect(describeExpertiseLimit(bard, 2)).toBe('ela só vem no 3º nível da classe')
    expect(describeExpertiseLimit(getClass('fighter')!, 5)).toBe('a classe não tem essa característica')
  })

  it('a escolha certa, a da perícia do antecedente e a que falta não são problema', () => {
    expect(getStaleExpertise(cases.rogue)).toEqual([])
    expect(getStaleExpertise(cases.rogueBackgroundSkill)).toEqual([])
    expect(getStaleExpertise(cases.rogueMissing)).toEqual([])
    expect(getStaleExpertise(cases.clericRogue)).toEqual([])
    expect(getStaleExpertise(cases.bardRogue)).toEqual([])
  })

  it('sem a proficiência: a perícia que o personagem não tem', () => {
    const [stale] = getStaleExpertise(cases.rogueNotProficient)
    expect(stale).toEqual({ classId: 'rogue', id: 'arcana', name: 'Arcanismo', reason: 'not-proficient' })
    expect(formatStaleExpertise(stale)).toBe('Sem proficiência em Arcanismo — troque por outra')
    expect(getStaleExpertise(cases.bardNotProficient)).toEqual([
      { classId: 'bard', id: 'persuasion', name: 'Persuasão', reason: 'not-proficient' },
    ])
  })

  it('já dobrada: o Domínio do Conhecimento vale contra toda classe, e a classe anterior contra a de depois (p. 175)', () => {
    expect(getStaleExpertise(cases.clericRogueDoubled)).toEqual([
      { classId: 'rogue', id: 'arcana', name: 'Arcanismo', reason: 'doubled', doubledBy: 'Clérigo (Domínio do Conhecimento)' },
    ])
    const [byBard] = getStaleExpertise(cases.bardRogueDoubled)
    expect(byBard).toMatchObject({ classId: 'rogue', id: 'acrobatics', reason: 'doubled', doubledBy: 'Bardo' })
    expect(formatStaleExpertise(byBard)).toBe('Acrobacia já tem o bônus dobrado pela classe Bardo — troque por outra')
    // A mesma marcada duas vezes conta como já dobrada pela própria classe.
    expect(getStaleExpertise(cases.rogueTwice)).toEqual([
      { classId: 'rogue', id: 'stealth', name: 'Furtividade', reason: 'doubled', doubledBy: 'Ladino' },
    ])
  })

  it('fora do alcance: a Aptidão é só de perícias, e a Especialização, de perícias ou das ferramentas de ladrão', () => {
    const [thieves] = getStaleExpertise(cases.bardThievesTools)
    expect(thieves).toMatchObject({ classId: 'bard', id: 'thieves-tools', reason: 'not-eligible' })
    expect(formatStaleExpertise(thieves)).toBe('Ferramentas de Ladrão não entram na Aptidão — troque por outra')
    const [lute] = getStaleExpertise(cases.rogueNotEligible)
    expect(formatStaleExpertise(lute)).toBe('Alaúde não entra na Especialização — troque por outra')
  })

  it('a classe com escolhas a mais fica de fora: o excesso vem antes', () => {
    expect(getStaleExpertise(cases.rogueExcess)).toEqual([])
    expect(getStaleExpertise(cases.bardTooEarly)).toEqual([])
    expect(getStaleExpertise(cases.barbarianWithExpertise)).toEqual([])
  })

  it('filtra pela classe', () => {
    expect(getStaleExpertise(cases.clericRogueDoubled, 'cleric')).toEqual([])
    expect(getStaleExpertise(cases.clericRogueDoubled, 'rogue')).toHaveLength(1)
  })

  it('o que o seletor de uma classe não oferece, com quem já dobra', () => {
    // O Domínio do Conhecimento dobra para toda classe; a Especialização de outra classe, para as outras.
    expect(getExpertiseDoubledElsewhere(cases.clericRogue, 'rogue')).toEqual([
      { id: 'arcana', by: 'Clérigo (Domínio do Conhecimento)' },
      { id: 'history', by: 'Clérigo (Domínio do Conhecimento)' },
    ])
    expect(getExpertiseDoubledElsewhere(cases.bardRogue, 'rogue').map(d => d.by)).toEqual(['Bardo', 'Bardo'])
    expect(getExpertiseDoubledElsewhere(cases.bardRogue, 'bard').map(d => d.by)).toEqual(['Ladino', 'Ladino'])
    expect(getExpertiseDoubledElsewhere(cases.rogue, 'rogue')).toEqual([])
  })

  it('a área Classe trava com a escolha que sobra ou deixou de valer, sem apagá-la', () => {
    expect(isStepComplete(cases.rogue, 'class')).toBe(true)
    expect(isStepComplete(cases.rogue6, 'class')).toBe(true)
    expect(isStepComplete(cases.bard, 'class')).toBe(true)
    for (const name of ['rogueNotProficient', 'rogueExcess', 'rogueTwice', 'rogueNotEligible', 'bardTooEarly', 'bardThievesTools', 'bardNotProficient', 'clericRogueDoubled', 'bardRogueDoubled', 'barbarianWithExpertise'] as const) {
      expect(isStepComplete(cases[name], 'class'), name).toBe(false)
    }
    expect(cases.rogueNotProficient.classChoices.expertiseItems).toEqual(['stealth', 'arcana'])
  })
})

describe('as concessões com quem dá', () => {
  it('na ordem da ficha, com o nome curto e a frase', () => {
    const d = draft({
      class: 'bard', level: 3, background: 'acolyte',
      classChoices: {
        ...EMPTY_DRAFT.classChoices,
        skills: ['acrobatics', 'deception', 'performance'], tools: ['lute', 'flute', 'drum'],
        subclass: 'college-of-lore', subclassExtras: { skills: ['arcana', 'history', 'nature'] },
      },
    })
    expect(listProficiencyGrants(d, 'skill').map(g => [g.id, g.chosen, g.ownerName, g.from])).toEqual([
      ['intimidation', false, 'Meio-Orc', 'da raça Meio-Orc'],
      ['acrobatics', true, 'Bardo', 'da classe Bardo'],
      ['deception', true, 'Bardo', 'da classe Bardo'],
      ['performance', true, 'Bardo', 'da classe Bardo'],
      ['arcana', true, 'Bardo (Colégio do Conhecimento)', 'da classe Bardo (Colégio do Conhecimento)'],
      ['history', true, 'Bardo (Colégio do Conhecimento)', 'da classe Bardo (Colégio do Conhecimento)'],
      ['nature', true, 'Bardo (Colégio do Conhecimento)', 'da classe Bardo (Colégio do Conhecimento)'],
      ['insight', false, 'Acólito', 'do antecedente Acólito'],
      ['religion', false, 'Acólito', 'do antecedente Acólito'],
    ])
    expect(listProficiencyGrants(d, 'language').filter(g => !g.chosen).map(g => g.id)).toEqual(['common', 'orc'])
  })
})
