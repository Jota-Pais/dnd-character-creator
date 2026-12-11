import { describe, it, expect } from 'vitest'
import { EMPTY_DRAFT, type CharacterDraft, type ClassEntry } from '../../types/character'
import type { CantripChoice } from '../../types/race'
import { COMPLETE_DRAFT } from '../../../../test/fixtures'
import { isStepComplete, sanitizeImportedDraft } from '../draftValidation'
import { getAreaPending } from '../creatorSteps'
import { getKnownSpells } from '../sheetModel'
import {
  findInvalidRaceCantrip, formatInvalidCantrip, getCantrips, getInvalidRaceCantrip, getInvalidSubclassCantrips,
  getRaceCantripOptions, getRepeatedSpells, getSpellSources, getSubclassCantripOptions,
} from '../spellUtils'

// O truque escolhido na raça e na subclasse (decisão do dono de 2026-12-10): o Alto Elfo conhece
// "um truque, à sua escolha, da lista de truques do mago" (pág. 24, linhas 1882-1884); o Acólito da
// Natureza aprende "um truque de druida, à sua escolha" (pág. 69, linhas 5737-5741). Antes, o
// valor gravado valia qualquer coisa: na validação, na importação e na ficha.

const HIGH_ELF_CHOICE: CantripChoice = { kind: 'cantrip', count: 1, from: 'wizard-list', spellcastingAbility: 'INT' }

function highElf(cantrip?: string): CharacterDraft {
  return {
    ...structuredClone(COMPLETE_DRAFT),
    race: 'elf', subrace: 'high-elf',
    raceChoices: { languages: ['dwarvish'], ...(cantrip ? { cantrip } : {}) },
  }
}

function natureChoices(cantrip?: string): CharacterDraft['classChoices'] {
  return {
    ...structuredClone(EMPTY_DRAFT.classChoices),
    subclass: 'nature-domain',
    subclassExtras: { skills: ['nature'], ...(cantrip ? { cantrip } : {}) },
  }
}

function natureCleric(cantrip?: string): CharacterDraft {
  return {
    ...structuredClone(COMPLETE_DRAFT),
    class: 'cleric',
    classChoices: { ...natureChoices(cantrip), skills: ['insight', 'medicine'] },
  }
}

/** Guerreiro 2 / clérigo 1 do Domínio da Natureza: o truque da subclasse na classe adicional. */
function fighterNatureCleric(cantrip?: string): CharacterDraft {
  const cleric: ClassEntry = {
    classId: 'cleric', level: 1, classChoices: natureChoices(cantrip),
    spellChoices: { cantrips: [], spells: [] }, asiChoices: [], hpRolls: [],
  }
  return {
    ...structuredClone(COMPLETE_DRAFT),
    class: 'fighter', level: 3,
    classChoices: { ...structuredClone(EMPTY_DRAFT.classChoices), skills: ['acrobatics', 'history'], fightingStyle: 'defense' },
    additionalClasses: [cleric],
    multiclass: true,
  }
}

describe('o truque da raça (Alto Elfo)', () => {
  it('as opções são os truques da lista de magias de mago', () => {
    expect(getRaceCantripOptions(HIGH_ELF_CHOICE).map(s => s.id)).toEqual(getCantrips('wizard').map(s => s.id))
    expect(findInvalidRaceCantrip(HIGH_ELF_CHOICE, 'fire-bolt')).toBeNull()
    expect(findInvalidRaceCantrip(HIGH_ELF_CHOICE, undefined)).toBeNull()
  })

  it('o truque de outra lista, a magia que não é truque e o texto ficam apontados', () => {
    expect(findInvalidRaceCantrip(HIGH_ELF_CHOICE, 'sacred-flame')).toEqual({ value: 'sacred-flame', list: 'da lista de magias de mago' })
    expect(findInvalidRaceCantrip(HIGH_ELF_CHOICE, 'sleep')).not.toBeNull()
    expect(formatInvalidCantrip({ value: 'sacred-flame', list: 'da lista de magias de mago' }))
      .toBe('Chama Sagrada não é truque da lista de magias de mago: troque por um da lista')
  })

  it('a área Raça não fecha com o truque de fora, e a pendência (na etapa Magias) diz por quê', () => {
    expect(isStepComplete(highElf('fire-bolt'), 'race')).toBe(true)
    expect(getAreaPending(highElf('fire-bolt'), 'race')).toEqual([])

    const wrong = highElf('sacred-flame')
    expect(getInvalidRaceCantrip(wrong)).not.toBeNull()
    expect(isStepComplete(wrong, 'race')).toBe(false)
    expect(getAreaPending(wrong, 'race'))
      .toEqual([{ step: 'spells', text: 'Trocar Chama Sagrada da raça Alto Elfo: só valem os truques da lista de magias de mago' }])
    // A escolha fica no draft: nada a apaga.
    expect(wrong.raceChoices.cantrip).toBe('sacred-flame')
  })

  it('o truque de fora não vira magia da ficha nem fonte de magia', () => {
    expect(getKnownSpells(highElf('fire-bolt')).raceCantrip?.id).toBe('fire-bolt')
    expect(getKnownSpells(highElf('sacred-flame')).raceCantrip).toBeNull()
    expect(getSpellSources(highElf('sacred-flame')).some(s => s.key === 'race-cantrip')).toBe(false)
  })
})

