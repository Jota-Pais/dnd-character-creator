import { describe, it, expect } from 'vitest'
import { EMPTY_DRAFT, WIZARD_STEPS, type CharacterDraft } from '../../types/character'
import { COMPLETE_DRAFT } from '../../../../test/fixtures'
import { canPlayDraft, isStepComplete } from '../draftValidation'
import {
  CREATOR_STEPS, CREATOR_STEP_AREAS, CREATOR_STEP_LABELS, getAreaPending, getCreatorMissingSteps, getCreatorPending,
  getCreatorStepPending, getCreatorSteps, getResumeStep, hasSpellChoices, isCreatorStepComplete, isCreatorStepDone, toCreatorStep,
} from '../creatorSteps'
import { ALERT, VARIANT_HUMAN_ALERT, corpus, draft, entry, expertiseCases, monkDruidDraft, paladin2 } from './draftCorpus'
import { clericDruidPreparing, clericPreparing, paladinPreparing } from './preparedCases'
import { clericWithEquipment } from './equipmentCases'

/**
 * Os verbos com que uma tarefa pode começar. A tela mostra a tarefa assim na lista do que falta, e
 * com a inicial minúscula depois de "Falta:" e do nome da etapa: começar por verbo é o que deixa
 * as duas formas certas. Verbo novo entra aqui.
 */
const VERBS = [
  'Ajustar', 'Atribuir', 'Dar', 'Deixar', 'Desmarcar', 'Distribuir', 'Escolher', 'Gastar', 'Preencher',
  'Preparar', 'Redistribuir', 'Reduzir', 'Remover', 'Rolar', 'Tirar', 'Trocar', 'Usar',
]

describe('as etapas do criador', () => {
  it('a ordem nova: nome e nível, classe, raça, antecedente, atributos, perícias, magias, equipamento, revisão', () => {
    expect(CREATOR_STEPS).toEqual(['name', 'class', 'race', 'background', 'abilities', 'proficiencies', 'spells', 'equipment', 'review'])
    expect(CREATOR_STEPS.map(step => CREATOR_STEP_LABELS[step])).toEqual([
      'Nome e nível', 'Classe', 'Raça', 'Antecedente', 'Atributos', 'Perícias e idiomas', 'Magias', 'Equipamento', 'Revisão',
    ])
  })

  it('a etapa guardada na ficha: os Aprimoramentos abrem em Atributos, e a desconhecida no começo', () => {
    expect(toCreatorStep('improvements')).toBe('abilities')
    for (const step of CREATOR_STEPS) expect(toCreatorStep(step)).toBe(step)
    for (const step of WIZARD_STEPS.filter(s => s !== 'improvements')) expect(toCreatorStep(step)).toBe(step)
    expect(toCreatorStep('qualquer')).toBe('name')
  })

  it('toda área do draft manda pendência a alguma etapa', () => {
    const listed = new Set(Object.values(CREATOR_STEP_AREAS).flat())
    expect([...listed].sort()).toEqual([...WIZARD_STEPS].sort())
  })
})

