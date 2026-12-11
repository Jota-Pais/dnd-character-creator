import { describe, it, expect } from 'vitest'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getCreatorStepPending } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { completeDraft, incompleteDrafts, ordemDraft } from '@rpg/rules/test/ordemFixtures'
import { describeRemoval } from '../unitLosses'
import { getEquipmentStepView, getFirstPending } from '../useEquipmentStepView'
import { geared, recruit } from './drafts'

/** Os componentes ritualísticos de cada elemento, como o catálogo os nomeia. */
const COMPONENTS: Record<string, string> = {
  knowledge: 'componentes-ritualisticos-conhecimento',
  energy: 'componentes-ritualisticos-energia',
  death: 'componentes-ritualisticos-morte',
  blood: 'componentes-ritualisticos-sangue',
}

const rows = (draft: OrdemCharacterDraft) => getEquipmentStepView(draft, false).patente.rows.map(row => `${row.name}: ${row.text}`)

describe('a vista da etapa Equipamento e patente', () => {
  it('a ficha em branco: a lista vazia, as vagas da Recruta e nada pendente', () => {
    const view = getEquipmentStepView(ordemDraft(), false)
    expect(view.units).toEqual([])
    expect(view.notices).toEqual([])
    expect(view.help).toBeNull()
    expect(view.firstPending).toBeNull()
    expect(view.patente.patente).toBe('recruta')
    expect(view.patente.options.map(option => option.name)).toEqual(['Recruta', 'Operador', 'Agente Especial', 'Oficial de Operações', 'Agente de Elite'])
    expect(view.patente.options.filter(option => option.checked).map(option => option.value)).toEqual(['recruta'])
    expect(rows(ordemDraft())).toEqual([
      'Categoria I: 0 de 2 em uso, 2 livres',
      'Categoria II: sem vaga',
      'Categoria III: sem vaga',
      'Categoria IV: sem vaga',
    ])
    expect(view.patente.overflow).toBeNull()
    expect(view.patente.cursesBlocked).toBeNull()
    expect(view.patente.load).toMatchObject({ spaces: 0, overloaded: false, impossible: false, warning: null, band: 'ok' })
  })

  it('a ficha equipada: um cartão por unidade, com a categoria efetiva, o que a muda e as escolhas, e nada pendente', () => {
    const view = getEquipmentStepView(geared(), false)
    expect(view.firstPending).toBeNull()
    expect(view.notices).toEqual([])
    expect(view.units.map(unit => unit.label)).toEqual(['Faca #1', 'Faca #2', 'Utensílio', 'Vestimenta', 'Kit de Perícia', 'Amarras de Energia'])
    expect(view.units.map(unit => unit.category)).toEqual(['Categoria II', 'Categoria II', 'Categoria II', 'Categoria II', 'Categoria 0', 'Categoria II'])
    const [faca, faca2, utensilio, vestimenta, kit, amarras] = view.units
    expect(faca.breakdown).toBe('0 do item, +II de maldição')
    expect(utensilio.breakdown).toBe('I do item, +I de modificação')
    expect(kit.breakdown).toBeNull()
    expect(faca.curses).toEqual([{ id: 'lancinante', name: 'Lancinante', element: 'blood', detail: null }])
    expect(vestimenta.mods).toEqual(['Função Adicional'])

    const choices = (unit: typeof faca) => unit.choices.map(choice => `${choice.key} = ${choice.summary}`)
    expect(choices(faca)).toEqual([])
    expect(choices(faca2)).toEqual(['curseChoice:faca#2:antielemento = Sangue'])
    expect(choices(utensilio)).toEqual(['accessory:utensilio:0 = Furtividade', 'kit:utensilio = Kit de ladrão'])
    expect(choices(vestimenta)).toEqual(['accessory:vestimenta:0 = Diplomacia', 'accessory:vestimenta:1 = Intimidação'])
    expect(vestimenta.choices.map(choice => choice.title)).toEqual(['Perícia (+2)', 'Perícia da Função Adicional (+2)'])
    expect(choices(kit)).toEqual(['kit:kit-pericia = Kit de medicina'])
    expect(choices(amarras)).toEqual(['element:amarras-elemento = Energia'])

    // Cinco de categoria II no Oficial de Operações: três nas vagas de II e duas nas de III.
    expect(rows(geared())).toEqual([
      'Categoria I: 0 de 3 em uso, 3 livres',
      'Categoria II: 3 de 3 em uso',
      'Categoria III: 2 de 2 em uso (2 com itens de categoria menor)',
      'Categoria IV: 0 de 1 em uso, 1 livre',
    ])
    expect(view.patente.load).toMatchObject({ spaces: 6, overloaded: false, impossible: false })
    expect(view.patente.load.text).toMatch(/^6 de \d+ espaços$/)
  })

  it('acima do limite da patente (uma ficha completa com itens demais): a categoria que estoura, o que fazer e a patente como o que falta', () => {
    const many = recruit(['revolver', 'pistola', 'protecao-leve'])
    expect(getCreatorStepPending(many, 'equipment')).toHaveLength(1)
    const view = getEquipmentStepView(many, false)
    expect(view.patente.overflow).toBe('Recruta tem 2 vagas de categoria I ou maior para 3 itens. Tire itens ou suba a patente.')
    expect(rows(many)[0]).toBe('Categoria I: 2 de 2 em uso')
    expect(view.firstPending).toBe('patente')
    // Nada some: as três unidades seguem na lista.
    expect(view.units.map(unit => unit.label)).toEqual(['Revólver', 'Pistola', 'Proteção Leve'])

    const rifle = recruit(['fuzil-assalto'])
    expect(getEquipmentStepView(rifle, false).patente.overflow).toBe(
      'Recruta não tem vaga de categoria II ou maior para 1 item. Tire itens ou suba a patente.',
    )
    expect(getFirstPending(rifle)).toBe('patente')
  })

  it('a maldição abaixo de Agente Especial: o aviso na patente, com os itens', () => {
    const view = getEquipmentStepView(geared({ patente: 'agente-elite' }), false)
    expect(view.patente.cursesBlocked).toBeNull()
    const blocked = getEquipmentStepView({ ...geared(), patente: 'operador' }, false)
    expect(blocked.patente.cursesBlocked).toBe(
      'Item amaldiçoado só vai a Agente Especial ou acima (p. 144): tire as maldições de Faca #1 e Faca #2 ou suba a patente.',
    )
    expect(blocked.units[0].warnings).toContain('Item amaldiçoado só vai a Agente Especial ou acima (p. 144).')
  })

  it('a carga: a sobrecarga avisa o que custa, e o dobro trava a etapa', () => {
    // Força 1: 5 espaços, o dobro 10. Proteção Leve (2), três facas (3) e a Katana (2) dão 7.
    const heavy = recruit(['protecao-leve', 'faca', 'faca#2', 'faca#3', 'katana'])
    const load = getEquipmentStepView(heavy, false).patente.load
    expect(load).toMatchObject({ spaces: 7, capacity: 5, max: 10, overloaded: true, impossible: false, band: 'mid' })
    expect(load.text).toBe('7 de 5 espaços')
    expect(load.warning).toMatch(/^−5 em Defesa, .+ A carga não pode passar do dobro do limite, 10 espaços \(p\. 53\)\.$/)
    expect(getFirstPending(heavy)).toBeNull()

    const [, tooMuch] = incompleteDrafts().find(([label]) => label === 'carga acima do dobro')!
    const view = getEquipmentStepView(tooMuch, false)
    expect(view.patente.load).toMatchObject({ spaces: 5, capacity: 2, max: 4, impossible: true, band: 'low' })
    expect(view.patente.load.warning).toBe('A carga não pode passar do dobro do seu limite, 4 espaços (p. 53): tire itens para concluir a etapa.')
    expect(view.firstPending).toBe('units')
  })

  it('cada ficha do leque: a etapa acha o que falta exatamente quando o motor acha, e na ordem dele', () => {
    const expected: Record<string, string> = {
      'carga acima do dobro': 'units',
      'itens demais para a patente': 'patente',
      'item de categoria II na patente Recruta': 'patente',
      'item acima da categoria IV': 'modify:protecao-pesada',
      'maldição na patente Operador': 'patente',
      'maldição em item desconhecido': 'remove:canhao',
      'maldição desconhecida': 'curses:faca',
      'maldição de proteção na arma': 'curses:faca',
      'maldição repetida': 'curses:faca',
      'maldições de elementos opostos': 'curses:faca',
      'maldição sem a escolha': 'curseChoice:faca#2:antielemento',
      'modificação que não vale para o item': 'modify:faca',
      'modificação desconhecida': 'modify:faca',
      'modificações que não combinam': 'modify:protecao-leve',
      'Kit de Perícia com Aprimorado': 'modify:kit-pericia',
      'Conjuração sem o ritual': 'curseChoice:vestimenta:conjuracao',
      'acessório sem perícia': 'accessory:utensilio:0',
      'acessório com Luta': 'accessory:utensilio:0',
      'kit de perícia que não pede kit': 'kit:kit-pericia',
      'arma Ritualística com ritual que a ficha não conhece': 'stored:faca',
      'Função Adicional sem a segunda perícia': 'accessory:vestimenta:1',
      'kit sem perícia': 'kit:kit-pericia',
      'Instrumental sem o kit': 'kit:utensilio',
      'item de elemento sem elemento': 'element:amarras-elemento',
    }
    const seen: string[] = []
    for (const [label, draft] of incompleteDrafts()) {
      const pending = getCreatorStepPending(draft, 'equipment')
      const first = getFirstPending(draft)
      expect(first !== null, label).toBe(pending.length > 0)
      if (label in expected) {
        expect(first, label).toBe(expected[label])
        seen.push(label)
      }
    }
    expect(seen.sort()).toEqual(Object.keys(expected).sort())
  })

  it('o que remover apaga, por extenso, e a pergunta antes de remover', () => {
    const view = getEquipmentStepView(geared(), false)
    expect(view.units.map(unit => unit.losses)).toEqual([
      ['a maldição Lancinante'],
      ['a maldição Antielemento'],
      ['a modificação Instrumental', 'a perícia Furtividade', 'o kit de ladrão'],
      ['a modificação Função Adicional', 'as perícias Diplomacia e Intimidação'],
      ['o kit de medicina'],
      ['o elemento Energia'],
    ])
    expect(describeRemoval('Vestimenta', view.units[3].losses)).toEqual({
      title: 'Remover Vestimenta?',
      text: 'Remover apaga o que você escolheu no item: a modificação Função Adicional e as perícias Diplomacia e Intimidação.',
      confirmLabel: 'Remover Vestimenta',
      cancelLabel: 'Manter Vestimenta',
    })
    // A unidade sem escolha sai sem pergunta.
    expect(getEquipmentStepView(recruit(['faca']), false).units[0].losses).toEqual([])
  })

  it('com a Ajuda: o ataque e o dano de cada arma e a Defesa de cada proteção, pelas contas do motor', () => {
    const draft = recruit(['faca', 'protecao-leve', 'corda'])
    const off = getEquipmentStepView(draft, false)
    expect(off.units.map(unit => unit.help)).toEqual([null, null, null])
    const on = getEquipmentStepView(draft, true)
    expect(on.help).toBe('Cada arma mostra o ataque e o dano, e cada proteção a Defesa que dá, pelas contas da sua ficha.')
    expect(on.units[0].help).toMatch(/^Ataque: Luta \S+ [+−]\d+.* · dano .+ · crítico \S+/)
    expect(on.units[1].help).toBe('Defesa: +5 com ela.')
    expect(on.units[2].help).toBeNull()
  })

  it('os avisos que não travam: os componentes que faltam e o bônus de item repetido', () => {
    const occultist = completeDraft({ class: 'occultist', nex: 5 })
    const [components] = getEquipmentStepView(occultist, false).notices
    expect(components).toMatchObject({ key: 'components', title: 'Faltam componentes ritualísticos.' })
    expect(components.elements!.length).toBeGreaterThan(0)
    const supplied = { ...occultist, equipmentChoices: components.elements!.map(element => COMPONENTS[element]) }
    expect(getEquipmentStepView(supplied, false).notices).toEqual([])

    const twice = recruit(['utensilio', 'vestimenta'], { accessorySkillChoices: { utensilio: ['stealth'], vestimenta: ['stealth'] } })
    const [repeated] = getEquipmentStepView(twice, false).notices
    expect(repeated.key).toBe('skill:stealth')
    expect(repeated.title).toBe('Bônus repetido em Furtividade.')
    expect(repeated.text).toBe('Utensílio e Vestimenta dão bônus nela, e só o maior vale (+2): bônus de itens não se acumulam (p. 63).')
    expect(getFirstPending(twice)).toBeNull()
  })
})
