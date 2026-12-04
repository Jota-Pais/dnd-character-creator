import { useState } from 'react'
import { ChoiceGroup, type ChoiceGroupProps, type ChoiceItem } from '../../../../../core/ui/choice/ChoiceGroup'
import { SearchField } from '../../../../../core/ui/fields/SearchField'
import { LiveRegion } from '../../../../../core/ui/layers/LiveRegion'
import { toChoiceItems } from './choiceItems'
import { getVisibleChoices, pinChecked } from './searchChoices'
import type { StepOption } from './stepOption'

/** O `Omit` que guarda a união (o título à vista ou só o nome do grupo). */
export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

/** O que a busca diz, com o nome do que se busca ("magia", "talento"). */
export interface SearchTexts {
  /** O rótulo do campo: "Buscar magia". */
  label: string
  /** A dica embaixo do campo: por onde a busca acha. */
  hint: string
  /** Quantas a busca achou, com a frase do nada achado no zero: "Nenhuma magia encontrada.", "3 magias encontradas." */
  found: (count: number) => string
  /** As achadas que passam do limite: "Mais 3 magias: busque pelo nome, pelo nível ou pela classe." */
  more: (count: number) => string
}

export type SearchPickerProps = DistributiveOmit<ChoiceGroupProps<string>, 'items' | 'onToggle' | 'layout' | 'toolbar' | 'children'> & {
  options: readonly StepOption[]
  onToggle: (value: string) => void
  texts: SearchTexts
  /** Quantas aparecem além das marcadas; o resto pede uma busca mais justa. */
  limit: number
  /** As opções para o grupo; sem ele, as de `toChoiceItems`. */
  toItems?: (options: readonly StepOption[]) => ChoiceItem<string>[]
}

/**
 * A escolha numa lista longa (as magias de uma classe, os talentos): o grupo de escolha com a busca
 * em cima das opções (DESIGN.md, Escolha). As marcadas ficam no topo, e depois vêm as que a busca
 * acha, até o limite. Marcar não muda a ordem: as do topo só se refazem quando a busca muda, e o
 * foco não pula com o toque.
 */
export function SearchPicker({ options, onToggle, texts, limit, toItems = toChoiceItems, ...group }: SearchPickerProps) {
  const [query, setQuery] = useState('')
  const [pinned, setPinned] = useState(() => pinChecked(options))
  const { shown, found, more } = getVisibleChoices(options, query, pinned, limit)

  function search(next: string) {
    setQuery(next)
    setPinned(pinChecked(options))
  }

  return (
    <ChoiceGroup
      {...group}
      items={toItems(shown)}
      onToggle={onToggle}
      toolbar={
        <>
          <SearchField label={texts.label} hint={texts.hint} value={query} onValueChange={search} />
          {/* A lista muda embaixo do campo sem dizer nada: a região viva diz quantas a busca achou. */}
          <LiveRegion hidden>{query.trim() && texts.found(found)}</LiveRegion>
        </>
      }
    >
      {/* A busca que não acha nada diz isso também à vista, embaixo das marcadas, que continuam no topo. */}
      {found === 0 && <p className="text-small text-ink-muted">{texts.found(0)}</p>}
      {more > 0 && <p className="text-meta text-ink-faint">{texts.more(more)}</p>}
    </ChoiceGroup>
  )
}
