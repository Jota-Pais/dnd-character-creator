import { describe, it, expect } from 'vitest'
import { completeDraft, ordemDraft } from '@rpg/rules/test/ordemFixtures'
import { getSheetAttributes } from '@rpg/rules/systems/ordem/utils/curseUtils'
import { getPrintableSheetView, getSheetResistances } from '../usePrintableSheetView'

/** O combatente Tropa de Choque no NEX 99%: a Casca Grossa (o Vigor, ao bloquear) e o Inquebrável (5, machucado). */
const SHOCK_TROOPER = completeDraft({ class: 'combatant', nex: 99, trilha: 'shock-trooper' })

describe('a vista da ficha impressa do Ordem', () => {
  it('sem classe, não há ficha para imprimir', () => {
    expect(getPrintableSheetView(ordemDraft({ name: 'Sem classe' }))).toBeNull()
  })

  it('as unidades do equipamento levam o item, e a que o catálogo não conhece fica de fora', () => {
    const view = getPrintableSheetView(completeDraft({ class: 'combatant', nex: 5, equipmentChoices: ['faca', 'faca#2', 'canhao'] }))!
    expect(view.equipmentUnits.map(unit => [unit.uid, unit.item.id])).toEqual([['faca', 'faca'], ['faca#2', 'faca']])
  })

  it('sem resistência, o resumo da página 1 fica vazio, para o lápis, e a seção da página 2 não aparece', () => {
    const { resistances } = getPrintableSheetView(completeDraft({ class: 'occultist', nex: 5 }))!
    expect(resistances.summary).toBe('')
    expect(resistances.any).toBe(false)
  })

  it('o resumo junta as resistências na ordem das fontes: o equipamento, os elementos e as da trilha', () => {
    const { resistances } = getPrintableSheetView(completeDraft(
      { class: 'combatant', nex: 15, equipmentChoices: ['protecao-pesada'] },
      { powers: ['transcend'], paranormal: { 'slot-0': { powerId: 'resist-element', element: 'death' } } },
    ))!
    expect(resistances.equipment).toEqual([{ source: 'Proteção Pesada', label: 'balístico, corte, impacto e perfuração', value: 2 }])
    expect(resistances.elements).toEqual([['death', 10]])
    expect(resistances.summary).toBe('balístico, corte, impacto e perfuração 2, Morte 10')
    expect(resistances.any).toBe(true)
  })

  it('o Inabalável e o Mente Sã, do Intuitivo: o dano mental e paranormal e o bônus no teste', () => {
    const { resistances } = getPrintableSheetView(completeDraft({ class: 'occultist', nex: 65, trilha: 'intuitive' }))!
    expect(resistances.mentalParanormal).toBe(10)
    expect(resistances.paranormalTest).toBe(5)
    expect(resistances.summary).toBe('Mental/Paranormal 10')
  })

  it('a resistência condicional sai com o valor do Vigor resolvido, e a do bloqueio fica de fora de quem bloqueia', () => {
    const attributes = getSheetAttributes(SHOCK_TROOPER)
    const notBlocking = getSheetResistances(SHOCK_TROOPER, attributes, false)
    expect(notBlocking.conditional).toEqual([
      { name: 'Casca Grossa', value: attributes.vigor, condition: 'ao bloquear' },
      { name: 'Inquebrável', value: 5, condition: 'enquanto estiver machucado' },
    ])
    expect(notBlocking.summary).toBe(`${attributes.vigor} (ao bloquear), 5 (enquanto estiver machucado)`)
    expect(getSheetResistances(SHOCK_TROOPER, attributes, true).conditional.map(r => r.name)).toEqual(['Inquebrável'])
  })

  it('quem treinou Fortitude bloqueia: a Casca Grossa vai para o bloqueio, e não para as resistências', () => {
    const view = getPrintableSheetView(SHOCK_TROOPER)!
    expect(view.defenseReactions.block?.included.map(i => i.source)).toEqual(['Casca Grossa'])
    expect(view.resistances.conditional.map(r => r.name)).toEqual(['Inquebrável'])
  })
})
