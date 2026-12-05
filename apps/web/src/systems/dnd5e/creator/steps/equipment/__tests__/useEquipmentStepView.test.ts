import { describe, it, expect } from 'vitest'
import { sequenceRoller } from '@rpg/rules/core/dice'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import type { EquipmentDraft } from '@rpg/rules/systems/dnd5e/types/equipment'
import { CLASSES } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { getCreatorStepPending } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { requiredPicks } from '../classChoices'
import { getEquipmentStepView } from '../useEquipmentStepView'
import { describeWealthRoll, readDiceSum, rollWealth } from '../wealth'

const draftOf = (patch: Partial<CharacterDraft> = {}): CharacterDraft => ({ ...structuredClone(EMPTY_DRAFT), ...patch })
const equipmentOf = (patch: Partial<EquipmentDraft> = {}): EquipmentDraft => ({ ...structuredClone(EMPTY_DRAFT.equipment), ...patch })
const scores = { STR: 15, DEX: 14, CON: 13, INT: 8, WIS: 12, CHA: 10 }

/** O guerreiro humano soldado, com os seis valores (a Ajuda faz a conta com eles). */
const fighter = (patch: Partial<CharacterDraft> = {}) =>
  draftOf({ class: 'fighter', race: 'human', background: 'soldier', abilityMethod: 'standard-array', abilityScores: scores, ...patch })
/** As quatro escolhas do guerreiro resolvidas: a cota de malha, a espada longa com o escudo, a besta e o pacote. */
const fighterResolved = [
  { optionIndex: 0, pickedIds: [] },
  { optionIndex: 0, pickedIds: ['longsword'] },
  { optionIndex: 0, pickedIds: [] },
  { optionIndex: 0, pickedIds: [] },
]

/** A escolha sem opção marcada, como a do criador antigo. */
const OPEN = { optionIndex: -1, pickedIds: [] }

const view = (draft: CharacterDraft, help = false) => getEquipmentStepView(draft, help)
const choice = (draft: CharacterDraft, index: number, help = false) => view(draft, help).classChoices[index]

