import { describe, it, expect } from 'vitest'
import { EMPTY_DRAFT, WIZARD_STEPS } from '../../types/character'
import { COMPLETE_DRAFT } from '../../../../test/fixtures'
import { isStepComplete, sanitizeImportedDraft } from '../draftValidation'
import { collectStepReasons, getStepPendingReasons, getPendingSteps, formatPendingHint } from '../pendingReasons'
import {
  draft, entry, monkDruidDraft, peritoDruidDraft, paladin2, corpus, expertiseCases, ALERT, VARIANT_HUMAN_ALERT,
  repeatedProficiencyDrafts, martialAdeptDrafts, magicInitiateDrafts, draconicAncestorDrafts,
  totemWarriorDrafts, pactBoonDrafts, bardSecretsDrafts, chosenCantripDrafts,
} from './draftCorpus'

describe('getStepPendingReasons — casos das fichas antigas', () => {
  it('paladino 2 sem Estilo de Luta: diz qual classe e o nível', () => {
    expect(getStepPendingReasons(paladin2, 'class')).toEqual([
      'Escolha o Estilo de Luta do Paladino (ganho no 2º nível)',
    ])
    const ok = { ...paladin2, classChoices: { ...paladin2.classChoices, fightingStyle: 'defense' } }
    expect(getStepPendingReasons(ok, 'class')).toEqual([])
  })

  // p. 164: o bardo como classe adicional dá armadura leve, uma perícia e UM instrumento musical.
  it('bardo como classe da multiclasse pede o instrumento', () => {
    const bard = (tools: string[]) => draft({
      class: 'barbarian', level: 2,
      abilityScores: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 13 },
      additionalClasses: [entry({ classId: 'bard', classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['stealth'], tools } })],
      multiclass: true,
    })
    expect(getStepPendingReasons(bard([]), 'class')).toEqual(['Bardo: escolha mais 1 instrumento musical'])
    expect(isStepComplete(bard([]), 'class')).toBe(false)
    expect(getStepPendingReasons(bard(['lute']), 'class')).toEqual([])
    expect(isStepComplete(bard(['lute']), 'class')).toBe(true)
  })

  it('patrulheiro 2 como classe da multiclasse sem Estilo de Luta', () => {
    const d = draft({
      class: 'barbarian', level: 3,
      abilityScores: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 13, CHA: 8 },
      additionalClasses: [entry({ classId: 'ranger', level: 2, classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['stealth'] } })],
      multiclass: true,
    })
    expect(getStepPendingReasons(d, 'class')).toEqual([
      'Escolha o Estilo de Luta do Patrulheiro (ganho no 2º nível)',
    ])
  })

  it('Acólito, Charlatão e Soldado sem o item a escolher', () => {
    expect(getStepPendingReasons(draft({ background: 'acolyte', backgroundChoices: { languages: ['elvish', 'dwarvish'] } }), 'background'))
      .toEqual([
        'Equipamento do Acólito: escolha Símbolo Sagrado',
        'Equipamento do Acólito: escolha Livro de Preces ou Conta de Orações',
      ])
    expect(getStepPendingReasons(draft({ background: 'charlatan' }), 'background'))
      .toEqual(['Equipamento do Charlatão: escolha Ferramentas de Trapaça'])
    expect(getStepPendingReasons(draft({ background: 'soldier', backgroundChoices: { tools: ['dice-set'] } }), 'background'))
      .toEqual(['Equipamento do Soldado: escolha Dados de Osso ou Baralho'])
    expect(getStepPendingReasons(draft({
      background: 'soldier', backgroundChoices: { tools: ['dice-set'], items: { 'gaming-set': 'bone-dice' } },
    }), 'background')).toEqual([])
  })

  it('Cavaleiro Arcano e Trapaceiro Arcano sem truques e magias', () => {
    const ek = draft({
      class: 'fighter', level: 3,
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['acrobatics', 'history'], fightingStyle: 'defense', subclass: 'eldritch-knight' },
    })
    expect(getStepPendingReasons(ek, 'spells')).toEqual(['Guerreiro (Cavaleiro Arcano): escolha 2 truques e 3 magias de mago'])
    const partial = { ...ek, spellChoices: { cantrips: ['fire-bolt', 'light'], spells: ['shield', 'magic-missile'] } }
    expect(getStepPendingReasons(partial, 'spells')).toEqual(['Guerreiro (Cavaleiro Arcano): escolha 1 magia de mago'])

    // Trapaceiro: mãos mágicas vem de graça, faltam 2 truques escolhidos.
    const at = draft({
      class: 'rogue', level: 3,
      classChoices: { ...EMPTY_DRAFT.classChoices, subclass: 'arcane-trickster' },
    })
    expect(getStepPendingReasons(at, 'spells')).toEqual(['Ladino (Trapaceiro Arcano): escolha 2 truques e 3 magias de mago'])
  })
})

