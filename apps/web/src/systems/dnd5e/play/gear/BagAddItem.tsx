import { useId, useMemo, useState, type FormEvent } from 'react'
import { getBagCatalog } from '@rpg/rules/systems/dnd5e/utils/inventoryPlay'
import { addCustomItem, adjustItem } from '@rpg/rules/systems/dnd5e/utils/playState'
import { countLabel } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import { Button } from '../../../../core/ui/actions/Button'
import { Section } from '../../../../core/ui/content/Section'
import { SearchField } from '../../../../core/ui/fields/SearchField'
import { TextField } from '../../../../core/ui/fields/TextField'
import { LiveRegion } from '../../../../core/ui/layers/LiveRegion'
import { matchesSearch } from '../../../../core/utils/searchText'
import { refused } from './bagText'
import type { PlayTabProps } from '../usePlayView'

/** Quantos itens achados a busca mostra: os outros pedem mais letras. */
const RESULT_LIMIT = 8

/**
 * Pôr na bolsa: um item do livro, achado pelo nome (os consumíveis, a munição e os itens gerais de
 * `getBagCatalog`), ou um de texto livre, sem regra. Cada "Pôr" põe uma peça e fica, com o foco: a
 * busca não se apaga, e um toque a mais põe outra. Os achados vêm até um limite, e a contagem diz
 * quantos faltam, por extenso, numa região viva, que também descreve a busca: voltando a ela, o leitor
 * de tela diz quantos itens ela acha.
 */
export function BagAddItem({ view }: { view: PlayTabProps }) {
  const catalog = useMemo(() => getBagCatalog(), [])
  const statusId = useId()
  const [query, setQuery] = useState('')
  const [name, setName] = useState('')
  const searching = query.trim() !== ''
  const found = searching ? catalog.filter(item => matchesSearch(item.name, query)) : []
  const shown = found.slice(0, RESULT_LIMIT)
  const hidden = found.length - shown.length
  const status = !searching
    ? ''
    : found.length === 0
      ? 'Nenhum item do livro com esse nome. Ele pode entrar como outro item, sem regra.'
      : `${countLabel(found.length, 'item achado', 'itens achados')}.${hidden > 0 ? ` Para ver os outros ${hidden}, digite mais letras.` : ''}`

  function addCustom(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    if (!refused(view.run(st => addCustomItem(st, name)))) setName('')
  }

  return (
    <Section level={3} title="Pôr na bolsa">
      <SearchField
        label="Item do livro"
        placeholder="Corda, tocha, poção…"
        value={query}
        onValueChange={setQuery}
        aria-describedby={statusId}
      />
      {/* A contagem, à vista e ao leitor de tela, numa região montada antes da busca. */}
      <LiveRegion id={statusId} className="text-small text-ink-muted">
        {status}
      </LiveRegion>
      {shown.length > 0 && (
        <ul className="divide-y divide-line">
          {shown.map(item => (
            <li key={item.id} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0 text-body text-ink">{item.name}</span>
              <Button aria-label={`Pôr na bolsa: ${item.name}`} onClick={() => view.run((st, sh) => adjustItem(st, sh, item.id, 1))}>
                Pôr
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form noValidate onSubmit={addCustom} className="flex items-end gap-2">
        <TextField label="Outro item, sem regra" value={name} onValueChange={setName} className="min-w-0 flex-1" />
        <Button type="submit" disabled={!name.trim()}>
          Pôr na bolsa
        </Button>
      </form>
    </Section>
  )
}
