import { describe, it, expect, afterEach, vi } from 'vitest'
import { EMPTY_DRAFT, type CharacterDraft, type ClassEntry } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { useCharacterStore } from '../../../../stores/characterStore'
import { describeLevelChange, getLevelLosses, getNameStepView } from '../useNameStepView'

const added = (classId: string, level: number): ClassEntry => ({
  classId,
  level,
  classChoices: structuredClone(EMPTY_DRAFT.classChoices),
  spellChoices: { cantrips: [], spells: [] },
  asiChoices: [],
  hpRolls: [],
})

/** Mago 5 / Ladino 1, com tudo o que o nível apaga: magias, um aprimoramento, PV rolados e a outra classe. */
const wizardRogue: CharacterDraft = {
  ...structuredClone(COMPLETE_DRAFT),
  name: 'Thalindra',
  class: 'wizard',
  level: 6,
  spellChoices: { cantrips: ['fire-bolt', 'light', 'mage-hand'], spells: ['shield', 'sleep'] },
  asiChoices: [{ kind: 'asi', abilities: ['INT', 'INT'] }],
  hpMethod: 'roll',
  hpRolls: [4, 3, 6, 2, 5],
  additionalClasses: [added('rogue', 1)],
  multiclass: true,
}

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

describe('a vista da etapa Nome e nível', () => {
  it('a ficha em branco: o nome vazio, o 1º nível, e nada que o nível apague', () => {
    expect(getNameStepView(structuredClone(EMPTY_DRAFT))).toEqual({ name: '', level: 1, levelLosses: [] })
    expect(getLevelLosses(COMPLETE_DRAFT)).toEqual([])
  })

  it('lista, por extenso, o que mudar o nível apaga', () => {
    expect(getLevelLosses(wizardRogue)).toEqual([
      'as magias escolhidas',
      'os aprimoramentos',
      'os pontos de vida rolados',
      'a classe adicionada (Ladino)',
    ])
  })

  it('os PV rolados só contam no método de rolagem; duas classes adicionadas vão juntas', () => {
    const draft: CharacterDraft = { ...wizardRogue, hpMethod: 'average', additionalClasses: [added('rogue', 1), added('warlock', 1)] }
    expect(getLevelLosses(draft)).toEqual(['as magias escolhidas', 'os aprimoramentos', 'as classes adicionadas (Ladino e Bruxo)'])
  })

  it('só truques já contam como magias escolhidas', () => {
    expect(getLevelLosses({ ...structuredClone(EMPTY_DRAFT), spellChoices: { cantrips: ['light'], spells: [] } })).toEqual(['as magias escolhidas'])
  })

  it('a pergunta diz o nível novo, o que se perde e os dois verbos', () => {
    expect(describeLevelChange(6, 7, ['as magias escolhidas', 'os aprimoramentos'])).toEqual({
      title: 'Mudar para o 7º nível?',
      text: 'Mudar o nível apaga o que depende dele: as magias escolhidas e os aprimoramentos.',
      confirmLabel: 'Mudar o nível',
      cancelLabel: 'Manter o 6º',
    })
  })

  it('o setLevel da store só mexe no que a lista conhece: campo novo apagado ali entra nela', () => {
    vi.useFakeTimers()
    useCharacterStore.setState({ draft: structuredClone(wizardRogue) })
    useCharacterStore.getState().setLevel(7)
    const after = useCharacterStore.getState().draft
    const changed = (Object.keys(wizardRogue) as (keyof CharacterDraft)[]).filter(
      key => JSON.stringify(after[key]) !== JSON.stringify(wizardRogue[key]),
    )
    expect(changed.sort()).toEqual(['additionalClasses', 'asiChoices', 'hpRolls', 'level', 'spellChoices'])
    expect(getLevelLosses(after)).toEqual([])
  })
})
