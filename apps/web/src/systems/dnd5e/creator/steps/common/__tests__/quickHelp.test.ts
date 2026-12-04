import { describe, it, expect } from 'vitest'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { getQuickBuild } from '@rpg/rules/systems/dnd5e/utils/quickBuild'
import { getHelpContext, getQuickAbilities, getQuickOptions } from '../quickHelp'

const quick = (classId: string, subclassId: string | null = null) => getQuickAbilities(getQuickBuild(classId)!, subclassId)

describe('getQuickAbilities', () => {
  it('o maior e o segundo da Construção Rápida, sem a opção ligada a uma subclasse que a ficha não tem', () => {
    expect(quick('fighter')).toEqual({ first: ['STR', 'DEX'], second: ['CON'] })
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

describe('getQuickOptions', () => {
  it('as opções levam a condição do livro', () => {
    expect(getQuickOptions(getQuickBuild('fighter')!, null).first).toEqual([
      { ability: 'STR', when: 'armas corpo-a-corpo' },
      { ability: 'DEX', when: 'arquearia (ou em armas de acuidade)' },
    ])
  })
})

describe('getHelpContext', () => {
  const draft = (patch: Partial<CharacterDraft>): CharacterDraft => ({ ...structuredClone(EMPTY_DRAFT), ...patch })

  it('sem a classe, nada; com ela, o nome, a página e as opções', () => {
    expect(getHelpContext(draft({}))).toBeNull()
    const context = getHelpContext(draft({ class: 'barbarian' }))
    expect(context).toMatchObject({ className: 'Bárbaro', page: 47, quick: { first: ['STR'], second: ['CON'] } })
  })

  it('a subclasse só conta alcançada', () => {
    const eldritch = { ...EMPTY_DRAFT.classChoices, subclass: 'eldritch-knight' }
    expect(getHelpContext(draft({ class: 'fighter', level: 2, classChoices: eldritch }))?.quick.second).toEqual(['CON'])
    expect(getHelpContext(draft({ class: 'fighter', level: 3, classChoices: eldritch }))?.quick.second).toEqual(['INT'])
  })
})
