import { describe, it, expect } from 'vitest'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { getFinalAbilityScores } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { getSheetResources } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { SPELLS, getSpell } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import {
  describeSpellRefresh, groupSpellNamesByLevel, resourceLineParts, describeSpellKind, getSpellFacts, splitSpellText, type ResourceLineParts,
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
  /** Os pedaços juntos, com as bolinhas e o branco em texto: a linha inteira, como se lê na ficha. */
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

  it('juntos, dão a linha inteira de cada recurso, em toda ficha de exemplo', () => {
    const lines = (draft: CharacterDraft) =>
      getSheetResources(draft, getFinalAbilityScores(draft)).map(resource => joined(resourceLineParts(resource)))
    expect(lines(COMPLETE_DRAFT)).toEqual([
      'Fúria — 2 usos ○ ○ (recupera em descanso longo)',
      'Dano de Fúria — +2',
      'Resistência Implacável — 1 uso ○ (recupera em descanso longo)',
    ])
    expect(lines(KRUSK_ARCANO)).toEqual([
      'Fúria — 2 usos ○ ○ (recupera em descanso longo)',
      'Dano de Fúria — +2',
      'Recuperação Arcana — até 1 nível de espaço · 1 uso ○ (uma vez por dia; ao terminar um descanso curto; nenhum espaço de 6º nível ou superior)',
      'Resistência Implacável — 1 uso ○ (recupera em descanso longo)',
    ])
    expect(lines(LYRA)).toEqual([
      'Inspiração de Bardo d8 — 3 usos ○ ○ ○ (recupera em descanso curto ou longo)',
      'Canção de Descanso d6',
    ])
    expect(lines(ZARIEL)).toEqual([
      'Retomar o Fôlego 1d10+5 — 1 uso ○ (recupera em descanso curto ou longo)',
      'Surto de Ação — 1 uso ○ (recupera em descanso curto ou longo; no máximo uma vez por turno)',
      'Dados de Superioridade d8 — 4 dados ○ ○ ○ ○ (recupera em descanso curto ou longo)',
      'Curar Ferimentos — 1 uso ○ (recupera em descanso longo; conjurada pelo talento, no menor nível possível)',
    ])
    expect(lines(PALADIN)).toEqual([
      'Sentido Divino — 1 uso ○ (recupera em descanso longo)',
      'Cura pelas Mãos — 25 PV, ___ restantes (recupera em descanso longo)',
      'Resistência Implacável — 1 uso ○ (recupera em descanso longo)',
    ])
    expect(lines(MONK)).toEqual([
      'Artes Marciais d8',
      'Pontos de Chi — 14 pontos, ___ restantes (recupera em descanso curto ou longo)',
      'Integridade Corporal — cura 42 PV · 1 uso ○ (recupera em descanso longo)',
      'Resistência Implacável — 1 uso ○ (recupera em descanso longo)',
    ])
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

  it('o nível e a escola, como no livro, com o ritual', () => {
    expect(describeSpellKind(getSpell('fire-bolt')!)).toBe('Truque de evocação')
    expect(describeSpellKind(getSpell('detect-magic')!)).toBe('1º nível de adivinhação (ritual)')
  })

  it('os fatos com o rótulo, a primeira letra em maiúscula e a concentração na duração, sem repetir', () => {
    expect(getSpellFacts(getSpell('detect-magic')!)).toEqual([
      { label: 'Tempo de conjuração', value: '1 ação' },
      { label: 'Alcance', value: 'Pessoal' },
      { label: 'Componentes', value: 'V, S' },
      { label: 'Duração', value: 'Concentração, até 10 minutos' },
    ])
    expect(getSpellFacts(getSpell('haste')!).at(-1)).toEqual({ label: 'Duração', value: 'Concentração, até 1 minuto' })
    expect(getSpellFacts(getSpell('fire-bolt')!).at(-1)).toEqual({ label: 'Duração', value: 'Instantânea' })
  })

  it('o texto sem o título "Descrição" e com o "Em níveis superiores" à parte, sem mudar nenhuma palavra', () => {
    const cure = splitSpellText(getSpell('cure-wounds')!.description)
    expect(cure.body).toMatch(/^Uma criatura que você tocar/u)
    expect(cure.higherLevels).toBe('Se você conjurar essa magia usando um espaço de magia de 2° nível ou superior, a cura aumenta em 1d8 para cada nível do espaço acima do 1°.')
    expect(splitSpellText(getSpell('fire-bolt')!.description).higherLevels).toBeNull()
    const words = (text: string) => text.replace(/^## (?:Descrição|Em níveis superiores)$/gmu, '').replace(/^## /gmu, '').replace(/\s/gu, '')
    for (const spell of SPELLS) {
      const parts = splitSpellText(spell.description)
      expect(parts.body, spell.id).not.toMatch(/^## /mu)
      expect(words(parts.body + (parts.higherLevels ?? '')), spell.id).toBe(words(spell.description))
    }
  })
})