describe('pendências × isStepComplete (cobertura)', () => {
  const drafts = corpus()

  it('cada área fica sem pendência exatamente quando o validador de hoje a aprova', () => {
    for (const [i, d] of drafts.entries()) {
      for (const area of WIZARD_STEPS) {
        const pending = getAreaPending(d, area)
        expect(pending.length === 0, `draft #${i} (${d.class ?? '-'} ${d.level}) área ${area}: ${pending.map(p => p.text).join(' | ')}`)
          .toBe(isStepComplete(d, area))
      }
    }
  })

  it('cada pendência vai a uma etapa que lista a área dela, e nenhuma se perde no caminho', () => {
    for (const [i, d] of drafts.entries()) {
      const fromAreas = new Set<string>()
      for (const area of WIZARD_STEPS) {
        for (const p of getAreaPending(d, area)) {
          expect(CREATOR_STEP_AREAS[p.step], `draft #${i}: "${p.text}" (área ${area})`).toContain(area)
          fromAreas.add(`${p.step}: ${p.text}`)
        }
      }
      expect(new Set(getCreatorPending(d).map(p => `${p.step}: ${p.text}`))).toEqual(fromAreas)
    }
  })

  it('toda tarefa começa por um verbo no infinitivo, sem símbolo nem ponto final', () => {
    const texts = new Set(drafts.flatMap(d => WIZARD_STEPS.flatMap(area => getAreaPending(d, area).map(p => p.text))))
    expect(texts.size).toBeGreaterThan(50)
    for (const text of texts) {
      expect(VERBS, text).toContain(text.split(' ')[0])
      expect(text, text).not.toMatch(/⚠|\.$|\s{2}|\s[:,]/)
    }
  })

  it('sem etapa pendente antes da Revisão, a ficha joga (como canPlayDraft)', () => {
    for (const [i, d] of drafts.entries()) {
      expect(getCreatorMissingSteps(d).length === 0, `draft #${i}`).toBe(canPlayDraft(d))
    }
  })

  it('a pendência de Magias sempre tem uma escolha de magia que mostra a etapa', () => {
    const withSpells = drafts.filter(d => getCreatorStepPending(d, 'spells').length > 0)
    expect(withSpells.length).toBeGreaterThan(0)
    for (const d of withSpells) expect(hasSpellChoices(d)).toBe(true)
  })
})

