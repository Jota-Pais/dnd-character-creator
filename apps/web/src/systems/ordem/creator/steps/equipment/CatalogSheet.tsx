import { useId, useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { Button } from '../../../../../core/ui/actions/Button'
import { IconButton } from '../../../../../core/ui/actions/IconButton'
import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import { SearchField } from '../../../../../core/ui/fields/SearchField'
import { LiveRegion } from '../../../../../core/ui/layers/LiveRegion'
import { Sheet } from '../../../../../core/ui/layers/Sheet'
import { CATALOG_FILTERS, getCatalogRows, getShownRows, type CatalogFilter, type CatalogRow } from './catalog'
import type { PatenteView } from './limits'

/** Quantos itens o catálogo mostra de uma vez; o resto pede a busca ou o tipo. */
const LIMIT = 12

const describeFound = (count: number) =>
  count === 0 ? 'Nenhum item encontrado.' : count === 1 ? '1 item encontrado.' : `${count} itens encontrados.`

function CatalogLine({ row, onAdd }: { row: CatalogRow; onAdd: (row: CatalogRow, favorite?: CatalogRow['favorite']) => void }) {
  const id = useId()
  const why = row.add.reason ?? row.add.note
  return (
    <li className="grid gap-1.5 py-3">
      <div className="flex items-start gap-2">
        <div className="grid min-w-0 flex-1 gap-0.5">
          <span className="text-body font-semibold text-ink">{row.name}</span>{' '}
          <span className="text-small text-ink-muted">{row.line}</span>{' '}
          {row.facts.map(fact => (
            <span key={fact} className="text-small text-ink">
              {fact}
            </span>
          ))}
          {row.owned > 0 && <span className="text-meta text-ink-muted">Você tem {row.owned}.</span>}
        </div>
        <IconButton
          label={`Adicionar ${row.name}`}
          disabled={!row.add.ok}
          aria-describedby={why ? `${id}-motivo` : undefined}
          onClick={() => onAdd(row)}
        >
          <Plus size={22} strokeWidth={1.75} />
        </IconButton>
      </div>
      {row.description && <p className="text-small text-ink-muted">{row.description}</p>}
      {row.help && <p className="text-small text-ink">Na sua ficha: {row.help}</p>}
      {why && (
        <p id={`${id}-motivo`} className="text-meta text-ink-muted">
          {why}
        </p>
      )}
      {row.favorite && (
        <div>
          <Button variant="ghost" onClick={() => onAdd(row, row.favorite)}>
            {row.favorite.label}
          </Button>
        </div>
      )}
    </li>
  )
}

export interface CatalogSheetProps {
  draft: OrdemCharacterDraft
  help: boolean
  patente: PatenteView
  onAdd: (itemId: string, favorite?: 'favoriteWeapon' | 'favoriteEquipment') => void
  onClose: () => void
}

/**
 * O catálogo do capítulo 3, numa folha: por tipo e pela busca, cada item com o que é (o tipo, a
 * categoria, os espaços, o dano e as propriedades da arma, a Defesa da proteção) e o "+". O item que
 * não cabe na patente ou na carga fica apagado, com o motivo embaixo. A folha fica aberta para pegar
 * mais de um, e cada toque é anunciado.
 */
export function CatalogSheet({ draft, help, patente, onAdd, onClose }: CatalogSheetProps) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<CatalogFilter>('all')
  const [said, setSaid] = useState<{ text: string; turn: number } | null>(null)
  const rows = useMemo(() => getCatalogRows(draft, help), [draft, help])
  const { shown, found, more } = getShownRows(rows, filter, query, LIMIT)

  function add(row: CatalogRow, favorite?: CatalogRow['favorite']) {
    onAdd(row.id, favorite?.power)
    setSaid(previous => ({ text: `${row.name}: agora você tem ${row.owned + 1}.`, turn: (previous?.turn ?? 0) + 1 }))
  }

  return (
    <Sheet title="Adicionar item" onClose={onClose}>
      <div className="grid gap-4">
        <p className="text-small text-ink-muted">
          {patente.options.find(option => option.checked)?.name}: carga {patente.load.text}.
        </p>
        <ChoiceGroup
          label="Tipo de item"
          kind="radio"
          layout="picks"
          activation="manual"
          items={CATALOG_FILTERS.map(option => ({ value: option.value, name: option.name, checked: option.value === filter }))}
          onToggle={setFilter}
        />
        <SearchField label="Buscar item" hint="Pelo nome, pelo tipo ou pela categoria." value={query} onValueChange={setQuery} />
        {/* A lista muda embaixo do campo sem dizer nada: a região viva diz quantos a busca achou. */}
        <LiveRegion hidden>{(query.trim() || filter !== 'all') && describeFound(found)}</LiveRegion>
        <LiveRegion turn={said?.turn} className="text-small text-ink">
          {said?.text}
        </LiveRegion>
        <ul aria-label="Itens do catálogo" className="grid divide-y divide-line">
          {shown.map(row => (
            <CatalogLine key={row.id} row={row} onAdd={add} />
          ))}
        </ul>
        {found === 0 && <p className="text-small text-ink-muted">{describeFound(0)}</p>}
        {more > 0 && <p className="text-meta text-ink-faint">Mais {more} itens: busque pelo nome ou escolha o tipo.</p>}
      </div>
    </Sheet>
  )
}