describe('a etapa Equipamento: o que a tela mostra', () => {
  it('sem a classe: o caminho até ela, e o item do antecedente, que não depende dela', () => {
    const draft = draftOf({ background: 'soldier' })
    const result = view(draft)
    expect(result.missing).toBe(true)
    expect(result.firstPending).toBe('class')
    expect(result.backgroundChoices.map(item => item.title)).toEqual(['Dados de Osso ou Baralho (Soldado)'])
    expect(getCreatorStepPending(draft, 'equipment')).toEqual([
      'Escolher a classe, de onde vem o equipamento inicial',
      'Escolher o item do antecedente Soldado: Dados de Osso ou Baralho',
    ])
  })

  it('sem método na ficha, o equipamento inicial vem marcado', () => {
    const result = view(fighter())
    expect(result.method).toBe('standard')
    expect(result.methodSaved).toBe(false)
    expect(result.methods.map(method => [method.name, method.checked])).toEqual([['Equipamento inicial', true], ['Comprar com ouro', false]])
    expect(result.methodLine).toBe('O da classe, com uma opção em cada escolha, e o do antecedente (PHB p. 145).')
    expect(result.wealth).toBeNull()
  })

  it('o que já vem: o fixo da classe, o do antecedente sem o item à escolha e o dinheiro', () => {
    expect(view(draftOf({ class: 'cleric', background: 'acolyte' })).had).toEqual([
      { label: 'Da classe', value: 'Escudo' },
      { label: 'Do antecedente', value: '5× Bastão de Incenso; Vestimentas; Roupas Comuns' },
      { label: 'Dinheiro', value: '15 po (Acólito)' },
    ])
    // Na compra, o da classe sai: o ouro o troca (PHB p. 145).
    expect(view(draftOf({ class: 'cleric', background: 'acolyte', equipment: equipmentOf({ method: 'wealth' }) })).had.map(item => item.label))
      .toEqual(['Do antecedente', 'Dinheiro'])
  })

  it('as escolhas do guerreiro, com o nome que o motor dá às opções e o que cada uma dá', () => {
    const draft = fighter()
    const choices = view(draft).classChoices
    expect(choices.map(item => item.title)).toEqual(['Escolha 1 de 4', 'Escolha 2 de 4', 'Escolha 3 de 4', 'Escolha 4 de 4'])
    expect(choices.map(item => item.options?.map(option => option.name))).toEqual([
      ['Cota de Malha', 'Couro + Arco Longo + Flechas (20)'],
      ['Qualquer arma marcial + Escudo', '2 armas marciais quaisquer'],
      ['Besta Leve + Virotes (20)', '2× Machadinha'],
      ['Pacote de Aventureiro', 'Pacote de Explorador'],
    ])
    // A pendência do motor cita as opções pelo mesmo nome.
    expect(getCreatorStepPending(draft, 'equipment')[1]).toBe('Escolher entre “Qualquer arma marcial + Escudo” e “2 armas marciais quaisquer”')
    expect(choices[0].options?.map(option => option.details)).toEqual([
      // A opção de um item só já tem o nome dele: a linha diz só o que ele é.
      ['CA 16 · Força 13, desv. em Furtividade'],
      ['Couro: CA 11 + Des', 'Arco Longo: 1d8 perfurante · munição (45/180 m), pesada, duas mãos'],
    ])
    expect(choices[3].options?.[1].details[0]).toMatch(/^Mochila, Saco de Dormir/)
    expect(choices.every(item => item.picker === null && item.missing === 'option')).toBe(true)
  })

  it('a arma à escolha com o escudo: as de uma mão primeiro, e a nota nas de duas mãos', () => {
    const picker = choice(fighter({ equipment: equipmentOf({ classResolutions: [{ optionIndex: 0, pickedIds: [] }, { optionIndex: 0, pickedIds: [] }] }) }), 1).picker!
    expect(picker.title).toBe('Arma marcial')
    expect(picker.kind).toBe('radio')
    expect(picker.note).toBe('Com o escudo, as de uma mão vêm primeiro: a de duas mãos pede as duas para atacar (PHB p. 149).')
    const firstTwoHanded = picker.items.findIndex(item => item.warning)
    expect(firstTwoHanded).toBeGreaterThan(0)
    expect(picker.items.slice(firstTwoHanded).every(item => item.warning === 'Não dá para atacar com ela usando o escudo.')).toBe(true)
    expect(picker.items.find(item => item.name === 'Espada Grande')?.warning).toBe('Não dá para atacar com ela usando o escudo.')
    expect(picker.items.find(item => item.name === 'Espada Longa')).toMatchObject({ line: '1d8 cortante · versátil (1d10)', warning: undefined })
  })

  it('as duas armas sem o escudo: a escolha de caixa, na ordem dos dados e sem aviso', () => {
    const picker = choice(fighter({ equipment: equipmentOf({ classResolutions: [OPEN, { optionIndex: 1, pickedIds: ['longsword'] }] }) }), 1).picker!
    expect(picker).toMatchObject({
      title: '2 armas marciais',
      kind: 'checkbox',
      counter: { chosen: 1, total: 2 },
      limitReason: 'Já são 2: desmarque uma para trocar.',
      note: undefined,
      chosen: ['longsword'],
    })
    expect(picker.items.some(item => item.warning)).toBe(false)
  })

  it('a escolha completa fecha com o escolhido: a opção com o que se escolheu dentro dela', () => {
    const choices = view(fighter({ equipment: equipmentOf({ method: 'standard', classResolutions: fighterResolved }) })).classChoices
    expect(choices.map(item => item.summary)).toEqual(['Cota de Malha', 'Espada Longa + Escudo', 'Besta Leve + Virotes (20)', 'Pacote de Aventureiro'])
    expect(choices.map(item => item.counter)).toEqual([
      { chosen: 1, total: 1 }, { chosen: 2, total: 2 }, { chosen: 1, total: 1 }, { chosen: 1, total: 1 },
    ])
    expect(choices.every(item => item.missing === null)).toBe(true)
  })

  it('o clérigo: o que não tem proficiência diz, e o símbolo sagrado é a escolha de uma opção só', () => {
    const choices = view(draftOf({ class: 'cleric', background: 'acolyte' })).classChoices
    expect(choices[0].options?.[1].details).toEqual(['1d8 concussão · versátil (1d10) · sem proficiência'])
    expect(choices[1].options?.[2].details).toEqual(['CA 16 · Força 13, desv. em Furtividade · sem proficiência'])
    const symbol = choices[4]
    expect(symbol).toMatchObject({ title: 'Escolha 5 de 5', options: null, optionIndex: 0, counter: { chosen: 0, total: 1 }, summary: undefined, missing: 'pick' })
    expect(symbol.picker).toMatchObject({ title: 'Símbolo Sagrado', kind: 'radio', layout: 'picks' })
  })

  it('o instrumento à escolha diz o que é usá-lo sem proficiência (PHB p. 156)', () => {
    const draft = draftOf({ class: 'bard', background: 'entertainer', equipment: equipmentOf({ classResolutions: [OPEN, OPEN, { optionIndex: 1, pickedIds: [] }] }) })
    const picker = choice(draft, 2).picker!
    expect(picker.title).toBe('Instrumento musical')
    expect(picker.items[0].meta).toBe('sem proficiência')
    // O instrumento do bardo continua sendo foco de conjuração (p. 53).
    expect(picker.note).toBe(
      'Sem proficiência, você pode usar, mas não soma o bônus de proficiência nos testes com ele; continua servindo de foco de conjuração (PHB p. 156).',
    )
  })

  it('a Ajuda: a CA de cada opção da escolha que mexe nela e o ataque de cada arma, com os números do motor', () => {
    const choices = view(fighter(), true).classChoices
    expect(choices[0].options?.map(option => option.help)).toEqual([
      ['CA 16 (Cota de Malha)'],
      ['CA 13: 11 (Couro) + 2 (DES)', 'Arco Longo: +4 para acertar, 1d8+2 perfurante'],
    ])
    expect(choices[2].options?.[1].help).toEqual(['Machadinha: +5 para acertar, 1d6+3 cortante'])
    // A CA da opção conta com o que já foi escolhido nas outras: a cota de malha e o escudo.
    const withMail = fighter({ equipment: equipmentOf({ classResolutions: [{ optionIndex: 0, pickedIds: [] }] }) })
    expect(choice(withMail, 1, true).options?.[0].help).toEqual(['CA 18: 16 (Cota de Malha) + 2 (Escudo)'])
    const picker = choice(fighter({ equipment: equipmentOf({ classResolutions: [OPEN, { optionIndex: 0, pickedIds: [] }] }) }), 1, true).picker!
    expect(picker.items.find(item => item.name === 'Espada Longa')?.help).toBe('Espada Longa: +5 para acertar, 1d8+3 cortante (1d10+3 a duas mãos)')
  })

  it('a Ajuda desligada não faz conta, e sem os seis valores ela pede os atributos', () => {
    expect(view(fighter()).help).toBeNull()
    expect(view(fighter()).classChoices.flatMap(item => item.options ?? []).every(option => option.help.length === 0)).toBe(true)
    const unscored = view(fighter({ abilityScores: { ...EMPTY_DRAFT.abilityScores } }), true)
    expect(unscored.help).toBe('O livro não sugere equipamento. Distribua os atributos antes, e a Ajuda mostra a CA e o ataque de cada opção.')
    expect(unscored.classChoices.flatMap(item => item.options ?? []).every(option => option.help.length === 0)).toBe(true)
  })

  it('o item à escolha do antecedente, com a ferramenta sem proficiência (os Dados de Osso valem como uma, p. 142)', () => {
    const [item] = view(fighter()).backgroundChoices
    expect(item).toMatchObject({ key: 'background:gaming-set', itemKey: 'gaming-set', title: 'Dados de Osso ou Baralho (Soldado)', chosen: null })
    expect(item.items.map(option => [option.name, option.meta])).toEqual([['Dados de Osso', 'sem proficiência'], ['Baralho de Cartas', 'sem proficiência']])
    const chosen = view(fighter({ backgroundChoices: { items: { 'gaming-set': 'bone-dice' } } })).backgroundChoices[0]
    expect(chosen).toMatchObject({ chosen: 'bone-dice', summary: 'Dados de Osso', counter: { chosen: 1, total: 1 } })
  })

  it('o primeiro item que falta segue a ordem das tarefas do motor, e só existe com tarefa', () => {
    const resolved = equipmentOf({ classResolutions: fighterResolved })
    const cases: [CharacterDraft, string | null][] = [
      [fighter(), 'class:0'],
      [fighter({ equipment: equipmentOf({ classResolutions: [fighterResolved[0]] }) }), 'class:1'],
      [fighter({ equipment: equipmentOf({ classResolutions: [fighterResolved[0], { optionIndex: 1, pickedIds: ['longsword'] }] }) }), 'class:1'],
      [fighter({ equipment: resolved }), 'method'],
      [fighter({ equipment: { ...resolved, method: 'standard' } }), 'background:gaming-set'],
      [fighter({ equipment: { ...resolved, method: 'standard' }, backgroundChoices: { items: { 'gaming-set': 'bone-dice' } } }), null],
      [fighter({ equipment: equipmentOf({ method: 'wealth' }) }), 'gold'],
      [fighter({ equipment: equipmentOf({ method: 'wealth', rolledGold: 120 }) }), 'background:gaming-set'],
      [draftOf({ class: 'wizard', equipment: equipmentOf({ method: 'wealth', rolledGold: 40 }) }), null],
    ]
    for (const [draft, first] of cases) {
      expect(view(draft).firstPending).toBe(first)
      expect(getCreatorStepPending(draft, 'equipment').length > 0).toBe(first !== null)
    }
    expect(getCreatorStepPending(fighter({ equipment: resolved }), 'equipment')[0]).toBe('Escolher entre o equipamento da classe e o ouro inicial')
  })
})