describe('o que falta em cada etapa', () => {
  it('ficha em branco: o primeiro passo de cada etapa, e nada em Perícias antes da classe', () => {
    expect(getCreatorPending(structuredClone(EMPTY_DRAFT))).toEqual([
      { step: 'name', text: 'Dar um nome ao personagem' },
      { step: 'class', text: 'Escolher a classe' },
      { step: 'race', text: 'Escolher a raça' },
      { step: 'background', text: 'Escolher o antecedente' },
      { step: 'abilities', text: 'Distribuir 6 valores do arranjo padrão' },
      { step: 'equipment', text: 'Escolher a classe, de onde vem o equipamento inicial' },
    ])
    expect(getCreatorPending(COMPLETE_DRAFT)).toEqual([])
  })

  it('a raça escolhe atributos em Atributos e perícias e idiomas em Perícias; o "mais" só com alguma escolhida', () => {
    const halfElf = draft({ race: 'half-elf', raceChoices: {} })
    expect(getCreatorStepPending(halfElf, 'race')).toEqual([])
    expect(getCreatorStepPending(halfElf, 'abilities')).toEqual(['Escolher 2 atributos para o bônus de +1 da raça Meio-Elfo'])
    expect(getCreatorStepPending(halfElf, 'proficiencies')).toEqual([
      'Escolher 2 perícias da raça Meio-Elfo',
      'Escolher 1 idioma da raça Meio-Elfo',
    ])
    const partial = draft({ race: 'half-elf', raceChoices: { abilityBonuses: ['STR'], skills: ['insight'], languages: ['dwarvish'] } })
    expect(getCreatorStepPending(partial, 'abilities')).toEqual(['Escolher mais 1 atributo para o bônus de +1 da raça Meio-Elfo'])
    expect(getCreatorStepPending(partial, 'proficiencies')).toEqual(['Escolher mais 1 perícia da raça Meio-Elfo'])
    expect(getCreatorStepPending(draft({ race: 'elf' }), 'race')).toEqual(['Escolher a sub-raça de Elfo'])
  })

  it('o truque da raça e o da subclasse vão a Magias', () => {
    const highElf = draft({ race: 'elf', subrace: 'high-elf', raceChoices: {} })
    expect(getCreatorStepPending(highElf, 'spells')).toEqual(['Escolher o truque da raça Alto Elfo'])
    expect(getCreatorStepPending(highElf, 'proficiencies')).toEqual(['Escolher 1 idioma da raça Alto Elfo'])
    const nature = draft({
      class: 'cleric',
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['insight', 'medicine'], subclass: 'nature-domain' },
    })
    expect(getCreatorStepPending(nature, 'spells')).toContain('Escolher o truque da classe Clérigo (Domínio da Natureza)')
    expect(getCreatorStepPending(nature, 'proficiencies')).toEqual(['Escolher 1 perícia da classe Clérigo (Domínio da Natureza)'])
  })

  it('o talento fica em Atributos; as perícias dele, em Perícias; as magias dele, em Magias', () => {
    const perito = draft({
      race: 'human', subrace: 'variant-human',
      raceChoices: { abilityBonuses: ['STR', 'CON'], skills: ['insight'], languages: ['elvish'], feat: 'perito' },
      featSelections: { perito: { skills: ['stealth'] } },
    })
    expect(getCreatorStepPending(perito, 'race')).toEqual([])
    expect(getCreatorStepPending(perito, 'abilities')).toEqual([])
    expect(getCreatorStepPending(perito, 'proficiencies')).toEqual(['Escolher mais 2 perícias ou ferramentas do talento Perito'])

    const variant = draft({ race: 'human', subrace: 'variant-human', raceChoices: {} })
    expect(getCreatorStepPending(variant, 'abilities')).toEqual([
      'Escolher 2 atributos para o bônus de +1 da raça Humano (Variante)',
      'Escolher o talento da raça Humano (Variante)',
    ])
    // A raça base e a Variante pedem um idioma cada, e um só basta para as duas: a tarefa entra uma vez.
    expect(getCreatorStepPending(variant, 'proficiencies')).toEqual([
      'Escolher 1 perícia da raça Humano (Variante)',
      'Escolher 1 idioma da raça Humano (Variante)',
    ])

    const initiate = (selections: CharacterDraft['featSelections'][string]) =>
      draft({ level: 4, asiChoices: [{ kind: 'feat', featId: 'iniciado-em-magia' }], featSelections: { 'iniciado-em-magia': selections } })
    expect(getCreatorStepPending(initiate({}), 'abilities')).toEqual([])
    expect(getCreatorStepPending(initiate({}), 'spells')).toEqual(['Escolher a classe das magias do talento Iniciado em Magia'])
    expect(getCreatorStepPending(initiate({ spellClass: 'wizard', cantrips: ['fire-bolt'] }), 'spells')).toEqual([
      'Escolher mais 1 truque do talento Iniciado em Magia',
      'Escolher 1 magia de 1º nível do talento Iniciado em Magia',
    ])

    const elemental = draft({ level: 4, asiChoices: [{ kind: 'feat', featId: 'adepto-elemental' }] })
    expect(getCreatorStepPending(elemental, 'abilities')).toEqual(['Escolher o tipo de dano do talento Adepto Elemental'])
  })

  it('o mesmo talento na raça e num Incremento: o espaço repetido trava, e as escolhas dele entram uma vez', () => {
    const twice = draft({
      ...VARIANT_HUMAN_ALERT,
      raceChoices: { ...VARIANT_HUMAN_ALERT.raceChoices, feat: 'perito' },
      level: 4, asiChoices: [{ kind: 'feat', featId: 'perito' }],
    })
    expect(getCreatorStepPending(twice, 'abilities')).toEqual([
      'Trocar o talento Perito no Incremento do 4º nível: ele já está na ficha, e cada talento só se escolhe uma vez (p. 167)',
    ])
    expect(getCreatorStepPending(twice, 'proficiencies')).toEqual(['Escolher 3 perícias ou ferramentas do talento Perito'])
    expect(getCreatorStepPending(draft({ level: 8, asiChoices: [ALERT, ALERT] }), 'abilities')).toEqual([
      'Trocar o talento Alerta no Incremento do 8º nível: ele já está na ficha, e cada talento só se escolhe uma vez (p. 167)',
    ])
  })

  it('perícia repetida: a tarefa diz o que trocar, de onde já vem e qual escolha troca', () => {
    const fighter = draft({
      class: 'fighter',
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['athletics', 'perception'], fightingStyle: 'defense' },
    })
    expect(getCreatorStepPending(fighter, 'class')).toEqual([])
    expect(getCreatorStepPending(fighter, 'proficiencies')).toEqual([
      'Trocar Atletismo, que já vem do antecedente Marinheiro, por outra perícia da classe Guerreiro',
      'Trocar Percepção, que já vem do antecedente Marinheiro, por outra perícia da classe Guerreiro',
    ])
    const entertainer = draft({
      class: 'bard',
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['arcana', 'history', 'insight'], tools: ['lute', 'flute', 'drum'] },
      background: 'entertainer', backgroundChoices: { tools: ['lute'] },
    })
    expect(getCreatorStepPending(entertainer, 'background')).toEqual([])
    expect(getCreatorStepPending(entertainer, 'proficiencies'))
      .toContain('Trocar Alaúde, que já vem da classe Bardo, por outro instrumento do antecedente Artista')
  })

  it('classe: Estilo de Luta, subclasse e escolhas de progressão, com o nível em que chegam', () => {
    expect(getCreatorStepPending(paladin2, 'class')).toEqual(['Escolher o Estilo de Luta do Paladino (ganho no 2º nível)'])
    expect(getCreatorStepPending(draft({ level: 3 }), 'class')).toEqual(['Escolher o Caminho Primordial do Bárbaro (ganho no 3º nível)'])
    const wizard = draft({ class: 'wizard', level: 2, classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['arcana', 'history'] } })
    expect(getCreatorStepPending(wizard, 'class')).toEqual(['Escolher a Tradição Arcana do Mago (ganho no 2º nível)'])
    // O nome que já diz a classe não a repete ("o Colégio de Bardo", não "do Colégio de Bardo do Bardo").
    const bard = draft({ class: 'bard', level: 3, classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['arcana', 'history', 'insight'], tools: ['lute', 'flute', 'drum'], expertiseItems: ['arcana', 'history'] } })
    expect(getCreatorStepPending(bard, 'class')).toEqual(['Escolher o Colégio de Bardo (ganho no 3º nível)'])
    const sorcerer = draft({
      class: 'sorcerer', level: 3,
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['arcana', 'insight'], subclass: 'draconic-bloodline', progressionChoices: { 'draconic-ancestor-1': ['red'] } },
    })
    expect(getCreatorStepPending(sorcerer, 'class')).toEqual(['Escolher 2 opções de Metamágica do Feiticeiro (ganho no 3º nível)'])
    const warlock = draft({
      class: 'warlock', level: 2,
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['arcana', 'deception'], subclass: 'fiend' },
    })
    expect(getCreatorStepPending(warlock, 'class')).toEqual(['Escolher 2 opções em Invocações Místicas do Bruxo (ganho no 2º nível)'])
  })

  it('classe da multiclasse: as perícias e o instrumento dela vão a Perícias', () => {
    const bard = (tools: string[]) => draft({
      class: 'barbarian', level: 2,
      abilityScores: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 13 },
      additionalClasses: [entry({ classId: 'bard', classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['stealth'], tools } })],
      multiclass: true,
    })
    expect(getCreatorStepPending(bard([]), 'class')).toEqual([])
    expect(getCreatorStepPending(bard([]), 'proficiencies')).toEqual(['Escolher 1 instrumento musical da classe Bardo'])
    expect(getCreatorStepPending(bard(['lute']), 'proficiencies')).toEqual([])
  })

  it('antecedente: a ferramenta e os idiomas em Perícias, os itens em Equipamento', () => {
    const soldier = draft({ background: 'soldier', backgroundChoices: {} })
    expect(getCreatorStepPending(soldier, 'background')).toEqual([])
    expect(getCreatorStepPending(soldier, 'proficiencies')).toEqual(['Escolher 1 conjunto de jogos do antecedente Soldado'])
    expect(getCreatorStepPending(soldier, 'equipment')).toEqual(['Escolher o item do antecedente Soldado: Dados de Osso ou Baralho'])
    const acolyte = draft({ background: 'acolyte', backgroundChoices: { languages: ['elvish'] } })
    expect(getCreatorStepPending(acolyte, 'proficiencies')).toEqual(['Escolher mais 1 idioma do antecedente Acólito'])
    expect(getCreatorStepPending(acolyte, 'equipment')).toEqual([
      'Escolher o item do antecedente Acólito: Símbolo Sagrado',
      'Escolher o item do antecedente Acólito: Livro de Preces ou Conta de Orações',
    ])
  })

  it('magias da classe: truques e magias em tarefas separadas', () => {
    const ek = draft({
      class: 'fighter', level: 3,
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['acrobatics', 'history'], fightingStyle: 'defense', subclass: 'eldritch-knight' },
    })
    expect(getCreatorStepPending(ek, 'spells')).toEqual([
      'Escolher 2 truques da classe Guerreiro (Cavaleiro Arcano)',
      'Escolher 3 magias da classe Guerreiro (Cavaleiro Arcano)',
    ])
    const partial = { ...ek, spellChoices: { cantrips: ['fire-bolt', 'light'], spells: ['shield', 'magic-missile'] } }
    expect(getCreatorStepPending(partial, 'spells')).toEqual(['Escolher mais 1 magia da classe Guerreiro (Cavaleiro Arcano)'])
    const cleric = draft({ class: 'cleric', classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['insight', 'medicine'], subclass: 'life-domain' } })
    expect(getCreatorStepPending(cleric, 'spells')).toEqual([
      'Escolher 3 truques da classe Clérigo',
      'Preparar 1 magia da classe Clérigo: modificador de Sabedoria (+0) + nível de clérigo (1) = 1',
    ])
  })

  it('as preparadas: o número do livro, com a conta, cada classe da multiclasse à parte (decisão de 2026-12-10)', () => {
    // O exemplo do livro (p. 65): clérigo 3 com Sabedoria 16 prepara 6.
    expect(getCreatorStepPending(clericPreparing(3, 5), 'spells')).toEqual([
      'Preparar mais 1 magia da classe Clérigo: modificador de Sabedoria (+3) + nível de clérigo (3) = 6',
    ])
    expect(getCreatorStepPending(clericPreparing(3, 6), 'spells')).toEqual([])
    // Clérigo 3 / druida 2: o clérigo prepara 6 e o druida 5, cada um pelo nível nele (p. 166).
    expect(getCreatorStepPending(clericDruidPreparing(6, 3), 'spells')).toEqual([
      'Preparar mais 2 magias da classe Druida: modificador de Sabedoria (+3) + nível de druida (2) = 5',
    ])
    // O paladino prepara a metade do nível, para baixo (p. 110): o 5º com Carisma 14 prepara 4.
    expect(getCreatorStepPending(paladinPreparing(5, 3), 'spells')).toEqual([
      'Preparar mais 1 magia da classe Paladino: modificador de Carisma (+2) + metade do nível de paladino, para baixo (2) = 4',
    ])
  })

  it('o truque da raça e o da subclasse fora da lista: a escolha fica, e a etapa Magias pede a troca', () => {
    const highElf = draft({ race: 'elf', subrace: 'high-elf', raceChoices: { languages: ['dwarvish'], cantrip: 'sacred-flame' } })
    expect(getCreatorStepPending(highElf, 'spells')).toEqual([
      'Trocar Chama Sagrada da raça Alto Elfo: só valem os truques da lista de magias de mago',
    ])
    const nature = (cantrip: string) => draft({
      class: 'cleric',
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['insight', 'medicine'], subclass: 'nature-domain', subclassExtras: { skills: ['nature'], cantrip } },
      spellChoices: { cantrips: ['guidance', 'light', 'thaumaturgy'], spells: ['bless'] },
    })
    expect(getCreatorStepPending(nature('fire-bolt'), 'spells')).toEqual([
      'Trocar Raio de Fogo da classe Clérigo (Domínio da Natureza): só valem os truques da lista de magias de druida',
    ])
    expect(getCreatorStepPending(nature('druidcraft'), 'spells')).toEqual([])
  })

  it('o equipamento "se for proficiente" sem a proficiência: a escolha fica, e a etapa pede a troca (p. 64)', () => {
    const life = clericWithEquipment({ subclass: 'life-domain', weapon: 1 })
    expect(getCreatorStepPending(life, 'equipment')).toEqual([
      'Trocar “Martelo de Guerra”: Martelo de Guerra pede proficiência com armas marciais ou com essa arma ("se for proficiente", p. 64)',
    ])
    expect(getCreatorStepPending(clericWithEquipment({ subclass: 'war-domain', weapon: 1 }), 'equipment')).toEqual([])
  })

  it('atributos, aprimoramentos e equipamento', () => {
    expect(getCreatorStepPending(draft({ abilityMethod: 'point-buy', abilityScores: { STR: 8, DEX: 8, CON: 8, INT: 8, WIS: 8, CHA: 8 } }), 'abilities'))
      .toEqual(['Gastar os 27 pontos que sobram da compra (são 27)'])
    expect(getCreatorStepPending(draft({ abilityScores: { STR: 15, DEX: null, CON: 13, INT: 12, WIS: null, CHA: 8 } }), 'abilities'))
      .toEqual(['Distribuir 2 valores do arranjo padrão'])
    // Os seis com valor e sem método: a etapa só fecha com o método, como no `isStepComplete`.
    const unknownMethod = draft({ abilityMethod: null, abilityScores: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 } })
    expect(getCreatorStepPending(unknownMethod, 'abilities')).toEqual(['Escolher como gerar os atributos'])
    expect(getCreatorStepPending({ ...unknownMethod, abilityMethod: 'standard-array' }, 'abilities')).toEqual([])
    expect(getCreatorStepPending(draft({ abilityMethod: 'roll', abilityScores: { ...EMPTY_DRAFT.abilityScores } }), 'abilities'))
      .toEqual(['Rolar os seis valores dos atributos'])
    expect(getCreatorStepPending(draft({ level: 4 }), 'abilities')).toEqual(['Escolher +2 em atributos ou um talento no Incremento do 4º nível'])
    expect(getCreatorStepPending(draft({ level: 4, asiChoices: [{ kind: 'feat', featId: 'atleta' }] }), 'abilities'))
      .toEqual(['Escolher o atributo que ganha +1 do talento Atleta no Incremento do 4º nível'])
    expect(getCreatorStepPending(draft({ equipment: { method: 'wealth', classResolutions: [], rolledGold: null, purchasedItems: [] } }), 'equipment'))
      .toEqual(['Rolar o ouro inicial'])
    const standard = getCreatorStepPending(draft({ equipment: { method: 'standard', classResolutions: [], rolledGold: null, purchasedItems: [] } }), 'equipment')
    expect(standard.length).toBeGreaterThan(0)
    expect(standard[0]).toMatch(/^Escolher entre “.+” e “.+”$/)
    // A escolha de uma opção só não pede "entre": falta o que vem dentro dela.
    for (const text of standard) expect(text).not.toMatch(/^Escolher entre “[^”]+”$/)
  })

  it('equipamento sem método: o inicial já vem marcado, e o que falta são as escolhas dele', () => {
    const none = { method: null, classResolutions: [], rolledGold: null, purchasedItems: [] }
    const fighter = draft({ class: 'fighter', equipment: none })
    expect(getCreatorStepPending(fighter, 'equipment')).toEqual([
      'Escolher entre “Cota de Malha” e “Couro + Arco Longo + Flechas (20)”',
      'Escolher entre “Qualquer arma marcial + Escudo” e “2 armas marciais quaisquer”',
      'Escolher entre “Besta Leve + Virotes (20)” e “2× Machadinha”',
      'Escolher entre “Pacote de Aventureiro” e “Pacote de Explorador”',
    ])
    // As escolhas feitas e sem o método gravado: a etapa só fecha com ele, como no `isStepComplete`.
    const resolved = [{ optionIndex: 0, pickedIds: [] }, { optionIndex: 1, pickedIds: ['longsword', 'rapier'] }, { optionIndex: 1, pickedIds: [] }, { optionIndex: 0, pickedIds: [] }]
    const unsaved = draft({ class: 'fighter', equipment: { ...none, classResolutions: resolved } })
    expect(getCreatorStepPending(unsaved, 'equipment')).toEqual(['Escolher entre o equipamento da classe e o ouro inicial'])
    expect(getCreatorStepPending({ ...unsaved, equipment: { ...unsaved.equipment, method: 'standard' } }, 'equipment')).toEqual([])
    expect(getCreatorStepPending(draft({ class: null, equipment: none }), 'equipment')).toEqual(['Escolher a classe, de onde vem o equipamento inicial'])
  })

  it('a Especialização que sobra ou deixou de valer pede a troca, com o motivo', () => {
    const cases = expertiseCases()
    const pending = (d: CharacterDraft) => getCreatorStepPending(d, 'proficiencies')
    expect(pending(cases.rogue)).toEqual([])
    expect(pending(cases.rogueMissing)).toEqual(['Escolher mais 1 perícia para a Especialização da classe Ladino (bônus dobrado)'])
    expect(pending(cases.rogueExcess)).toEqual(['Desmarcar 2 perícias da Especialização da classe Ladino: no 1º nível da classe, ela dá 2'])
    expect(pending(cases.bardTooEarly)).toEqual(['Desmarcar 2 perícias da Aptidão da classe Bardo: ela só vem no 3º nível da classe'])
    expect(pending(cases.barbarianWithExpertise))
      .toEqual(['Desmarcar 1 perícia da Especialização da classe Bárbaro: a classe não tem essa característica'])
    expect(pending(cases.rogueNotProficient))
      .toEqual(['Trocar Arcanismo na Especialização da classe Ladino: você não tem proficiência em Arcanismo'])
    expect(pending(cases.clericRogueDoubled)).toEqual([
      'Trocar Arcanismo na Especialização da classe Ladino: a classe Clérigo (Domínio do Conhecimento) já dobra o bônus de Arcanismo, e ele só dobra uma vez (p. 175)',
    ])
    expect(pending(cases.bardRogueDoubled)).toEqual([
      'Trocar Acrobacia na Especialização da classe Ladino: a classe Bardo já dobra o bônus de Acrobacia, e ele só dobra uma vez (p. 175)',
    ])
    expect(pending(cases.rogueNotEligible))
      .toEqual(['Trocar Alaúde na Especialização da classe Ladino: ela vale para perícias e para as ferramentas de ladrão'])
    expect(pending(cases.bardThievesTools)).toEqual(['Trocar Ferramentas de Ladrão na Aptidão da classe Bardo: ela é só de perícias'])
  })

  it('o monge escolhe ferramenta de artesão ou instrumento musical (p. 103)', () => {
    expect(getCreatorStepPending(monkDruidDraft([], 'sailor'), 'proficiencies'))
      .toEqual(['Escolher 1 ferramenta de artesão ou instrumento musical da classe Monge'])
    expect(getCreatorStepPending(monkDruidDraft(['lute'], 'sailor'), 'proficiencies')).toEqual([])
    expect(getCreatorStepPending(monkDruidDraft(['herbalism-kit'], 'sailor'), 'proficiencies'))
      .toEqual(['Trocar Kit de Herbalismo da classe Monge: só valem ferramentas de artesão ou instrumentos musicais'])
  })

  it('o pré-requisito de multiclasse fica na Revisão e não segura o jogo', () => {
    const d = draft({
      class: 'wizard', level: 3,
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['arcana', 'history'], subclass: 'evocation' },
      spellChoices: { cantrips: ['fire-bolt', 'light', 'mage-hand'], spells: ['sleep', 'shield', 'magic-missile', 'burning-hands', 'fog-cloud', 'charm-person', 'detect-magic', 'identify'] },
      abilityScores: { STR: 8, DEX: 12, CON: 10, INT: 15, WIS: 10, CHA: 10 },
      additionalClasses: [entry({ classId: 'fighter', level: 1, classChoices: { ...EMPTY_DRAFT.classChoices, fightingStyle: 'defense' } })],
      multiclass: true,
    })
    expect(getCreatorStepPending(d, 'review')).toEqual([
      'Ajustar os atributos ou as classes: Guerreiro exige FOR 13 ou DES 13 para multiclassar (p. 163)',
    ])
    expect(getCreatorMissingSteps(d)).not.toContain('review')
  })
})

