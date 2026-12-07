import { describe, it, expect } from 'vitest'
import { getSheetSession } from '@rpg/rules/systems/dnd5e/utils/activeEffects'
import { createPlayState } from '@rpg/rules/systems/dnd5e/utils/playState'
import { getPlaySpellbook } from '@rpg/rules/systems/dnd5e/utils/spellbook'
import { NO_SESSION } from '@rpg/rules/systems/dnd5e/types/session'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { getRuleReference } from '../ruleReference'
import { EXCERPT_LENGTH, ruleExcerpt } from '../ruleExcerpt'
import type { RuleEntry, RuleSection, RuleSectionId } from '../ruleTypes'
import { FIGHTER_INITIATE, MAGIC_INITIATE, RAGE, TIEFLING_BARBARIAN, WARLOCK_TOME, WIZARD_3, warlock3 } from './ruleFixtures'

const sectionOf = (sections: RuleSection[], id: RuleSectionId) => sections.find(s => s.id === id)!
const entriesOf = (section: RuleSection): RuleEntry[] => section.blocks.flatMap(b => b.groups.flatMap(g => g.entries))

describe('getRuleReference', () => {
  it('os grupos por tipo: os da ficha primeiro, depois as regras de todo personagem', () => {
    const fighter: CharacterDraft = {
      ...structuredClone(COMPLETE_DRAFT),
      class: 'fighter',
      level: 4,
      classChoices: { ...structuredClone(COMPLETE_DRAFT.classChoices), fightingStyle: 'defense' },
      asiChoices: [{ kind: 'feat', featId: 'alerta' }],
    }
    const sections = getRuleReference(fighter, NO_SESSION, ['longsword'])
    expect(sections.map(s => s.id)).toEqual(['class', 'race', 'feats', 'items', 'combat', 'conditions', 'rest'])
    expect(sections.map(s => s.title)).toEqual([
      'Características de classe', 'Traços raciais', 'Talentos', 'Itens', 'Ações em combate', 'Condições', 'Descanso',
    ])
    const feats = entriesOf(sectionOf(sections, 'feats'))
    expect(feats.map(f => [f.name, f.meta])).toEqual([['Alerta', 'Incremento nv 4']])
    const classGroups = sectionOf(sections, 'class').blocks[0].groups
    expect(classGroups.find(g => g.title === 'Estilo de Luta')?.entries[0].name).toBe('Defesa')
  })

  it('a característica: o nível ao lado do nome, a primeira frase embaixo e, na folha, o tipo e o texto', () => {
    const [rage] = entriesOf(sectionOf(getRuleReference(COMPLETE_DRAFT), 'class'))
    expect(rage).toMatchObject({ name: 'Fúria', meta: '1º nível', line: 'No seu turno, como ação bônus, entre em fúria por 1 minuto.' })
    expect(rage.detail).toMatchObject({ kind: 'text', kicker: 'Bárbaro · 1º nível', facts: [] })
    expect(rage.favoriteId).toBeUndefined()
  })

  it('Visão no Escuro: primeira dos traços, com o alcance da sub-raça; sem ela, não aparece', () => {
    const raceEntries = (draft: CharacterDraft) => entriesOf(sectionOf(getRuleReference(draft), 'race'))
    const drow: CharacterDraft = { ...structuredClone(COMPLETE_DRAFT), race: 'elf', subrace: 'drow' }
    const [first] = raceEntries(drow)
    expect(first.name).toBe('Visão no Escuro')
    expect(first.meta).toBe('36 m')
    expect(first.detail).toMatchObject({ kind: 'text', kicker: 'Traço · Elfo Negro (Drow)', text: expect.stringContaining('até 36 m') })

    const human: CharacterDraft = { ...structuredClone(COMPLETE_DRAFT), race: 'human', subrace: null }
    expect(raceEntries(human).map(e => e.name)).not.toContain('Visão no Escuro')
  })

  it('truques da raça e magias inatas saem no bloco da raça, com o jeito de usar e a conjuração dela', () => {
    const tiefling: CharacterDraft = { ...structuredClone(COMPLETE_DRAFT), race: 'tiefling', level: 3 }
    const spells = sectionOf(getRuleReference(tiefling), 'spells')
    expect(spells.blocks).toHaveLength(1)
    expect(spells.blocks[0].label).toBe('Tiefling')
    const entries = entriesOf(spells)
    // A receita da folha tira a CD e o ataque da conjuração da raça (decisão de 2026-10-31).
    expect(entries.map(e => (e.detail.kind === 'spell' ? e.detail.casterKey : null))).toEqual(['race:tiefling', 'race:tiefling'])
    // Ao lado do nome, o tempo de conjuração; embaixo, o jeito de usar.
    expect(entries.map(e => e.meta)).toEqual(['1 ação', '1 reação'])
    expect(entries.map(e => e.line)).toEqual([
      expect.stringContaining('truque, à vontade'),
      expect.stringContaining('1 uso por descanso longo, como magia de 2º nível'),
    ])
    // O guia da magia inata a monta no nível que o traço fixa (a repreensão infernal, 2º nível).
    expect(entries.map(e => (e.detail.kind === 'spell' ? e.detail.castLevel : null))).toEqual([undefined, 2])
  })

  it('a restrição da Fúria em toda magia: da classe, do talento, inata da raça e o truque da subclasse', () => {
    // Tiefling bárbaro 4 (Iniciado em Magia de mago) / clérigo 1 do Domínio da Natureza (truque de druida).
    const d: CharacterDraft = {
      ...structuredClone(COMPLETE_DRAFT),
      race: 'tiefling',
      level: 5,
      multiclass: true,
      asiChoices: [{ kind: 'feat', featId: MAGIC_INITIATE }],
      featSelections: { [MAGIC_INITIATE]: { spellClass: 'wizard', cantrips: ['fire-bolt', 'mage-hand'], spells: ['shield'] } },
      additionalClasses: [{
        classId: 'cleric', level: 1,
        classChoices: { ...structuredClone(EMPTY_DRAFT.classChoices), subclass: 'nature-domain', subclassExtras: { cantrip: 'druidcraft' } },
        spellChoices: { cantrips: ['sacred-flame', 'light', 'guidance'], spells: [] },
        asiChoices: [], hpRolls: [],
      }],
    }
    const section = sectionOf(getRuleReference(d), 'spells')
    expect(section.notes).toEqual([RAGE])
    expect(section.blocks.map(b => b.label)).toEqual(['Clérigo', 'Iniciado em Magia (Mago)', 'Tiefling', 'Domínio da Natureza'])
    const entries = entriesOf(section)
    expect(entries.map(e => e.name)).toEqual(expect.arrayContaining(['Chama Sagrada', 'Escudo Arcano', 'Taumaturgia', 'Druidismo']))
    for (const e of entries) expect(e.detail).toMatchObject({ kind: 'spell', notes: [RAGE] })
  })

  it('com a fúria ligada (a sessão), a nota das magias diz que a restrição está em vigor', () => {
    const session = getSheetSession(TIEFLING_BARBARIAN, { ...createPlayState('c'), activeEffects: [{ id: 'rage', startedAt: 1 }] })
    const section = sectionOf(getRuleReference(TIEFLING_BARBARIAN, session), 'spells')
    const RAGE_ON = 'Em fúria agora (Fúria): você não pode conjurar magias nem se concentrar nelas (pág. 48); entrar em fúria encerra a concentração.'
    expect(section.notes).toEqual([RAGE_ON])
    for (const e of entriesOf(section)) expect(e.detail).toMatchObject({ kind: 'spell', notes: [RAGE_ON] })
    // Sem sessão (a Revisão e o PDF não têm), a nota condicional de sempre.
    expect(sectionOf(getRuleReference(TIEFLING_BARBARIAN), 'spells').notes).toEqual([RAGE])
  })

  it('sem a Fúria, as magias não levam nota', () => {
    const tiefling: CharacterDraft = { ...structuredClone(COMPLETE_DRAFT), race: 'tiefling', class: 'sorcerer', level: 3 }
    const section = sectionOf(getRuleReference(tiefling), 'spells')
    expect(section.notes).toEqual([])
    for (const e of entriesOf(section)) expect(e.detail).toMatchObject({ kind: 'spell', notes: [] })
  })

  it('Iniciado em Magia: um bloco por talento, depois o da classe; a mesma magia nas duas tem a estrela de cada uma, com nomes diferentes', () => {
    const cleric: CharacterDraft = {
      ...FIGHTER_INITIATE,
      class: 'cleric',
      classChoices: { ...structuredClone(EMPTY_DRAFT.classChoices), skills: ['history', 'medicine'], subclass: 'life-domain' },
      spellChoices: { cantrips: ['sacred-flame', 'light', 'thaumaturgy'], spells: [] },
    }
    const blocks = sectionOf(getRuleReference(cleric), 'spells').blocks
    expect(blocks.map(b => b.label)).toEqual([null, 'Iniciado em Magia (Clérigo)'])
    const [classBlock, feat] = blocks
    expect(feat.groups.map(g => [g.title, g.entries.map(e => [e.name, e.meta, e.line])])).toEqual([
      ['Truques', [['Chama Sagrada', '1 ação', null], ['Orientação', '1 ação', 'concentração']]],
      ['1º nível — 1×/descanso longo, no menor nível possível', [['Curar Ferimentos', '1 ação', null]]],
    ])
    // A Chama Sagrada da classe e a do talento: chaves que não colidem.
    const keys = blocks.flatMap(b => b.groups.flatMap(g => g.entries.map(e => e.key)))
    expect(new Set(keys).size).toBe(keys.length)
    expect(keys).toEqual(expect.arrayContaining(['cleric:sacred-flame', `feat:${MAGIC_INITIATE}:sacred-flame`]))
    // A estrela de cada uma é o favorito da conjuração dela, e a do bloco com rótulo leva o rótulo no nome.
    const classFlame = classBlock.groups.flatMap(g => g.entries).find(e => e.name === 'Chama Sagrada')!
    const featFlame = feat.groups.flatMap(g => g.entries).find(e => e.name === 'Chama Sagrada')!
    expect([classFlame.favoriteId, classFlame.favoriteName]).toEqual(['spell:class:cleric/sacred-flame', undefined])
    expect([featFlame.favoriteId, featFlame.favoriteName])
      .toEqual([`spell:feat:${MAGIC_INITIATE}/sacred-flame`, 'Chama Sagrada — Iniciado em Magia (Clérigo)'])
    // A que não se repete fica com o nome da linha.
    expect(feat.groups.flatMap(g => g.entries).find(e => e.name === 'Orientação')?.favoriteName).toBeUndefined()
  })

  describe('magias de slot de progressão: a origem é o grupo da Revisão e do PDF (getSecretSpellGroups)', () => {
    const sources = (draft: CharacterDraft) => entriesOf(sectionOf(getRuleReference(draft), 'spells'))
      .map(e => [e.name, e.detail.kind === 'spell' ? e.detail.source : 'não é magia'])

    it('Pacto do Tomo: os truques do Livro das Sombras, ao lado dos truques do bruxo', () => {
      expect(sources(WARLOCK_TOME)).toEqual([
        ['Chama Sagrada', 'Truques do Livro das Sombras'],
        ['Orientação', 'Truques do Livro das Sombras'],
        ['Raio de Fogo', 'Truques do Livro das Sombras'],
        ['Rajada Mística', null],
        ['Toque Arrepiante', null],
      ])
    })

    it('Pacto da Corrente: convocar familiar vem do pacto', () => {
      const chain = getRuleReference(warlock3({ 'warlock-pact-boon-3': ['pact-of-the-chain'] }))
      const familiar = entriesOf(sectionOf(chain, 'spells')).find(e => e.key.endsWith(':find-familiar'))
      expect(familiar?.meta).toBe('1 hora')
      expect(familiar?.line).toBe('ritual · Pacto da Corrente')
      expect(familiar?.detail).toMatchObject({ kind: 'spell', source: 'Pacto da Corrente' })
    })

    it('bardo 10: os Segredos Mágicos', () => {
      const bard: CharacterDraft = {
        ...structuredClone(COMPLETE_DRAFT),
        class: 'bard',
        level: 10,
        classChoices: {
          ...structuredClone(EMPTY_DRAFT.classChoices),
          skills: ['arcana', 'history', 'insight'],
          progressionChoices: { 'bard-magical-secrets-10': ['fireball', 'counterspell'] },
        },
        spellChoices: { cantrips: ['vicious-mockery'], spells: ['healing-word'] },
      }
      expect(sources(bard)).toEqual(expect.arrayContaining([
        ['Bola de Fogo', 'Segredos Mágicos'],
        ['Contramágica', 'Segredos Mágicos'],
        ['Palavra Curativa', null],
      ]))
    })
  })
})