describe('a compra com o ouro inicial', () => {
  it('a linha da tabela da classe e o que sobra depois das compras', () => {
    const monk = view(draftOf({
      class: 'monk',
      equipment: equipmentOf({ method: 'wealth', rolledGold: 12, purchasedItems: [{ itemId: 'dagger', quantity: 2, source: 'purchased' }] }),
    }))
    expect(monk.methodLine).toBe('5d4 po para comprar o seu equipamento, no lugar do da classe; o do antecedente continua (PHB p. 145).')
    expect(monk.classChoices).toEqual([])
    expect(monk.wealth).toMatchObject({ formula: '5d4 po', multiplier: 1, gold: 12, sum: 12, budget: { totalCopper: 1200, spentCopper: 400, remainingCopper: 800 } })
    expect(view(fighter({ equipment: equipmentOf({ method: 'wealth' }) })).wealth).toMatchObject({ formula: '5d4 × 10 po', gold: null, sum: null, budget: null })
    // O ouro que não sai de uma soma da tabela (o arquivo antigo) fica, sem a soma no campo.
    expect(view(fighter({ equipment: equipmentOf({ method: 'wealth', rolledGold: 137 }) })).wealth).toMatchObject({ gold: 137, sum: null })
  })

  it('a soma digitada: vale no intervalo, espera o número que ainda pode chegar lá e recusa o resto', () => {
    const dice = { notation: '5d4', count: 5, sides: 4 }
    expect(readDiceSum('12', dice)).toEqual({ value: 12 })
    expect(readDiceSum(' 5 ', dice)).toEqual({ value: 5 })
    expect(readDiceSum('', dice)).toEqual({ empty: true })
    expect(readDiceSum('1', dice)).toEqual({ wait: true })
    expect(readDiceSum('2', dice)).toEqual({ wait: true })
    expect(readDiceSum('3', dice)).toEqual({ error: 'A soma de 5d4 vai de 5 a 20.' })
    expect(readDiceSum('25', dice)).toEqual({ error: 'A soma de 5d4 vai de 5 a 20.' })
    expect(readDiceSum('-5', dice)).toEqual({ error: 'A soma de 5d4 vai de 5 a 20.' })
    expect(readDiceSum('1,5', dice)).toEqual({ error: 'A soma de 5d4 vai de 5 a 20.' })
    // Nos 2d4, nenhum número de dois algarismos chega lá: o "1" já é erro.
    expect(readDiceSum('1', { notation: '2d4', count: 2, sides: 4 })).toEqual({ error: 'A soma de 2d4 vai de 2 a 8.' })
  })

  it('o sorteio do app, com os dados do motor, diz as faces', () => {
    expect(rollWealth('5d4', sequenceRoller([3, 4, 1, 2, 2]))).toEqual({ faces: [3, 4, 1, 2, 2], sum: 12 })
    expect(describeWealthRoll([3, 4, 1, 2, 2], 12, 10)).toBe('Os dados deram 3, 4, 1, 2 e 2: 12 × 10 = 120 po.')
    expect(describeWealthRoll([3, 4, 1, 2, 2], 12, 1)).toBe('Os dados deram 3, 4, 1, 2 e 2: 12 po.')
  })
})

describe('os dados do equipamento inicial', () => {
  it('cada opção tem no máximo um item a escolher dentro dela, que é o que a tela sabe mostrar', () => {
    for (const cls of CLASSES) {
      for (const [index, choice] of cls.startingEquipment.choices.entries()) {
        for (const option of choice.options) {
          const filters = option.filter(item => item.kind !== 'specific')
          expect(filters.length, `${cls.id}, escolha ${index + 1}`).toBeLessThanOrEqual(1)
          // A escolha de uma opção só tem o que escolher dentro dela: senão, não seria escolha.
          if (choice.options.length === 1) expect(requiredPicks(option), `${cls.id}, escolha ${index + 1}`).toBeGreaterThan(0)
        }
      }
    }
  })
})
