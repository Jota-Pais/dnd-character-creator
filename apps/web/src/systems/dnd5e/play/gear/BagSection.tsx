import type { RefObject } from 'react'
import { flushSync } from 'react-dom'
import {
  describeCarryingCapacity, describeOverload, formatCoinPurse, formatKg, getBagItems, getCarriedWeight, getCoins,
} from '@rpg/rules/systems/dnd5e/utils/inventoryPlay'
import { adjustCustomItem } from '@rpg/rules/systems/dnd5e/utils/playState'
import { Button } from '../../../../core/ui/actions/Button'
import { Callout } from '../../../../core/ui/content/Callout'
import { ChangeAnnouncer } from '../../../../core/ui/layers/ChangeAnnouncer'
import { BagAddItem } from './BagAddItem'
import { BagCoins } from './BagCoins'
import { BagItemRow } from './BagItemRow'
import { describeBag } from './bagText'
import type { PlayTabProps } from '../usePlayView'

/** A seção da bolsa, na aba Estado (decisão de 2026-10-30: seis abas); o Usar um Objeto leva a ela. */
export const BAG_SECTION_ID = 'play-bag'

/**
 * Bolsa (Fase 2, onda `inventario`; `docs/regras-equipamentos.md`, seção 6): primeiro os itens, os da
 * ficha com o que mudou no jogo (`getBagItems`: deltas sobre o inventário da ficha, nunca a ficha), a
 * munição com o "Recuperar metade", os consumíveis com o Usar e os de texto livre; depois as moedas, o
 * "Pôr na bolsa" e o peso contra a capacidade de carga, só com aviso. Cada toque é uma operação do
 * playStore, um passo do desfazer. O item de texto livre que chega a 0 sai da lista, e o foco vai ao
 * título da seção.
 */
export function BagSection({ titleRef, ...view }: PlayTabProps & { titleRef: RefObject<HTMLHeadingElement | null> }) {
  const { state, sheet, run } = view
  const items = getBagItems(state, sheet)
  const purse = formatCoinPurse(getCoins(state, sheet))
  const custom = state.inventory.customItems
  const overload = describeOverload(state, sheet)

  function adjustCustom(name: string, change: number, last: boolean) {
    flushSync(() => run(st => adjustCustomItem(st, name, change)))
    if (last) titleRef.current?.focus()
  }

  return (
    <div className="grid gap-5">
      {/* As quantidades e as moedas mudam só no número: a região viva as diz. */}
      <ChangeAnnouncer text={describeBag(items, purse, custom)} />
      {items.length > 0 || custom.length > 0 ? (
        <ul className="divide-y divide-line">
          {items.map(item => <BagItemRow key={item.id} item={item} view={view} />)}
          {custom.map(item => (
            <li key={item.name} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0">
              <p className="min-w-0 text-body text-ink">
                {item.name} <span className="text-ink-muted tabular-nums">×{item.quantity}</span>
              </p>
              <div className="flex gap-2">
                <Button aria-label={`Tirar 1 de ${item.name}`} onClick={() => adjustCustom(item.name, -1, item.quantity === 1)}>
                  −1
                </Button>
                <Button aria-label={`Pôr 1 de ${item.name}`} onClick={() => adjustCustom(item.name, 1, false)}>
                  +1
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-small text-ink-muted">Nenhum item na bolsa.</p>
      )}
      <BagCoins view={view} purse={purse} />
      <BagAddItem view={view} />
      <div className="grid gap-2">
        <p className="text-small text-ink-muted" data-testid="bag-weight">
          Peso: {formatKg(getCarriedWeight(state, sheet))} de {describeCarryingCapacity(sheet.carryingCapacity)}.
        </p>
        {overload && <Callout title="Acima da capacidade." text={overload} />}
        <p className="text-meta text-ink-faint">Arma e armadura novas entram pelo criador.</p>
      </div>
    </div>
  )
}
