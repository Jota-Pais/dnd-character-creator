import { describe, it, expect, afterEach, vi } from 'vitest'
import { EMPTY_DRAFT, type CharacterDraft, type ClassChoiceSelections, type ClassEntry } from '@rpg/rules/systems/dnd5e/types/character'
import { CLASSES, getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { useCharacterStore } from '../../../../stores/characterStore'
import { describeAddedLevelChange, describeEntryProficiencies, describeRemoveClass, getMulticlassView, type MulticlassView } from '../multiclassView'
import { getClassStepView } from '../useClassStepView'

const choices = (patch: Partial<ClassChoiceSelections> = {}): ClassChoiceSelections => ({ ...structuredClone(EMPTY_DRAFT.classChoices), ...patch })

function draftOf(classId: string | null, level: number, patch: Partial<CharacterDraft> = {}): CharacterDraft {
  return { ...structuredClone(EMPTY_DRAFT), class: classId, level, ...patch }
}

/** Uma classe adicionada, vazia ou com o que o teste passa. */
const added = (classId: string, level: number, patch: Partial<ClassEntry> = {}): ClassEntry => ({
  classId,
  level,
  classChoices: choices(),
  spellChoices: { cantrips: [], spells: [] },
  asiChoices: [],
  hpRolls: [],
  ...patch,
})

/** A ficha com a primeira classe e as adicionadas, no nível total. */
const multiclassOf = (classId: string, level: number, ...entries: ClassEntry[]) =>
  draftOf(classId, level, { multiclass: true, additionalClasses: entries })

function viewOf(draft: CharacterDraft): MulticlassView {
  const view = getMulticlassView(draft, false)
  if (!view) throw new Error('sem a multiclasse')
  return view
}

/** Os atributos feitos (sem raça, os finais são estes), com o que o teste muda. */
const scores = (patch: Partial<CharacterDraft['abilityScores']> = {}): Partial<CharacterDraft> => ({
  abilityMethod: 'point-buy',
  abilityScores: { STR: 10, DEX: 12, CON: 14, INT: 8, WIS: 10, CHA: 15, ...patch },
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

describe('a multiclasse na etapa Classe', () => {
  it('só existe do 2º nível em diante, com a primeira classe escolhida', () => {
    expect(getMulticlassView(draftOf('bard', 1), false)).toBeNull()
    expect(getMulticlassView(draftOf(null, 5), false)).toBeNull()
    expect(getMulticlassView(draftOf('bard', 2), false)).not.toBeNull()
  })

  it('numa classe só: o convite e, na folha, as outras onze, com o pré-requisito e o que dão ao entrar', () => {
    const view = viewOf(draftOf('bard', 5))
    expect(view).toMatchObject({
      primaryName: 'Bardo',
      split: 'Opcional: dividir os 5 níveis com outra classe.',
      overBudget: false,
      primaryPrerequisite: null,
      added: [],
      addBlocked: null,
    })
    expect(view.addIntro).toBe(
      'A classe nova começa com 1 nível, tirado do Bardo, e os níveis se dividem depois. Para multiclassar, todas as classes ' +
        'da ficha pedem o pré-requisito delas: o Bardo pede CAR 13.',
    )
    expect(view.addable.map(item => item.id)).toEqual(CLASSES.map(cls => cls.id).filter(id => id !== 'bard'))
    const line = (id: string) => view.addable.find(item => item.id === id)?.line
    expect(line('rogue')).toBe('Pré-requisito: DES 13. Ao entrar: armaduras leves, uma perícia da lista do Ladino e ferramentas de ladrão.')
    expect(line('fighter')).toBe(
      'Pré-requisito: FOR 13 ou DES 13. Ao entrar: armaduras leves, armaduras médias, escudos, armas simples e armas marciais.',
    )
    expect(line('monk')).toBe('Pré-requisito: DES 13 e SAB 13. Ao entrar: armas simples e espada curta.')
    expect(line('wizard')).toBe('Pré-requisito: INT 13. Ao entrar: nenhuma proficiência nova.')
  })

  it('o que a classe dá ao entrar segue a tabela da multiclasse, e a escolha diz a etapa onde se faz', () => {
    expect(describeEntryProficiencies(getClass('bard')!)).toBe(
      'armaduras leves, uma perícia à sua escolha e um instrumento musical à sua escolha; as escolhas ficam na etapa Perícias e idiomas',
    )
    expect(describeEntryProficiencies(getClass('ranger')!)).toBe(
      'armaduras leves, armaduras médias, escudos, armas simples, armas marciais e uma perícia da lista do Patrulheiro; a escolha fica ' +
        'na etapa Perícias e idiomas',
    )
    expect(describeEntryProficiencies(getClass('bard')!, false)).toBe('armaduras leves, uma perícia à sua escolha e um instrumento musical à sua escolha')
    expect(describeEntryProficiencies(getClass('sorcerer')!)).toBe('nenhuma proficiência nova')
  })

  it('com outra classe: a divisão, o pré-requisito da primeira e o cartão da adicionada', () => {
    const view = viewOf(multiclassOf('bard', 5, added('rogue', 1)))
    expect(view.split).toBe('4 níveis de Bardo e 1 de Ladino, que somam o 5º nível.')
    expect(view.primaryPrerequisite).toBe('A primeira classe também tem pré-requisito: o Bardo pede CAR 13.')
    expect(view.addable.map(item => item.id)).not.toContain('rogue')
    expect(view.addBlocked).toBeNull()
    expect(view.added).toHaveLength(1)
    expect(view.added[0]).toMatchObject({
      classId: 'rogue',
      name: 'Ladino',
      level: 1,
      maxLevel: 4,
      limit: 'Até 4 níveis: o Bardo fica com pelo menos 1.',
      removeLosses: [],
      levelLosses: [],
    })
    // Nenhum nível de classe adicionada usa o dado inteiro: o dado ou a média, a cada nível.
    expect(view.added[0].gains).toEqual([
      { label: 'Pré-requisito', value: 'DES 13' },
      { label: 'Pontos de vida', value: '1d8 (ou 5) + mod. de Constituição a cada nível nela' },
      { label: 'Ao entrar', value: 'armaduras leves, uma perícia da lista do Ladino e ferramentas de ladrão; a escolha fica na etapa Perícias e idiomas' },
      { label: 'No 1º nível', value: 'Especialização, Ataque Furtivo e Gíria de Ladrão' },
    ])
    expect(view.added[0].choices).toEqual({ title: 'Escolhas de Ladino por nível', blocks: [] })
  })

  it('a adicionada que conjura diz com quê; as escolhas de cada classe vêm com o nome dela no título', () => {
    const draft = multiclassOf('fighter', 4, added('wizard', 2))
    const wizard = viewOf(draft).added[0]
    expect(wizard.gains).toContainEqual({ label: 'Magia', value: 'conjura com Inteligência; as magias se escolhem na etapa Magias' })
    expect(wizard.gains).toContainEqual({ label: 'Até o 2º', value: 'Conjuração e Recuperação Arcana' })
    expect(wizard.choices.title).toBe('Escolhas de Mago por nível')
    expect(wizard.choices.blocks.map(block => [block.key, block.title, block.level])).toEqual([['subclass:wizard', 'Tradição Arcana', 2]])
    expect(getClassStepView(draft, false).choices.title).toBe('Escolhas de Guerreiro por nível')
    expect(getClassStepView(draftOf('fighter', 4), false).choices.title).toBe('Escolhas por nível')
  })

  it('o pré-requisito, com os atributos já feitos: se cumprem ou o que falta; faltando um valor, só o pré-requisito', () => {
    const unmet = viewOf(multiclassOf('bard', 5, added('fighter', 1)))
    expect(unmet.added[0].gains[0].value).toBe('FOR 13 ou DES 13')

    const low = viewOf({ ...multiclassOf('bard', 5, added('fighter', 1)), ...scores() })
    expect(low.added[0].gains[0]).toEqual({
      label: 'Pré-requisito',
      value: 'FOR 13 ou DES 13; os seus atributos de agora não cumprem (Força 10 e Destreza 12), e a Revisão vai pedir o ajuste',
    })
    expect(low.primaryPrerequisite).toBe('A primeira classe também tem pré-requisito: o Bardo pede CAR 13, que os seus atributos cumprem.')

    const swapped = viewOf({ ...multiclassOf('bard', 5, added('fighter', 1)), ...scores({ DEX: 14, CHA: 12 }) })
    expect(swapped.added[0].gains[0].value).toBe('FOR 13 ou DES 13, que os seus atributos cumprem')
    expect(swapped.primaryPrerequisite).toBe(
      'A primeira classe também tem pré-requisito: o Bardo pede CAR 13; os seus atributos de agora não cumprem (Carisma 12), e a ' +
        'Revisão vai pedir o ajuste.',
    )
    // Na folha também; no "e", só o que falta.
    expect(swapped.addable.find(item => item.id === 'paladin')?.line).toMatch(
      /^Pré-requisito: FOR 13 e CAR 13; os seus atributos de agora não cumprem \(Força 10 e Carisma 12\), e a Revisão vai pedir o ajuste\. Ao entrar: /,
    )

    const partial = viewOf({ ...multiclassOf('bard', 5, added('fighter', 1)), ...scores({ WIS: null }) })
    expect(partial.added[0].gains[0].value).toBe('FOR 13 ou DES 13')
  })

  it('o que remover a classe apaga e o que mudar os níveis dela apaga', () => {
    const cleric = added('cleric', 4, {
      classChoices: choices({ subclass: 'knowledge-domain', subclassExtras: { skills: ['arcana', 'history'], languages: ['elvish', 'dwarvish'] } }),
      spellChoices: { cantrips: ['guidance'], spells: ['bless'] },
      asiChoices: [{ kind: 'asi', abilities: ['WIS', 'WIS'] }],
      hpRolls: [5, 6, 2, 8],
    })
    const draft = { ...multiclassOf('fighter', 5, cleric), hpMethod: 'roll' as const }
    expect(viewOf(draft).added[0].removeLosses).toEqual([
      'a subclasse (Domínio do Conhecimento)',
      'as perícias e os idiomas da classe',
      'as magias escolhidas',
      'os aprimoramentos',
      'os pontos de vida rolados',
    ])
    expect(viewOf(draft).added[0].levelLosses).toEqual(['as magias escolhidas', 'os aprimoramentos', 'os pontos de vida rolados'])
    // No método da média, os PV rolados não aparecem na ficha, e a lista não os cita.
    expect(viewOf({ ...draft, hpMethod: 'average' }).added[0].levelLosses).toEqual(['as magias escolhidas', 'os aprimoramentos'])
  })

  it('a store, ao mudar os níveis, apaga o que a lista diz, e só isso; ao remover, só a classe sai', () => {
    vi.useFakeTimers()
    const cleric = added('cleric', 4, {
      classChoices: choices({ subclass: 'life-domain' }),
      spellChoices: { cantrips: ['guidance'], spells: ['bless'] },
      asiChoices: [{ kind: 'asi', abilities: ['WIS', 'WIS'] }],
      hpRolls: [5, 6, 2, 8],
    })
    const draft = { ...multiclassOf('fighter', 5, cleric), hpMethod: 'roll' as const }
    useCharacterStore.setState({ draft: structuredClone(draft) })
    useCharacterStore.getState().setAdditionalClassLevel('cleric', 3)
    const after = useCharacterStore.getState().draft
    const entry = after.additionalClasses[0]
    const changed = (Object.keys(cleric) as (keyof ClassEntry)[]).filter(key => JSON.stringify(entry[key]) !== JSON.stringify(cleric[key]))
    expect(changed.sort()).toEqual(['asiChoices', 'hpRolls', 'level', 'spellChoices'])
    expect(viewOf(after).added[0].levelLosses).toEqual([])

    useCharacterStore.getState().removeClass('cleric')
    const removed = useCharacterStore.getState().draft
    const keys = (Object.keys(after) as (keyof CharacterDraft)[]).filter(key => JSON.stringify(removed[key]) !== JSON.stringify(after[key]))
    expect(keys).toEqual(['additionalClasses'])
    expect(removed.additionalClasses).toEqual([])
  })

  it('sem espaço para outra classe, o motivo; o contador para onde a primeira fica com 1', () => {
    const even = viewOf(multiclassOf('bard', 2, added('rogue', 1)))
    expect(even.addBlocked).toBe('Os 2 níveis já estão divididos, um em cada classe.')
    expect(even.added[0]).toMatchObject({ maxLevel: 1, limit: 'Até 1 nível: o Bardo fica com pelo menos 1.' })

    const uneven = viewOf(multiclassOf('bard', 5, added('rogue', 4)))
    expect(uneven.split).toBe('1 nível de Bardo e 4 de Ladino, que somam o 5º nível.')
    expect(uneven.addBlocked).toBe(
      'Os 5 níveis já estão divididos, e o Bardo ficou com 1: para outra classe, diminua os níveis de uma das que você adicionou.',
    )

    const all = CLASSES.filter(cls => cls.id !== 'bard').map(cls => added(cls.id, 1))
    expect(viewOf(multiclassOf('bard', 20, ...all)).addBlocked).toBe('Todas as classes do livro já estão na ficha.')
  })

  it('os níveis que passam do total (a ficha importada): a divisão diz o que fazer, e o contador só desce', () => {
    const over = viewOf(multiclassOf('bard', 3, added('rogue', 4)))
    expect(over).toMatchObject({
      overBudget: true,
      split:
        'As classes adicionadas somam 4 níveis, e o 3º nível deixa 2 para elas, porque o Bardo fica com pelo menos 1: diminua os ' +
        'níveis de uma delas.',
    })
    expect(over.added[0]).toMatchObject({ level: 4, maxLevel: 4 })
  })

  it('as perguntas dizem o que se perde, para onde vão os níveis e os dois verbos', () => {
    expect(describeRemoveClass('Clérigo', 'Guerreiro', ['a subclasse (Domínio da Vida)', 'as magias escolhidas'])).toEqual({
      title: 'Remover Clérigo?',
      text: 'Remover a classe apaga as escolhas dela: a subclasse (Domínio da Vida) e as magias escolhidas. Os níveis dela voltam para o Guerreiro.',
      confirmLabel: 'Remover Clérigo',
      cancelLabel: 'Manter Clérigo',
    })
    expect(describeAddedLevelChange('Clérigo', 1, 2, ['as magias escolhidas'])).toEqual({
      title: 'Mudar Clérigo para 2 níveis?',
      text: 'Mudar os níveis de Clérigo apaga o que depende deles: as magias escolhidas.',
      confirmLabel: 'Mudar os níveis',
      cancelLabel: 'Manter 1 nível',
    })
  })
})
