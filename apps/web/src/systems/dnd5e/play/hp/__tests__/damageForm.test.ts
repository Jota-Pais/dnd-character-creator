import { describe, it, expect } from 'vitest'
import type { SheetDamageDefense } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { buildDamageInput, NO_DAMAGE_CHOICES, parseAmount, readDamageForm, type DamageChoices } from '../damageForm'

const infernal: SheetDamageDefense = { source: 'Resistência Infernal', kind: 'resistance', types: ['fire'] }
const vigilance: SheetDamageDefense = { source: 'Aura de Vigilância', kind: 'resistance', types: 'all', condition: 'de magia' }
const standing = { atZero: false, canBeKnockedOut: true }

const choose = (patch: Partial<DamageChoices>): DamageChoices => ({ ...NO_DAMAGE_CHOICES, ...patch })

describe('parseAmount', () => {
  it('lê só o inteiro de 0 para cima', () => {
    expect(parseAmount(' 7 ')).toBe(7)
    expect(parseAmount('0')).toBe(0)
    for (const text of ['', '-3', '+3', '2,5', 'três']) expect(parseAmount(text)).toBeNull()
  })
})

describe('readDamageForm', () => {
  it('sem defesa por tipo, sem chips nem 2ª parcela: a parcela que sobrou de antes não vale', () => {
    const form = readDamageForm(choose({ second: { text: '3', type: 'fire' } }), [vigilance])
    expect(form.types).toEqual([])
    expect(form.second).toBeNull()
    expect(form.questions.conditions.map(q => q.text)).toEqual(['de magia'])
  })

  it('a caixa marcada só vale à vista: a do tipo desmarcado sai da conta', () => {
    const demon: SheetDamageDefense = { source: 'Resistência Demoníaca', kind: 'resistance', types: ['slashing'], exceptWhen: 'arma mágica ou de prata' }
    const marked = choose({ type: 'slashing', excepted: ['arma mágica ou de prata'] })
    expect(readDamageForm(marked, [demon]).exceptions).toEqual(['arma mágica ou de prata'])
    expect(readDamageForm({ ...marked, type: 'other' }, [demon]).exceptions).toEqual([])
  })

  it('a linha dos tipos diz a defesa que o tipo escolhido vai aplicar', () => {
    expect(readDamageForm(choose({ type: 'fire' }), [infernal]).typeLines).toEqual(['Resistência a fogo (Resistência Infernal)'])
    expect(readDamageForm(choose({ type: 'other' }), [infernal]).typeLines).toEqual([])
  })
})

describe('buildDamageInput', () => {
  it('um dano só, com o tipo do chip', () => {
    const choices = choose({ type: 'fire' })
    expect(buildDamageInput(13, choices, readDamageForm(choices, [infernal]), standing))
      .toEqual({ amount: 13, resisted: false, critical: false, damageType: 'fire' })
  })

  it('duas parcelas, cada uma com o tipo dela; o "Outro tipo" vai sem tipo', () => {
    const choices = choose({ type: 'other', second: { text: '7', type: 'fire' } })
    expect(buildDamageInput(4, choices, readDamageForm(choices, [infernal]), standing)).toEqual({
      amount: 11, resisted: false, critical: false, parts: [{ amount: 4 }, { amount: 7, damageType: 'fire' }],
    })
  })

  it('o crítico só conta a 0 PV, e o nocaute só para quem está de pé', () => {
    const choices = choose({ critical: true, knockout: true })
    const form = readDamageForm(choices, [])
    expect(buildDamageInput(5, choices, form, standing)).toEqual({ amount: 5, resisted: false, critical: false, knockout: true })
    expect(buildDamageInput(5, choices, form, { atZero: true, canBeKnockedOut: false }))
      .toEqual({ amount: 5, resisted: false, critical: true })
  })

  it('a situação confirmada vai junto', () => {
    const choices = choose({ confirmed: ['de magia'], resisted: true })
    expect(buildDamageInput(6, choices, readDamageForm(choices, [vigilance]), standing))
      .toEqual({ amount: 6, resisted: true, critical: false, conditionalDefenses: ['de magia'] })
  })
})