describe('etapas que a ficha mostra e etapas feitas', () => {
  it('Magias só aparece com algo a escolher nela', () => {
    expect(getCreatorSteps(COMPLETE_DRAFT)).not.toContain('spells')
    expect(getCreatorSteps(draft({ class: 'paladin' }))).not.toContain('spells')
    expect(getCreatorSteps(paladin2)).toContain('spells')
    expect(getCreatorSteps(draft({ class: 'wizard' }))).toContain('spells')
    expect(getCreatorSteps(draft({ race: 'elf', subrace: 'high-elf', raceChoices: {} }))).toContain('spells')
    expect(getCreatorSteps(draft({ level: 4, asiChoices: [{ kind: 'feat', featId: 'iniciado-em-magia' }] }))).toContain('spells')
    expect(getCreatorSteps(COMPLETE_DRAFT)).toEqual(CREATOR_STEPS.filter(step => step !== 'spells'))
  })

  it('a etapa sem pendência só está feita com o que ela precisa já escolhido', () => {
    const empty = structuredClone(EMPTY_DRAFT)
    expect(isCreatorStepComplete(empty, 'proficiencies')).toBe(true)
    expect(isCreatorStepDone(empty, 'proficiencies')).toBe(false)
    expect(isCreatorStepDone({ ...empty, class: 'fighter' }, 'proficiencies')).toBe(false)
    expect(isCreatorStepDone(empty, 'name')).toBe(false)
    expect(getCreatorMissingSteps(empty)).toEqual(['name', 'class', 'race', 'background', 'abilities', 'equipment'])
    for (const step of getCreatorSteps(COMPLETE_DRAFT)) expect(isCreatorStepDone(COMPLETE_DRAFT, step), step).toBe(true)
  })

  it('a ficha que chega de fora abre na primeira etapa com pendência, na ordem do criador, ou na Revisão', () => {
    expect(getResumeStep(structuredClone(EMPTY_DRAFT))).toBe('name')
    // Com o nome, a Classe vem antes da Raça: na ordem antiga, a ficha abriria na Raça.
    expect(getResumeStep({ ...structuredClone(EMPTY_DRAFT), name: 'Borin' })).toBe('class')
    expect(getResumeStep({ ...structuredClone(COMPLETE_DRAFT), background: null })).toBe('background')
    expect(getResumeStep({ ...structuredClone(COMPLETE_DRAFT), abilityMethod: null })).toBe('abilities')
    // As perícias da classe moram na etapa Perícias, ferramentas e idiomas, não na Classe.
    expect(getResumeStep({ ...structuredClone(COMPLETE_DRAFT), classChoices: { ...COMPLETE_DRAFT.classChoices, skills: [] } }))
      .toBe('proficiencies')
    expect(getResumeStep({ ...structuredClone(COMPLETE_DRAFT), equipment: { ...COMPLETE_DRAFT.equipment, method: null } })).toBe('equipment')
    expect(getResumeStep(COMPLETE_DRAFT)).toBe('review')
  })
})
