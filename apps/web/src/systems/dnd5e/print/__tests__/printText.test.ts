import { describe, it, expect } from 'vitest'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { getFinalAbilityScores } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { getSheetResources } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { formatResourceLine } from '@rpg/rules/systems/dnd5e/utils/classResourceUtils'
import { getSpell } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import {
  describeSpellRefresh, groupSpellNamesByLevel, resourceLineParts, describeSpellKind, type ResourceLineParts,
} from '../printText'
import { KRUSK_ARCANO, LYRA, ZARIEL } from './printDrafts'

const SCORES = { STR: 10, DEX: 10, CON: 10, INT: 16, WIS: 16, CHA: 14 }
const spellcasting = (classId: string) => getClass(classId)!.spellcasting!

describe('describeSpellRefresh: quantas magias a classe tem a cada descanso', () => {
  it('o clérigo prepara o modificador mais o nível; o paladino, mais a metade do nível', () => {
    expect(describeSpellRefresh(spellcasting('cleric'), 3, SCORES)).toBe('Prepara 6 magias a cada descanso longo (SAB +3 + nível 3).')
    expect(describeSpellRefresh(spellcasting('paladin'), 4, SCORES)).toBe('Prepara 4 magias a cada descanso longo (CAR +2 + metade do nível 4).')
  })

  it('o mago prepara do grimório; o bardo tem a lista fixa', () => {
    expect(describeSpellRefresh(spellcasting('wizard'), 1, SCORES)).toBe('Grimório fixo; prepara 4 magias dele a cada descanso longo (INT +3 + nível 1).')
    expect(describeSpellRefresh(spellcasting('bard'), 6, SCORES)).toBe('Magias conhecidas fixas — não se troca em descanso (só ao subir de nível).')
  })
})

describe('resourceLineParts: a linha do recurso em pedaços', () => {
  /** Os pedaços juntos, com as bolinhas e o branco em texto, como o motor escreve a linha inteira. */
  function joined({ head, body, track, tail }: ResourceLineParts): string {
    const marks = track?.kind === 'circles'
      ? ` ${Array.from({ length: track.count }, () => '○').join(' ')}`
      : track?.kind === 'remaining' ? ', ___ restantes' : ''
    return `${head}${body ? ` — ${body}${marks}` : ''}${tail ? ` (${tail})` : ''}`
  }

  /**
   * Os poços que se marcam no branco: a Cura pelas Mãos do paladino 5 (25 PV) e os 14 pontos de chi
   * do monge 14, que tem também a Integridade Corporal, com a cura e o uso.
   */
  const PALADIN: CharacterDraft = {
    ...structuredClone(COMPLETE_DRAFT),
    class: 'paladin',
    level: 5,
    classChoices: { ...structuredClone(EMPTY_DRAFT.classChoices), skills: ['insight', 'religion'] },
  }
  const MONK: CharacterDraft = {
    ...structuredClone(COMPLETE_DRAFT),
    class: 'monk',
    level: 14,
    classChoices: { ...structuredClone(EMPTY_DRAFT.classChoices), skills: ['acrobatics', 'stealth'], subclass: 'open-hand' },
  }

  it('juntos, dizem o mesmo que a linha do motor (formatResourceLine), em toda ficha de exemplo', () => {
    const drafts = [COMPLETE_DRAFT, KRUSK_ARCANO, LYRA, ZARIEL, PALADIN, MONK]
    const resources = drafts.flatMap(draft => getSheetResources(draft, getFinalAbilityScores(draft)))
    expect(resources.map(resource => resource.name)).toEqual(expect.arrayContaining(['Fúria', 'Inspiração de Bardo', 'Cura pelas Mãos', 'Pontos de Chi', 'Integridade Corporal']))
    for (const resource of resources) {
      expect(joined(resourceLineParts(resource)), resource.name).toBe(formatResourceLine(resource))
    }
  })

  it('o poço de PV e o grande demais para bolinhas pedem o branco do que sobrou', () => {
    const tracks = (draft: CharacterDraft) => Object.fromEntries(
      getSheetResources(draft, getFinalAbilityScores(draft)).map(resource => [resource.name, resourceLineParts(resource).track]),
    )
    expect(tracks(PALADIN)['Cura pelas Mãos']).toEqual({ kind: 'remaining' })
    expect(tracks(MONK)['Pontos de Chi']).toEqual({ kind: 'remaining' })
    expect(tracks(COMPLETE_DRAFT)['Fúria']).toEqual({ kind: 'circles', count: 2 })
  })
})

describe('as magias em texto', () => {
  it('a lista por nível, do menor para o maior, com os nomes na ordem da escolha', () => {
    const spells = ['shatter', 'healing-word', 'fireball', 'heroism'].map(id => getSpell(id)!)
    expect(groupSpellNamesByLevel(spells)).toEqual([
      { level: 1, names: ['Palavra Curativa', 'Heroísmo'] },
      { level: 2, names: ['Despedaçar'] },
      { level: 3, names: ['Bola de Fogo'] },
    ])
  })

  it('o nível e a escola, com o ritual e a concentração', () => {
    expect(describeSpellKind(getSpell('fire-bolt')!)).toBe('truque de evocação')
    expect(describeSpellKind(getSpell('detect-magic')!)).toBe('1º nível de adivinhação (ritual) · concentração')
  })
})
