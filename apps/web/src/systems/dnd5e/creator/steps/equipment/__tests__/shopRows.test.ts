import { describe, it, expect } from 'vitest'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import type { InventoryItem } from '@rpg/rules/systems/dnd5e/types/equipment'
import { getShopRows, getShownShopRows, pinPurchased } from '../shopRows'

const bought = (itemId: string, quantity: number): InventoryItem => ({ itemId, quantity, source: 'purchased' })

/** O monge no método riqueza, com duas adagas compradas. */
const monk = (purchasedItems: InventoryItem[] = [bought('dagger', 2)]): CharacterDraft => ({
  ...structuredClone(EMPTY_DRAFT),
  class: 'monk',
  equipment: { ...structuredClone(EMPTY_DRAFT.equipment), method: 'wealth', rolledGold: 12, purchasedItems },
})

const row = (draft: CharacterDraft, remainingCopper: number, id: string) => getShopRows(draft, remainingCopper).find(item => item.value === id)

describe('a loja da compra com ouro', () => {
  it('o "+" de cada item vai até onde o ouro que sobra paga', () => {
    // Sobram 10 po: o ábaco (2 po) cabe 5 vezes, o ácido (25 po) nenhuma, e as adagas compradas somam as que cabem.
    expect(row(monk(), 1000, 'abacus')).toMatchObject({ line: '2 po', quantity: 0, max: 5, checked: false })
    expect(row(monk(), 1000, 'acid-vial')).toMatchObject({ line: '25 po', max: 0 })
    // O preço em moedas, como na tabela do livro: a espada curta custa 10 po, e não "1 ppt".
    expect(row(monk(), 1000, 'shortsword')).toMatchObject({ line: '10 po', max: 1 })
    expect(row(monk(), 1000, 'dagger')).toMatchObject({ quantity: 2, max: 7, checked: true })
    // As compras passaram do ouro (o ouro rolado de novo, mais baixo): o "+" não vai, e o "−" devolve.
    expect(row(monk(), -300, 'dagger')).toMatchObject({ quantity: 2, max: 2 })
  })

  it('o que o item é, como nas opções da classe, com a proficiência', () => {
    expect(row(monk(), 0, 'dagger')?.note).toBe('1d4 perfurante · acuidade, leve, arremesso (6/18 m)')
    expect(row(monk(), 0, 'padded')?.note).toBe('CA 11 + Des · desv. em Furtividade · sem proficiência')
    expect(row(monk(), 0, 'explorers-pack')?.note).toMatch(/^Mochila, Saco de Dormir/)
    expect(row(monk(), 0, 'abacus')?.note).toBeUndefined()
  })

  it('o tipo e a busca filtram, e os comprados ficam no topo mesmo fora deles', () => {
    const rows = getShopRows(monk(), 1000)
    const mounts = getShownShopRows(rows, 'Montarias', '', new Set(), 100)
    expect(mounts.shown.length).toBeGreaterThan(0)
    expect(mounts.shown.every(item => item.category === 'Montarias')).toBe(true)
    const swords = getShownShopRows(rows, 'Armas', 'espada', pinPurchased(monk().equipment.purchasedItems), 12)
    expect(swords.shown[0].value).toBe('dagger')
    expect(swords.shown.slice(1).every(item => item.category === 'Armas' && /espada/i.test(item.name))).toBe(true)
    expect(swords.found).toBe(swords.shown.length - 1)
  })

  it('além do limite, a lista diz quantos faltam', () => {
    const all = getShownShopRows(getShopRows(monk([]), 1000), 'all', '', new Set(), 12)
    expect(all.shown).toHaveLength(12)
    expect(all.more).toBe(all.found - 12)
    expect(all.more).toBeGreaterThan(0)
  })

  it('presos no topo só os que têm alguma unidade comprada', () => {
    expect(pinPurchased([bought('dagger', 2), bought('abacus', 0)])).toEqual(new Set(['dagger']))
  })
})
