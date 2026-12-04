import { describe, it, expect } from 'vitest'
import { getQuickBuild } from '@rpg/rules/systems/dnd5e/utils/quickBuild'
import { getRace, getSubrace } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { describeFit, getAbilityFit, getQuickAbilities, getRaceCandidates, getRaceFit } from '../raceFit'

const quick = (classId: string, subclassId: string | null = null) => getQuickAbilities(getQuickBuild(classId)!, subclassId)
const race = (id: string) => getRace(id)!
const subrace = (raceId: string, id: string) => getSubrace(race(raceId), id)!
const fighter = quick('fighter')

describe('getQuickAbilities', () => {
  it('o maior e o segundo da Construção Rápida, sem a opção ligada a uma subclasse que a ficha não tem', () => {
    expect(fighter).toEqual({ first: ['STR', 'DEX'], second: ['CON'] })
    expect(quick('wizard')).toEqual({ first: ['INT'], second: ['CON', 'DEX'] })
    // A opção do livro sem subclasse continua ("se quiser se sobressair em Investigação…").
    expect(quick('rogue')).toEqual({ first: ['DEX'], second: ['INT', 'CHA'] })
  })

  it('com a subclasse escolhida, a opção ligada a ela; com outra, as de sempre', () => {
    expect(quick('fighter', 'eldritch-knight')).toEqual({ first: ['STR', 'DEX'], second: ['INT'] })
    expect(quick('fighter', 'champion')).toEqual({ first: ['STR', 'DEX'], second: ['CON'] })
    expect(quick('wizard', 'enchantment').second).toEqual(['CHA'])
  })
})

describe('getAbilityFit', () => {
  it('o bônus fixo conta onde está, e o maior atributo vem antes do segundo', () => {
    expect(getAbilityFit(race('dwarf'), subrace('dwarf', 'mountain-dwarf'), fighter)).toEqual({
      first: { ability: 'STR', value: 2, viaChoice: false },
      second: { ability: 'CON', value: 2, viaChoice: false },
      score: 22,
    })
    // Sem bônus no maior, fica o primeiro da lista, com 0.
    expect(getAbilityFit(race('dwarf'), subrace('dwarf', 'hill-dwarf'), fighter)).toEqual({
      first: { ability: 'STR', value: 0, viaChoice: false },
      second: { ability: 'CON', value: 2, viaChoice: false },
      score: 2,
    })
  })

  it('o bônus à escolha vai aonde pode, um atributo por ponto, primeiro no maior', () => {
    // O meio-elfo: +1 em dois à escolha, menos Carisma.
    expect(getAbilityFit(race('half-elf'), null, fighter)).toEqual({
      first: { ability: 'STR', value: 1, viaChoice: true },
      second: { ability: 'CON', value: 1, viaChoice: true },
      score: 11,
    })
    // No bardo, o Carisma já tem o +2 fixo, e a escolha vai inteira ao segundo.
    expect(getAbilityFit(race('half-elf'), null, quick('bard'))).toEqual({
      first: { ability: 'CHA', value: 2, viaChoice: false },
      second: { ability: 'DEX', value: 1, viaChoice: true },
      score: 21,
    })
    // O humano variante não herda o +1 em todos do humano padrão.
    expect(getAbilityFit(race('human'), subrace('human', 'variant-human'), fighter).first).toEqual({ ability: 'STR', value: 1, viaChoice: true })
  })
})

describe('getRaceFit', () => {
  it('a melhor escolha da raça, citada quando muda a conta', () => {
    expect(getRaceCandidates(race('human')).map(candidate => candidate?.id ?? null)).toEqual([null, 'variant-human'])
    expect(getRaceCandidates(race('dwarf')).map(candidate => candidate?.id)).toEqual(['hill-dwarf', 'mountain-dwarf'])
    expect(getRaceCandidates(race('tiefling'))).toEqual([null])

    expect(getRaceFit(race('dwarf'), fighter)).toMatchObject({ score: 22, as: 'Anão da Montanha' })
    expect(getRaceFit(race('halfling'), fighter)).toMatchObject({ score: 21, as: 'Robusto' })
    // Todas as sub-raças somam o mesmo: nenhuma é citada.
    expect(getRaceFit(race('dragonborn'), fighter)).toMatchObject({ score: 20, as: null })
    expect(getRaceFit(race('elf'), fighter)).toMatchObject({ score: 20, as: null })
    // O padrão e a variante empatam: fica o padrão, com o bônus fixo.
    expect(getRaceFit(race('human'), fighter)).toMatchObject({ score: 11, as: null, first: { ability: 'STR', viaChoice: false } })
  })

  it('com o Cavaleiro Arcano, a Inteligência entra na conta', () => {
    const knight = quick('fighter', 'eldritch-knight')
    expect(getRaceFit(race('elf'), knight)).toMatchObject({ score: 21, as: 'Alto Elfo' })
    expect(getRaceFit(race('gnome'), knight)).toMatchObject({ score: 12, as: 'Gnomo da Floresta' })
  })
})

describe('describeFit', () => {
  const line = (raceId: string, q = fighter) => {
    const fit = getRaceFit(race(raceId), q)
    return describeFit(fit, q, fit.as)
  }

  it('a conta com os números do livro, e a sub-raça que a dá', () => {
    expect(line('dwarf')).toBe('+2 em Força e +2 em Constituição, como Anão da Montanha.')
    expect(line('halfling')).toBe('+2 em Destreza e +1 em Constituição, como Robusto.')
    expect(line('half-orc')).toBe('+2 em Força e +1 em Constituição.')
    expect(line('elf')).toBe('+2 em Destreza.')
    expect(line('human')).toBe('+1 em Força e +1 em Constituição.')
    expect(line('gnome')).toBe('+1 em Destreza, como Gnomo da Floresta.')
  })

  it('o bônus à escolha diz que é à escolha; sem nada, os atributos que não sobem', () => {
    expect(line('half-elf')).toBe('+1 em Força e +1 em Constituição, os dois à sua escolha.')
    expect(line('half-elf', quick('bard'))).toBe('+2 em Carisma e +1 em Destreza (à sua escolha).')
    expect(line('tiefling')).toBe('Não aumenta Força, Destreza nem Constituição.')
  })
})