describe('getStepPendingReasons — demais regras', () => {
  it('etapas em branco dizem o primeiro passo', () => {
    const empty = structuredClone(EMPTY_DRAFT)
    expect(getStepPendingReasons(empty, 'name')).toEqual(['Dê um nome ao personagem'])
    expect(getStepPendingReasons(empty, 'race')).toEqual(['Escolha uma raça'])
    expect(getStepPendingReasons(empty, 'class')).toEqual(['Escolha uma classe'])
    expect(getStepPendingReasons(empty, 'abilities')).toEqual(['Escolha um método para gerar os atributos'])
    expect(getStepPendingReasons(empty, 'background')).toEqual(['Escolha um antecedente'])
    expect(getStepPendingReasons(empty, 'equipment')).toEqual(['Escolha como se equipar: o equipamento da classe ou o ouro inicial'])
  })

  it('sub-raça e escolhas raciais', () => {
    expect(getStepPendingReasons(draft({ race: 'elf' }), 'race')).toEqual(['Escolha a sub-raça de Elfo'])
    // Humano Padrão: sem sub-raça, só o idioma adicional (a Variante é opcional, p. 31).
    expect(getStepPendingReasons(draft({ race: 'human' }), 'race')).toEqual(['Humano: escolha mais 1 idioma'])
    expect(getStepPendingReasons(draft({ race: 'human', subrace: 'variant-human' }), 'race')).toEqual(expect.arrayContaining([
      'Humano (Variante): escolha o talento racial',
    ]))
    const perito = draft({
      race: 'human', subrace: 'variant-human',
      raceChoices: { abilityBonuses: ['STR', 'CON'], skills: ['insight'], languages: ['elvish'], feat: 'perito' },
      featSelections: { perito: { skills: ['stealth'] } },
    })
    expect(getStepPendingReasons(perito, 'race')).toEqual(['Humano (Variante), talento Perito: escolha mais 2 perícias ou ferramentas'])
  })

  it('perícias da classe: falta e excesso', () => {
    const falta = draft({ classChoices: { ...COMPLETE_DRAFT.classChoices, skills: ['animal-handling'] } })
    expect(getStepPendingReasons(falta, 'class')).toEqual(['Bárbaro: escolha mais 1 perícia da classe'])
    const excesso = draft({ classChoices: { ...COMPLETE_DRAFT.classChoices, skills: ['animal-handling', 'nature', 'survival'] } })
    expect(getStepPendingReasons(excesso, 'class')[0]).toMatch(/^Bárbaro: 1 perícia marcada a mais/)
  })

  it('subclasse e escolhas de progressão', () => {
    const b3 = draft({ level: 3 })
    expect(getStepPendingReasons(b3, 'class')).toEqual(['Escolha o Caminho Primordial do Bárbaro (ganho no 3º nível)'])
    const w = draft({
      class: 'wizard', level: 2,
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['arcana', 'history'] },
    })
    expect(getStepPendingReasons(w, 'class')).toEqual(['Escolha a Tradição Arcana do Mago (ganho no 2º nível)'])
    const warlock = draft({
      class: 'warlock', level: 2,
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['arcana', 'deception'], subclass: 'fiend' },
    })
    expect(getStepPendingReasons(warlock, 'class')).toEqual(['Bruxo: escolha mais 2 em Invocações Místicas (ganho no 2º nível)'])
  })

  it('Estilo de Luta repetido entre classes', () => {
    const d = draft({
      class: 'fighter', level: 3,
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['acrobatics', 'history'], fightingStyle: 'defense' },
      additionalClasses: [entry({ classId: 'paladin', level: 2, classChoices: { ...EMPTY_DRAFT.classChoices, fightingStyle: 'defense' } })],
      multiclass: true,
    })
    expect(getStepPendingReasons(d, 'class')).toEqual([
      'Estilo de Luta Defesa escolhido duas vezes — o mesmo estilo não vale duas vezes (p. 85); troque um deles',
    ])
  })

  // "Você só pode escolher um talento uma vez, a não ser que a descrição do talento diga o
  // contrário" (p. 167, linhas 14890-14891). A ficha guarda cada talento uma vez só: o segundo
  // espaço sumia em silêncio. Agora a etapa Aprimoramentos diz qual espaço trocar: o que veio depois.
  it('o mesmo talento em dois espaços: nos Incrementos, no Humano Variante e entre as classes', () => {
    const why = 'Alerta já está na ficha — cada talento só se escolhe uma vez (p. 167); troque por outro'
    expect(getStepPendingReasons(draft({ level: 8, asiChoices: [ALERT, ALERT] }), 'improvements')).toEqual([`Incremento do 8º nível: ${why}`])
    expect(getStepPendingReasons(draft({ ...VARIANT_HUMAN_ALERT, level: 4, asiChoices: [ALERT] }), 'improvements')).toEqual([`Incremento do 4º nível: ${why}`])
    const multiclass = draft({ level: 8, asiChoices: [ALERT], additionalClasses: [entry({ classId: 'fighter', level: 4, asiChoices: [ALERT] })], multiclass: true })
    expect(getStepPendingReasons(multiclass, 'improvements')).toEqual([`Incremento do 4º nível (Guerreiro): ${why}`])
    // O talento racial sozinho e dois talentos diferentes não travam.
    expect(getStepPendingReasons(draft({ ...VARIANT_HUMAN_ALERT, level: 4, asiChoices: [{ kind: 'feat', featId: 'sortudo' }] }), 'improvements')).toEqual([])
    // O espaço que o nível ainda não alcança (o bárbaro 4 tem um) não conta: a etapa não o mostra.
    expect(getStepPendingReasons(draft({ level: 4, asiChoices: [ALERT, ALERT] }), 'improvements')).toEqual([])
  })

  it('perícia repetida pelo antecedente trocado depois: a etapa Classe diz o que trocar', () => {
    // Guerreiro com Atletismo e Percepção que troca o Acólito pelo Marinheiro (p. 127).
    const fighter = draft({
      class: 'fighter',
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['athletics', 'perception'], fightingStyle: 'defense' },
    })
    expect(isStepComplete({ ...fighter, background: 'acolyte' }, 'class')).toBe(true)
    expect(isStepComplete(fighter, 'class')).toBe(false)
    expect(getStepPendingReasons(fighter, 'class')).toEqual([
      'Guerreiro: Atletismo já vem do antecedente Marinheiro — troque por outra perícia',
      'Guerreiro: Percepção já vem do antecedente Marinheiro — troque por outra perícia',
    ])
    // Meio-Orc (Intimidação fixa) com Intimidação escolhida no bárbaro.
    const halfOrc = draft({ classChoices: { ...COMPLETE_DRAFT.classChoices, skills: ['intimidation', 'survival'] } })
    expect(getStepPendingReasons(halfOrc, 'class')).toEqual(['Bárbaro: Intimidação já vem da raça Meio-Orc — troque por outra perícia'])
  })

  it('perícia repetida na subclasse e na classe da multiclasse: diz qual delas troca', () => {
    const lore = draft({
      class: 'bard', level: 3,
      classChoices: {
        ...EMPTY_DRAFT.classChoices,
        skills: ['acrobatics', 'deception', 'performance'], tools: ['lute', 'flute', 'drum'],
        expertiseItems: ['acrobatics', 'deception'],
        subclass: 'college-of-lore', subclassExtras: { skills: ['deception', 'arcana', 'history'] },
      },
    })
    expect(getStepPendingReasons(lore, 'class')).toEqual([
      'Bardo (Colégio do Conhecimento): Enganação já vem da classe Bardo — troque por outra perícia',
    ])
    const ranger = draft({
      class: 'barbarian', level: 3,
      abilityScores: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 13, CHA: 8 },
      additionalClasses: [entry({ classId: 'ranger', level: 2, classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['survival'], fightingStyle: 'archery' } })],
      multiclass: true,
    })
    expect(getStepPendingReasons(ranger, 'class')).toEqual(['Patrulheiro: Sobrevivência já vem da classe Bárbaro — troque por outra perícia'])
  })

  it('druida como classe adicional não dá Kit de Herbalismo: o do Perito não repete', () => {
    // Proficiências de Multiclasse (p. 164): o druida adicional não dá ferramenta.
    const perito = peritoDruidDraft(['herbalism-kit'])
    expect(getStepPendingReasons(perito, 'race')).toEqual([])
    expect(isStepComplete(perito, 'race')).toBe(true)
  })

  it('o monge escolhe ferramenta de artesão ou instrumento musical (p. 103): a de fora fica marcada, com o motivo', () => {
    const lute = monkDruidDraft(['lute'], 'sailor')
    expect(getStepPendingReasons(lute, 'class')).toEqual([])
    expect(isStepComplete(lute, 'class')).toBe(true)
    const herbalism = monkDruidDraft(['herbalism-kit'], 'sailor')
    expect(getStepPendingReasons(herbalism, 'class'))
      .toEqual(['Monge: Kit de Herbalismo não é ferramenta de artesão ou instrumento musical — troque'])
    expect(isStepComplete(herbalism, 'class')).toBe(false)
    // Com o Eremita, o Kit de Herbalismo também já vem de outra fonte.
    expect(getStepPendingReasons(monkDruidDraft(['herbalism-kit'], 'hermit'), 'class')).toEqual([
      'Monge: Kit de Herbalismo não é ferramenta de artesão ou instrumento musical — troque',
      'Monge: Kit de Herbalismo já vem do antecedente Eremita — troque por outra ferramenta',
    ])
  })

  it('a Especialização que sobra ou deixou de valer fica marcada, com o motivo', () => {
    const cases = expertiseCases()
    expect(getStepPendingReasons(cases.rogue, 'class')).toEqual([])
    expect(getStepPendingReasons(cases.rogueNotProficient, 'class')).toEqual(['Ladino: Sem proficiência em Arcanismo — troque por outra'])
    expect(getStepPendingReasons(cases.rogueExcess, 'class'))
      .toEqual(['Ladino: 2 perícias marcadas a mais na Especialização — no 1º nível da classe, ela dá 2; desmarque o excesso'])
    expect(getStepPendingReasons(cases.rogueTwice, 'class'))
      .toEqual(['Ladino: Furtividade já tem o bônus dobrado pela classe Ladino — troque por outra'])
    expect(getStepPendingReasons(cases.rogueNotEligible, 'class')).toEqual(['Ladino: Alaúde não entra na Especialização — troque por outra'])
    expect(getStepPendingReasons(cases.bardTooEarly, 'class'))
      .toEqual(['Bardo: 2 perícias marcadas a mais na Aptidão — ela só vem no 3º nível da classe; desmarque o excesso'])
    expect(getStepPendingReasons(cases.bardThievesTools, 'class'))
      .toEqual(['Bardo: Ferramentas de Ladrão não entram na Aptidão — troque por outra'])
    expect(getStepPendingReasons(cases.clericRogueDoubled, 'class'))
      .toEqual(['Ladino: Arcanismo já tem o bônus dobrado pela classe Clérigo (Domínio do Conhecimento) — troque por outra'])
    expect(getStepPendingReasons(cases.bardRogueDoubled, 'class'))
      .toEqual(['Ladino: Acrobacia já tem o bônus dobrado pela classe Bardo — troque por outra'])
    expect(getStepPendingReasons(cases.barbarianWithExpertise, 'class'))
      .toEqual(['Bárbaro: 1 perícia marcada a mais na Especialização — a classe não tem essa característica; desmarque o excesso'])
  })

  it('raça, antecedente e talento: a mesma regra, cada um na sua etapa', () => {
    const halfElf = draft({
      race: 'half-elf',
      raceChoices: { abilityBonuses: ['STR', 'DEX'], skills: ['insight', 'stealth'], languages: ['dwarvish'] },
      background: 'acolyte',
    })
    expect(getStepPendingReasons(halfElf, 'race')).toEqual(['Meio-Elfo: Intuição já vem do antecedente Acólito — troque por outra perícia'])

    const entertainer = draft({
      class: 'bard',
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['arcana', 'history', 'insight'], tools: ['lute', 'flute', 'drum'], expertiseItems: [] },
      background: 'entertainer', backgroundChoices: { tools: ['lute'] },
    })
    expect(getStepPendingReasons(entertainer, 'background')).toContain('Artista: Alaúde já vem da classe Bardo — troque por outro instrumento')
    expect(isStepComplete(entertainer, 'class')).toBe(true)

    const perito = draft({ level: 4, asiChoices: [{ kind: 'feat', featId: 'perito' }], featSelections: { perito: { skills: ['athletics', 'stealth', 'arcana'] } } })
    expect(getStepPendingReasons(perito, 'improvements')).toEqual([
      'Aprimoramentos, talento Perito: Atletismo já vem do antecedente Marinheiro — troque por outra perícia ou ferramenta',
    ])
  })

  it('ficha antiga com a perícia repetida carrega com a escolha no lugar e fica pendente', () => {
    const old = sanitizeImportedDraft(JSON.parse(JSON.stringify(draft({
      class: 'fighter',
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['athletics', 'perception'], fightingStyle: 'defense' },
    }))))!
    expect(old.classChoices.skills).toEqual(['athletics', 'perception'])
    expect(getPendingSteps(old).map(p => p.step)).toEqual(['class'])
    expect(getStepPendingReasons(old, 'class')[0]).toBe('Guerreiro: Atletismo já vem do antecedente Marinheiro — troque por outra perícia')
  })

  it('atributos: compra de pontos com sobra', () => {
    const d = draft({ abilityMethod: 'point-buy', abilityScores: { STR: 8, DEX: 8, CON: 8, INT: 8, WIS: 8, CHA: 8 } })
    expect(getStepPendingReasons(d, 'abilities')).toEqual(['Ainda sobram 27 pontos da compra (são 27)'])
  })

  it('aprimoramentos: espaço vazio e meio-talento sem atributo', () => {
    const d = draft({ level: 4 })
    expect(getStepPendingReasons(d, 'improvements')).toEqual(['Incremento do 4º nível: escolha +2 em atributos ou um talento'])
    const feat = draft({ level: 4, asiChoices: [{ kind: 'feat', featId: 'atleta' }] })
    expect(getStepPendingReasons(feat, 'improvements')).toEqual(['Incremento do 4º nível: escolha o atributo que ganha +1 do talento Atleta'])
  })

  it('equipamento: ouro sem rolar e escolhas da classe', () => {
    expect(getStepPendingReasons(draft({ equipment: { method: 'wealth', classResolutions: [], rolledGold: null, purchasedItems: [] } }), 'equipment'))
      .toEqual(['Role o ouro inicial'])
    const std = getStepPendingReasons(draft({ equipment: { method: 'standard', classResolutions: [], rolledGold: null, purchasedItems: [] } }), 'equipment')
    expect(std.length).toBeGreaterThan(0)
    expect(std[0]).toMatch(/^Equipamento inicial: escolha entre /)
  })

  it('pré-requisito de multiclasse (Revisão)', () => {
    const d = draft({
      class: 'wizard', level: 3,
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['arcana', 'history'], subclass: 'evocation' },
      abilityScores: { STR: 8, DEX: 12, CON: 10, INT: 15, WIS: 10, CHA: 10 },
      additionalClasses: [entry({ classId: 'fighter', level: 1, classChoices: { ...EMPTY_DRAFT.classChoices, fightingStyle: 'defense' } })],
      multiclass: true,
    })
    expect(getStepPendingReasons(d, 'review')).toEqual([
      'Guerreiro exige FOR 13 ou DES 13 para multiclassar (p. 163) — ajuste os atributos ou as classes',
    ])
  })

  it('etapa completa nunca tem motivo; getPendingSteps segue getMissingSteps', () => {
    for (const step of WIZARD_STEPS) expect(getStepPendingReasons(COMPLETE_DRAFT, step)).toEqual([])
    expect(getPendingSteps(COMPLETE_DRAFT)).toEqual([])
    expect(getPendingSteps(paladin2).map(p => p.step)).toEqual(['class'])
  })

  it('formatPendingHint: primeiro motivo e quantos mais', () => {
    expect(formatPendingHint([])).toBeUndefined()
    expect(formatPendingHint(['a'])).toBe('a')
    expect(formatPendingHint(['a', 'b'])).toBe('a (e mais 1 pendência)')
    expect(formatPendingHint(['a', 'b', 'c'])).toBe('a (e mais 2 pendências)')
  })
})