describe('o truque da subclasse (Domínio da Natureza)', () => {
  it('as opções são os truques de druida; sem a escolha na subclasse, nenhuma', () => {
    expect(getSubclassCantripOptions('cleric', 'nature-domain').map(s => s.id)).toEqual(getCantrips('druid').map(s => s.id))
    expect(getSubclassCantripOptions('cleric', 'life-domain')).toEqual([])
    expect(getSubclassCantripOptions('cleric', null)).toEqual([])
  })

  it('a área Classe não fecha com o truque de fora, na classe inicial e na adicional', () => {
    expect(isStepComplete(natureCleric('druidcraft'), 'class')).toBe(true)
    expect(getAreaPending(natureCleric('druidcraft'), 'class')).toEqual([])

    const wrong = natureCleric('fire-bolt')
    expect(getInvalidSubclassCantrips(wrong)).toEqual([{ classId: 'cleric', invalid: { value: 'fire-bolt', list: 'da lista de magias de druida' } }])
    expect(isStepComplete(wrong, 'class')).toBe(false)
    expect(getAreaPending(wrong, 'class')).toContainEqual({
      step: 'spells', text: 'Trocar Raio de Fogo da classe Clérigo (Domínio da Natureza): só valem os truques da lista de magias de druida',
    })

    expect(isStepComplete(fighterNatureCleric('druidcraft'), 'class')).toBe(true)
    expect(isStepComplete(fighterNatureCleric('fire-bolt'), 'class')).toBe(false)
  })

  it('o texto livre do campo de antes do seletor fica marcado, com o motivo', () => {
    const typed = natureCleric('Arte Druídica')
    expect(isStepComplete(typed, 'class')).toBe(false)
    expect(getAreaPending(typed, 'class')).toContainEqual({
      step: 'spells', text: 'Trocar “Arte Druídica” da classe Clérigo (Domínio da Natureza): só valem os truques da lista de magias de druida',
    })
    expect(typed.classChoices.subclassExtras.cantrip).toBe('Arte Druídica')
  })

  it('o truque que vale é magia da ficha e fonte de magia; o de fora, não', () => {
    expect(getKnownSpells(natureCleric('druidcraft')).subclassCantrips.map(s => s.spell.id)).toEqual(['druidcraft'])
    expect(getKnownSpells(natureCleric('fire-bolt')).subclassCantrips).toEqual([])
    expect(getSpellSources(natureCleric('druidcraft'))).toContainEqual(
      { key: 'subclass:nature-domain', label: 'Clérigo (Domínio da Natureza)', classId: 'cleric', spellIds: ['druidcraft'] },
    )
    expect(getSpellSources(natureCleric('fire-bolt')).some(s => s.key === 'subclass:nature-domain')).toBe(false)
  })

  // Orientação está na lista do clérigo e na do druida: o mesmo truque nas duas escolhas é o
  // engano que o aviso de magia repetida existe para pegar (ele não via o truque da subclasse).
  it('o aviso de magia repetida vê o truque da subclasse', () => {
    const d = natureCleric('guidance')
    d.spellChoices = { cantrips: ['guidance', 'sacred-flame', 'light'], spells: [] }
    const repeated = getRepeatedSpells(d)
    expect(repeated.map(r => [r.spellId, r.sources.map(s => s.label)]))
      .toEqual([['guidance', ['Clérigo', 'Clérigo (Domínio da Natureza)']]])
  })
})

describe('importação do truque da raça e da subclasse', () => {
  it('o que não é magia nenhuma sai; a magia de fora da lista fica, para a etapa apontar', () => {
    const raw = (raceCantrip: string, subclassCantrip: string) => ({
      ...structuredClone(natureCleric(subclassCantrip)),
      race: 'elf', subrace: 'high-elf',
      raceChoices: { languages: ['dwarvish'], cantrip: raceCantrip },
    })
    const dropped = sanitizeImportedDraft(raw('bola-de-fogo-inventada', 'Arte Druídica'))!
    expect(dropped.raceChoices.cantrip).toBeUndefined()
    expect(dropped.classChoices.subclassExtras.cantrip).toBeUndefined()

    const kept = sanitizeImportedDraft(raw('sacred-flame', 'fire-bolt'))!
    expect(kept.raceChoices.cantrip).toBe('sacred-flame')
    expect(kept.classChoices.subclassExtras.cantrip).toBe('fire-bolt')
    expect(isStepComplete(kept, 'race')).toBe(false)
    expect(isStepComplete(kept, 'class')).toBe(false)
  })
})
