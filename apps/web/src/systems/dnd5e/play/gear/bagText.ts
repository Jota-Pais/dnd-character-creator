import type { PlayResult } from '@rpg/rules/systems/dnd5e/types/playState'
import { formatBagQuantity, type BagEntry } from '@rpg/rules/systems/dnd5e/utils/inventoryPlay'

/** A operação não valeu: recusada pela regra, ou sem ficha aberta. */
export const refused = (result: PlayResult | null) => !result || result.notices.some(n => n.kind === 'refused')

/** O que a região viva da bolsa fala: as moedas e as quantidades, que mudam só no número. */
export function describeBag(items: readonly BagEntry[], purse: string, custom: readonly { name: string; quantity: number }[]): string {
  return [
    `Moedas: ${purse}.`,
    ...items.map(i => `${i.name}: ${formatBagQuantity(i, i.quantity)}.`),
    ...custom.map(i => `${i.name}: ×${i.quantity}.`),
  ].join(' ')
}
