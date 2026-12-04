import { useState } from 'react'
import { ChoiceGroup, type ChoiceGroupProps } from '../../../../../core/ui/choice/ChoiceGroup'
import { SearchField } from '../../../../../core/ui/fields/SearchField'
import { LiveRegion } from '../../../../../core/ui/layers/LiveRegion'
import { toChoiceItems } from './choiceItems'
import { getVisibleChoices, pinChecked } from './searchChoices'
import type { StepOption } from './stepOption'

/** Quantas aparecem além das marcadas: a lista inteira são até as 361 magias do jogo. */
export const SHOWN_SPELLS = 20

/** O `Omit` que guarda a união (o título à vista ou só o nome do grupo). */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

export type SpellPickerProps = DistributiveOmit<ChoiceGroupProps<string>, 'items' | 'onToggle' | 'layout' | 'toolbar' | 'children'> & {
  options: readonly StepOption[]
  onToggle: (value: string) => void
}

/** Quantas a busca achou, para o leitor de tela: a lista muda embaixo do campo sem dizer nada. */
function describeFound(found: number): string {
  if (found === 0) return 'Nenhuma magia encontrada.'
  return found === 1 ? '1 magia encontrada.' : `${found} magias encontradas.`
}

/**
 * A escolha entre muitas magias (os Segredos Mágicos, os truques do Livro das Sombras): o grupo de
 * escolha com a busca em cima das opções (DESIGN.md, Escolha). As marcadas ficam no topo, e depois
 * vêm as que a busca acha, até `SHOWN_SPELLS`; o resto pede uma busca mais justa. Marcar não muda a
 * ordem: as do topo só se refazem quando a busca muda, e o foco não pula com o toque.
 */
export function SpellPicker({ options, onToggle, ...group }: SpellPickerProps) {
  const [query, setQuery] = useState('')
  const [pinned, setPinned] = useState(() => pinChecked(options))
  const { shown, found, more } = getVisibleChoices(options, query, pinned, SHOWN_SPELLS)

  function search(next: string) {
    setQuery(next)
    setPinned(pinChecked(options))
  }

  return (
    <ChoiceGroup
      {...group}
      items={toChoiceItems(shown)}
      onToggle={onToggle}
      toolbar={
        <>
          <SearchField
            label="Buscar magia"
            hint='Pelo nome, pelo nível ("2º nível") ou pela classe ("Bardo").'
            value={query}
            onValueChange={search}
          />
          <LiveRegion hidden>{query.trim() && describeFound(found)}</LiveRegion>
        </>
      }
    >
      {/* A busca que não acha nada diz isso também à vista, embaixo das marcadas, que continuam no topo. */}
      {found === 0 && <p className="text-small text-ink-muted">Nenhuma magia encontrada.</p>}
      {more > 0 && (
        <p className="text-meta text-ink-faint">
          {more === 1 ? 'Mais 1 magia' : `Mais ${more} magias`}: busque pelo nome, pelo nível ou pela classe.
        </p>
      )}
    </ChoiceGroup>
  )
}