// ── Cobertura: os motivos espelham isStepComplete ────────────────────────────────

describe('motivos × isStepComplete — truque da raça e da subclasse', () => {
  const drafts = chosenCantripDrafts()

  it('o leque tem as etapas Raça e Classe aprovadas e reprovadas', () => {
    for (const step of ['race', 'class'] as const) {
      expect(drafts.some(d => isStepComplete(d, step)), step).toBe(true)
      expect(drafts.some(d => !isStepComplete(d, step)), step).toBe(true)
    }
  })
})

describe('motivos × isStepComplete — perícia e ferramenta repetidas', () => {
  const drafts = repeatedProficiencyDrafts()

  it('o leque tem as etapas donas da escolha aprovadas e reprovadas', () => {
    for (const step of ['race', 'class', 'improvements', 'background'] as const) {
      expect(drafts.some(d => isStepComplete(d, step)), step).toBe(true)
      expect(drafts.some(d => !isStepComplete(d, step)), step).toBe(true)
    }
  })
})

describe('motivos × isStepComplete — Adepto Marcial', () => {
  const drafts = martialAdeptDrafts()

  it('o leque tem etapa Aprimoramentos e Raça aprovadas e reprovadas', () => {
    for (const step of ['improvements', 'race'] as const) {
      expect(drafts.some(d => isStepComplete(d, step)), step).toBe(true)
      expect(drafts.some(d => !isStepComplete(d, step)), step).toBe(true)
    }
  })
})

