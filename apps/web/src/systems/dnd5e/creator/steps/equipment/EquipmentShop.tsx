import { useState } from 'react'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { formatCoins } from '@rpg/rules/systems/dnd5e/utils/equipmentUtils'
import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import { Stepper } from '../../../../../core/ui/choice/Stepper'
import { SearchField } from '../../../../../core/ui/fields/SearchField'
import { ChangeAnnouncer } from '../../../../../core/ui/layers/ChangeAnnouncer'
import { LiveRegion } from '../../../../../core/ui/layers/LiveRegion'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import { SHOP_FILTERS, getShopRows, getShownShopRows, pinPurchased, type ShopFilter, type ShopRow } from './shopRows'
import type { WealthView } from './wealth'

/** Quantos itens a loja mostra além dos comprados; o resto pede a busca ou o tipo. */
const LIMIT = 12

const describeFound = (count: number) =>
  count === 0 ? 'Nenhum item encontrado.' : count === 1 ? '1 item encontrado.' : `${count} itens encontrados.`

/** O dinheiro da compra: o que sobra do ouro, ou quanto as compras passam dele (o ouro rolado de novo, mais baixo). */
function describeMoney(budget: NonNullable<WealthView['budget']>): { text: string; over: boolean } {
  if (budget.remainingCopper < 0) {
    return { text: `As compras passam do ouro em ${formatCoins(-budget.remainingCopper)}: devolva algum item.`, over: true }
  }
  return { text: `Sobram ${formatCoins(budget.remainingCopper)} de ${formatCoins(budget.totalCopper)}.`, over: false }
}

function ShopLine({ row, onQuantity }: { row: ShopRow; onQuantity: (row: ShopRow, quantity: number) => void }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <span className="grid min-w-0 gap-0.5">
        <span className="text-body text-ink">{row.name}</span>{' '}
        <span className="text-small text-ink-muted">{row.line}</span>{' '}
        {row.note && <span className="text-meta text-ink-faint">{row.note}</span>}
      </span>
      <Stepper
        label={row.name}
        value={row.quantity}
        min={0}
        max={row.max}
        onValueChange={quantity => onQuantity(row, quantity)}
        decreaseLabel={`Devolver ${row.name}`}
        increaseLabel={`Comprar ${row.name}`}
        className="shrink-0"
      />
    </li>
  )
}

export interface EquipmentShopProps {
  draft: CharacterDraft
  budget: NonNullable<WealthView['budget']>
  onQuantity: (itemId: string, quantity: number, current: number) => void
}

/**
 * A compra com o ouro inicial (PHB p. 145): os itens com preço do capítulo 5, por tipo e pela busca,
 * cada um com o "−" e o "+". O "+" só vai até onde o ouro que sobra paga. Os comprados ficam no topo,
 * presos quando a busca ou o tipo mudou pela última vez: o item tocado não sai do lugar, com o foco.
 * O que sobra fica à vista, e o leitor de tela o ouve a cada compra.
 */
export function EquipmentShop({ draft, budget, onQuantity }: EquipmentShopProps) {
  const purchased = draft.equipment.purchasedItems
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<ShopFilter>('all')
  const [pinned, setPinned] = useState(() => pinPurchased(purchased))
  const { shown, found, more } = getShownShopRows(getShopRows(draft, budget.remainingCopper), filter, query, pinned, LIMIT)
  const money = describeMoney(budget)

  function search(next: string) {
    setQuery(next)
    setPinned(pinPurchased(purchased))
  }

  function pickFilter(next: ShopFilter) {
    setFilter(next)
    setPinned(pinPurchased(purchased))
  }

  return (
    <StepSection title="Compras">
      <p className={money.over ? 'text-body text-warning' : 'text-body text-ink'}>{money.text}</p>
      <ChangeAnnouncer text={money.text} />
      <ChoiceGroup
        label="Tipo de item"
        kind="radio"
        layout="picks"
        activation="manual"
        items={SHOP_FILTERS.map(option => ({ value: option.value, name: option.name, checked: option.value === filter }))}
        onToggle={pickFilter}
      />
      <SearchField label="Buscar item" hint="Pelo nome ou pelo preço." value={query} onValueChange={search} />
      {/* A lista muda embaixo do campo sem dizer nada: a região viva diz quantos a busca achou. */}
      <LiveRegion hidden>{(query.trim() || filter !== 'all') && describeFound(found)}</LiveRegion>
      <ul aria-label="Itens à venda" className="grid divide-y divide-line">
        {shown.map(row => (
          <ShopLine key={row.value} row={row} onQuantity={(item, quantity) => onQuantity(item.value, quantity, item.quantity)} />
        ))}
      </ul>
      {found === 0 && <p className="text-small text-ink-muted">{describeFound(0)}</p>}
      {more > 0 && <p className="text-meta text-ink-faint">Mais {more} itens: busque pelo nome ou escolha o tipo.</p>}
    </StepSection>
  )
}
