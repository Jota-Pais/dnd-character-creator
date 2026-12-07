import { countLabel } from '@rpg/rules/core/utils/text'
import { Callout } from '../../../../../core/ui/content/Callout'
import { SearchPicker, type SearchTexts } from '../../../../../core/ui/creator/SearchPicker'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { toMarkedItems } from '../../../../../core/ui/creator/markedItems'
import type { StepOption } from '../../../../../core/ui/creator/stepOption'
import type { OriginCatalogView } from './useOriginStepView'

export interface OriginCatalogProps {
  catalog: OriginCatalogView
  /** A origem da ficha, marcada na lista que o "Trocar de origem" abre. */
  chosen: string | null
  /** A etapa tem o que falta: a lista é o item do "Resolver agora". */
  pending: boolean
  /** A lista chegou por um toque (o "Trocar de origem"): o foco vai à origem marcada. */
  autoFocus: boolean
  onPick: (originId: string) => void
}

const SEARCH_TEXTS: SearchTexts = {
  label: 'Buscar origem',
  hint: 'Pelo nome ou por uma perícia que ela treina.',
  found: count => (count === 0 ? 'Nenhuma origem encontrada.' : `${countLabel(count, 'origem encontrada', 'origens encontradas')}.`),
  more: count => `Mais ${countLabel(count, 'origem', 'origens')}: busque pelo nome ou por uma perícia.`,
}

/**
 * A lista das 26 origens (Tabela 1.1), com a busca pelo nome ou pela perícia: cada uma diz as perícias
 * que treina e o começo do que ela é; com a Ajuda e os atributos distribuídos, o teste dessas perícias.
 * Tocar numa mostra só ela, e a seta só leva o foco.
 */
export function OriginCatalog({ catalog, chosen, pending, autoFocus, onPick }: OriginCatalogProps) {
  const fits = new Map(catalog.items.map(item => [item.id, item.fit]))
  const options: StepOption[] = catalog.items.map(item => ({
    value: item.id,
    name: item.name,
    line: item.line,
    note: item.note,
    checked: item.id === chosen,
  }))
  return (
    <>
      <StepIntro title="Escolha a origem" lead="O que você fazia antes da Ordem: treina 2 perícias e dá um poder." />
      {catalog.unknown && (
        <Callout title="Origem desconhecida." text={`A ficha guarda a origem "${catalog.unknown}", que este app não conhece: escolha outra da lista.`} />
      )}
      {catalog.help && <Callout tone="help" title="Ajuda ligada." text={catalog.help} />}
      {/* O "Resolver agora" da folha "Falta nesta etapa" traz o foco para cá: às origens, não à busca. */}
      <div data-pending-target={pending ? '' : undefined}>
        <SearchPicker
          label="Origens"
          kind="radio"
          activation="manual"
          autoFocus={autoFocus}
          options={options}
          limit={options.length}
          texts={SEARCH_TEXTS}
          toItems={shown =>
            toMarkedItems(shown.map(option => ({ ...option, suggested: false, badge: null, fit: fits.get(option.value) ?? null })))
          }
          onToggle={onPick}
        />
      </div>
    </>
  )
}
