import { describe, it, expect } from 'vitest'
import { formatStaleExpertise, getExpertiseDoubledElsewhere, getStaleExpertise } from '../proficiencyUtils'
import { describeExpertiseLimit, getClass, getExpertiseFeatureName } from '../classUtils'
import { isStepComplete } from '../draftValidation'
import { expertiseCases } from './expertiseCases'

// A Especialização que deixou de valer (decisão do dono de 2026-12-10, pelo princípio de nunca
// apagar escolha em silêncio): o criador cortava em silêncio a escolha sem a proficiência (p. 91:
// "duas de suas perícias que seja proficiente"; p. 54: "duas das perícias em que você é
// proficiente"), a já dobrada por outra fonte (o bônus só se multiplica uma vez, p. 175-176) e a
// que sobrava com o nível baixado. Agora ela fica marcada, e a etapa Classe trava com o motivo.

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

  it('a etapa Classe trava com a escolha que sobra ou deixou de valer, sem apagá-la', () => {
    expect(isStepComplete(cases.rogue, 'class')).toBe(true)
    expect(isStepComplete(cases.rogue6, 'class')).toBe(true)
    expect(isStepComplete(cases.bard, 'class')).toBe(true)
    for (const name of ['rogueNotProficient', 'rogueExcess', 'rogueTwice', 'rogueNotEligible', 'bardTooEarly', 'bardThievesTools', 'bardNotProficient', 'clericRogueDoubled', 'bardRogueDoubled', 'barbarianWithExpertise'] as const) {
      expect(isStepComplete(cases[name], 'class'), name).toBe(false)
    }
    expect(cases.rogueNotProficient.classChoices.expertiseItems).toEqual(['stealth', 'arcana'])
  })
})