describe('as regras de todo personagem', () => {
  const KRUSK = getRuleReference(COMPLETE_DRAFT)

  it('as dezesseis ações em combate, com o momento, o resumo e a estrela só nas que a ficha tem', () => {
    const combat = entriesOf(sectionOf(KRUSK, 'combat'))
    expect(combat).toHaveLength(16)
    const byName = (name: string) => combat.find(e => e.name === name)!
    expect(byName('Agarrar')).toMatchObject({ meta: 'dentro de Atacar', favoriteId: 'action:grapple' })
    expect(byName('Agarrar').detail).toMatchObject({ kind: 'text', kicker: 'Ação em combate · dentro de Atacar · pág. 197', facts: [] })
    expect(byName('Ataque de oportunidade')).toMatchObject({ meta: 'reação' })
    expect(byName('Ataque de oportunidade').detail).toMatchObject({
      facts: [{ label: 'Gatilho', value: 'um inimigo que você possa ver sai do seu alcance' }],
    })
    expect(byName('Levantar-se').meta).toBe('movimento')
    expect(byName('Interagir com um objeto').meta).toBe('livre')
    // O bárbaro não conjura, e o Krusk não tem o par de armas: as duas ficam para consulta, sem a estrela.
    expect(byName('Conjurar uma Magia').favoriteId).toBeUndefined()
    expect(byName('Atacar com a outra mão').favoriteId).toBeUndefined()
    expect(byName('Esquivar').favoriteId).toBe('action:dodge')
  })

  it('as condições do Apêndice A em ordem alfabética, com a exaustão e a tabela dos níveis', () => {
    const conditions = entriesOf(sectionOf(KRUSK, 'conditions'))
    const names = conditions.map(e => e.name)
    expect(names).toHaveLength(15)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'pt-BR')))
    const exhaustion = conditions.find(e => e.name === 'Exaustão')!
    expect(exhaustion.detail).toMatchObject({ kind: 'text', kicker: 'Condição · pág. 292' })
    const text = exhaustion.detail.kind === 'text' ? exhaustion.detail.text : ''
    expect(text).toContain('## Níveis de exaustão')
    expect(text).toContain('- Nível 6: Morte')
    // O texto do livro, um tópico por linha.
    const prone = conditions.find(e => e.name === 'Caído')!
    expect(prone.detail.kind === 'text' ? prone.detail.text.split('\n').every(l => l.startsWith('- ')) : false).toBe(true)
  })

  it('o descanso curto e o longo, com o texto do livro', () => {
    const rest = entriesOf(sectionOf(KRUSK, 'rest'))
    expect(rest.map(e => [e.name, e.detail.kind === 'text' ? e.detail.kicker : null])).toEqual([
      ['Descanso curto', 'Descanso · pág. 188'],
      ['Descanso longo', 'Descanso · pág. 188'],
    ])
  })

  it('os itens com regra para ler: a arma, a armadura, o escudo e o item com o "Usar"; o resto da bolsa fica de fora', () => {
    const items = getRuleReference(COMPLETE_DRAFT, NO_SESSION, ['longsword', 'chain-mail', 'shield', 'potion-of-healing', 'silk-rope', 'longsword'])
    const entries = entriesOf(sectionOf(items, 'items'))
    expect(entries.map(e => e.name)).toEqual(['Espada Longa', 'Cota de Malha', 'Escudo', 'Poção de Cura'])
    expect(entries.map(e => (e.detail.kind === 'text' ? e.detail.kicker : null))).toEqual([
      'Arma marcial corpo a corpo', 'Armadura pesada', 'Escudo', expect.stringMatching(/^Item · pág\. \d+$/),
    ])
    for (const e of entries) expect(e.line).not.toBeNull()
    // Sem item com regra, sem a seção.
    expect(getRuleReference(COMPLETE_DRAFT, NO_SESSION, ['silk-rope']).map(s => s.id)).not.toContain('items')
  })

  it('sem a lista da bolsa, os itens do inventário da ficha', () => {
    expect(getRuleReference(COMPLETE_DRAFT).map(s => s.id)).not.toContain('items')
  })
})