describe('motivos × isStepComplete — Iniciado em Magia', () => {
  const drafts = magicInitiateDrafts()

  it('o leque tem etapa Aprimoramentos e Raça aprovadas e reprovadas', () => {
    for (const step of ['improvements', 'race'] as const) {
      expect(drafts.some(d => isStepComplete(d, step)), step).toBe(true)
      expect(drafts.some(d => !isStepComplete(d, step)), step).toBe(true)
    }
  })
})

describe('motivos × isStepComplete — Ancestral Dracônico', () => {
  const sorcerers = draconicAncestorDrafts()

  it('o leque de feiticeiros tem etapa Classe aprovada e reprovada', () => {
    expect(sorcerers.some(d => isStepComplete(d, 'class'))).toBe(true)
    expect(sorcerers.some(d => !isStepComplete(d, 'class'))).toBe(true)
  })
})

describe('motivos × isStepComplete — Guerreiro Totêmico', () => {
  const barbarians = totemWarriorDrafts()

  it('o leque de bárbaros tem etapa Classe aprovada e reprovada', () => {
    expect(barbarians.some(d => isStepComplete(d, 'class'))).toBe(true)
    expect(barbarians.some(d => !isStepComplete(d, 'class'))).toBe(true)
  })

  it('ficha antiga com o totem único: vira o Totem Espiritual e as outras escolhas ficam pendentes', () => {
    // Antes havia um slot só ("Espírito Totêmico", mesmo id) e o texto subia de degrau com o nível.
    const old = sanitizeImportedDraft(JSON.parse(JSON.stringify(draft({
      class: 'barbarian', level: 14,
      classChoices: { ...COMPLETE_DRAFT.classChoices, subclass: 'totem-warrior', progressionChoices: { 'totem-warrior-totem-3': ['bear'] } },
    }))))!
    expect(old.classChoices.progressionChoices).toEqual({ 'totem-warrior-totem-3': ['bear'] })
    expect(isStepComplete(old, 'class')).toBe(false)
    expect(getStepPendingReasons(old, 'class')).toEqual([
      'Bárbaro: escolha mais 1 em Aspecto da Besta (ganho no 6º nível)',
      'Bárbaro: escolha mais 1 em Sintonia Totêmica (ganho no 14º nível)',
    ])
    expect(isStepComplete({ ...old, level: 3 }, 'class')).toBe(true)
  })
})

