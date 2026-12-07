import { describe, it, expect } from 'vitest'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { getRuleReference } from '../ruleReference'
import { describeFound, ruleSearchText, searchRules } from '../ruleSearch'
import type { RuleEntry, RuleSection } from '../ruleTypes'

/** Krusk, meio-orc bárbaro 1: a Fúria, os traços do meio-orc e as regras de todo personagem. */
const KRUSK = getRuleReference(COMPLETE_DRAFT)

/** Mago 3 humano com Mísseis Mágicos, Sono e Detectar Magia. */
const WIZARD: CharacterDraft = {
  ...structuredClone(COMPLETE_DRAFT),
  race: 'human',
  class: 'wizard',
  level: 3,
  classChoices: { ...structuredClone(COMPLETE_DRAFT.classChoices), skills: ['arcana', 'history'], subclass: 'evocation' },
  spellChoices: { cantrips: ['fire-bolt', 'mage-hand', 'light'], spells: ['magic-missile', 'sleep', 'detect-magic'] },
}

const entriesOf = (sections: readonly RuleSection[]): RuleEntry[] =>
  sections.flatMap(s => s.blocks.flatMap(b => b.groups.flatMap(g => g.entries)))
const namesOf = (sections: readonly RuleSection[]) => entriesOf(sections).map(e => e.name)

describe('searchRules', () => {
  it('a busca vazia (ou só de espaços) devolve tudo, na ordem de sempre', () => {
    for (const query of ['', '   ']) {
      const result = searchRules(KRUSK, query)
      expect(result.sections.map(s => s.id)).toEqual(KRUSK.map(s => s.id))
      expect(result.count).toBe(entriesOf(KRUSK).length)
    }
  })

  it('sem diferença de acento nem de maiúscula: "CAIDO" acha a condição Caído', () => {
    for (const query of ['CAIDO', 'caído', 'Caido']) {
      const result = searchRules(KRUSK, query)
      expect(result.sections[0].id).toBe('conditions')
      expect(namesOf(result.sections)).toContain('Caído')
    }
  })

  it('os exemplos do campo acham a regra deles: agarrar, caído, descanso', () => {
    expect(searchRules(KRUSK, 'agarrar').sections[0].id).toBe('combat')
    expect(namesOf(searchRules(KRUSK, 'agarrar').sections)).toContain('Agarrar')
    expect(searchRules(KRUSK, 'caído').sections[0].id).toBe('conditions')
    const rest = searchRules(KRUSK, 'descanso')
    expect(rest.sections[0].id).toBe('rest')
    expect(namesOf([rest.sections[0]])).toEqual(['Descanso curto', 'Descanso longo'])
  })

  it('a seção com a busca no nome de uma linha vem antes; as outras seguem na ordem de sempre', () => {
    // "descanso" está no texto da Fúria, da Resistência Implacável e da Exaustão, e no nome dos dois descansos.
    const result = searchRules(KRUSK, 'descanso')
    expect(result.sections.map(s => s.id)).toEqual(['rest', 'class', 'race', 'conditions'])
    expect(namesOf(result.sections)).toEqual(['Descanso curto', 'Descanso longo', 'Fúria', 'Resistência Implacável', 'Exaustão'])
    expect(result.count).toBe(5)
  })

  it('todas as palavras, em qualquer ordem, no nome, no tipo ou no texto', () => {
    expect(namesOf(searchRules(KRUSK, 'ataque oportunidade').sections)).toContain('Ataque de oportunidade')
    expect(namesOf(searchRules(KRUSK, 'oportunidade ataque').sections)).toContain('Ataque de oportunidade')
    // O texto da folha: o Atordoado diz que a criatura está incapacitada.
    expect(namesOf(searchRules(KRUSK, 'atordoada incapacitada').sections)).toEqual(['Atordoado'])
    // O valor ao lado do nome: o agarrão e o encontrão acontecem dentro de Atacar.
    expect(namesOf(searchRules(KRUSK, 'dentro de atacar').sections)).toEqual(['Agarrar', 'Dar um encontrão'])
  })

  it('a magia se acha pelo nome, pelo tempo, pela escola e pelo texto', () => {
    const wizard = getRuleReference(WIZARD)
    expect(namesOf(searchRules(wizard, 'misseis').sections)).toEqual(['Mísseis Mágicos'])
    expect(namesOf(searchRules(wizard, 'detectar magia').sections)).toEqual(['Detectar Magia'])
    expect(namesOf(searchRules(wizard, 'encantamento sono').sections)).toEqual(['Sono'])
  })

  it('só as linhas achadas, sem grupo, bloco ou seção vazios, e com os subtítulos de sempre', () => {
    const result = searchRules(getRuleReference(WIZARD), 'raio fogo')
    expect(result.sections.map(s => s.id)).toEqual(['spells'])
    const [spells] = result.sections
    expect(spells.blocks).toHaveLength(1)
    expect(spells.blocks[0].groups.map(g => g.title)).toEqual(['Truques'])
    expect(spells.blocks[0].groups[0].entries.map(e => e.name)).toEqual(['Raio de Fogo'])
    for (const section of result.sections) {
      expect(section.blocks.length).toBeGreaterThan(0)
      for (const block of section.blocks) {
        expect(block.groups.length).toBeGreaterThan(0)
        for (const group of block.groups) expect(group.entries.length).toBeGreaterThan(0)
      }
    }
  })

  it('o título de onde a linha mora também conta: "condições" traz a seção inteira', () => {
    const conditions = searchRules(KRUSK, 'condicoes').sections.find(s => s.id === 'conditions')
    expect(namesOf(conditions ? [conditions] : [])).toHaveLength(15)
  })

  it('nada achado: nenhuma seção e a contagem zero', () => {
    expect(searchRules(KRUSK, 'xyzzy')).toEqual({ sections: [], count: 0 })
  })

  it('não muda as seções de entrada', () => {
    const before = JSON.stringify(KRUSK)
    searchRules(KRUSK, 'descanso')
    expect(JSON.stringify(KRUSK)).toBe(before)
  })
})

describe('ruleSearchText', () => {
  it('a regra: o nome, a linha, o lugar, o tipo, os fatos e o texto', () => {
    const opportunity = entriesOf(KRUSK).find(e => e.name === 'Ataque de oportunidade')!
    const text = ruleSearchText(opportunity, ['Ações em combate', null, null])
    expect(text).toContain('Ataque de oportunidade')
    expect(text).toContain('Ações em combate')
    expect(text).toContain('Ação em combate · reação · pág. 197')
    expect(text).toContain('Gatilho: um inimigo que você possa ver sai do seu alcance')
    expect(text).toContain('Não provoca quem usou Desengajar')
  })

  it('a magia: os valores da folha, sem os rótulos que toda magia tem', () => {
    const missile = entriesOf(getRuleReference(WIZARD)).find(e => e.name === 'Mísseis Mágicos')!
    const text = ruleSearchText(missile, ['Magias', null, '1º nível'])
    expect(text).toContain('1º nível de evocação')
    expect(text).toContain('36 metros')
    expect(text).toContain('V, S')
    expect(text).not.toContain('Alcance')
  })
})

describe('describeFound', () => {
  it('diz quantas linhas a busca achou, ou que não achou nada', () => {
    expect(describeFound(0)).toBe('Nada encontrado.')
    expect(describeFound(1)).toBe('1 resultado.')
    expect(describeFound(12)).toBe('12 resultados.')
  })
})