describe('ruleExcerpt', () => {
  it('a primeira frase, sem título de seção, marcador nem negrito', () => {
    expect(ruleExcerpt('## Descrição\n- Você **corre** muito. Depois para.')).toBe('Você corre muito.')
    expect(ruleExcerpt('')).toBeNull()
  })

  it('a frase longa se corta na última palavra que cabe, com reticências', () => {
    const long = `${'palavra '.repeat(30).trim()}.`
    const excerpt = ruleExcerpt(long)!
    expect(excerpt.endsWith('…')).toBe(true)
    expect(excerpt.length).toBeLessThanOrEqual(EXCERPT_LENGTH + 1)
    expect(excerpt.slice(0, -1).endsWith('palavra')).toBe(true)
  })
})

describe('a aba Regras e o grimório leem a mesma lista (onda grimorio)', () => {
  it('cada bloco de magias da aba Regras tem as mesmas magias da conjuração no grimório', () => {
    const draft: CharacterDraft = {
      ...WIZARD_3,
      race: 'tiefling',
      asiChoices: [{ kind: 'feat', featId: 'iniciado-em-magia' }],
      featSelections: { 'iniciado-em-magia': { spellClass: 'cleric', cantrips: ['sacred-flame', 'guidance'], spells: ['cure-wounds'] } },
      level: 4,
    }
    const spells = sectionOf(getRuleReference(draft), 'spells')
    const fromRules = spells.blocks.map(b => b.groups.flatMap(g => g.entries.map(e => (e.detail.kind === 'spell' ? e.detail.spell.id : ''))).sort())
    const fromBook = getPlaySpellbook(draft).map(l => l.spells.map(s => s.spellId).sort())
    expect(fromRules).toEqual(fromBook)
    expect(fromBook).toHaveLength(3)
  })
})