describe('motivos × isStepComplete — Dádiva do Pacto', () => {
  const warlocks = pactBoonDrafts()

  it('o leque de bruxos tem etapa Classe aprovada e reprovada', () => {
    expect(warlocks.some(d => isStepComplete(d, 'class'))).toBe(true)
    expect(warlocks.some(d => !isStepComplete(d, 'class'))).toBe(true)
  })
})

describe('motivos × isStepComplete (cobertura)', () => {
  const drafts = corpus()

  it('o corpus tem fichas reprovadas e aprovadas em todas as etapas', () => {
    for (const step of WIZARD_STEPS) {
      expect(drafts.some(d => isStepComplete(d, step)), step).toBe(true)
      expect(drafts.some(d => !isStepComplete(d, step)), step).toBe(true)
    }
  })

  it('todo draft que isStepComplete reprova tem ao menos um motivo concreto — e o aprovado, nenhum', () => {
    for (const [i, d] of drafts.entries()) {
      for (const step of WIZARD_STEPS) {
        const reasons = collectStepReasons(d, step)
        const complete = isStepComplete(d, step)
        expect(reasons.length === 0, `draft #${i} (${d.class ?? '-'} ${d.level}) etapa ${step}: ${reasons.join(' | ')}`).toBe(complete)
      }
    }
  })
})

describe('motivos × isStepComplete — bardos com Segredos Mágicos', () => {
  const bards = bardSecretsDrafts()

  it('o leque de bardos tem etapa Magias aprovada e reprovada, e etapa Classe reprovada pelos Segredos', () => {
    expect(bards.some(d => isStepComplete(d, 'spells'))).toBe(true)
    expect(bards.some(d => !isStepComplete(d, 'spells'))).toBe(true)
    expect(bards.some(d => isStepComplete(d, 'class'))).toBe(true)
    expect(bards.filter(d => !isStepComplete(d, 'class'))).toHaveLength(2)
  })

  it('bardo 14 com Segredo truque e magias: falta dita já descontando os Segredos', () => {
    const short = bards.find(d => d.level === 14 && d.spellChoices.cantrips.length === 2 && d.spellChoices.spells.length === 14)!
    expect(getStepPendingReasons(short, 'spells')).toEqual(['Bardo: escolha 1 truque e 1 magia'])
  })
})
