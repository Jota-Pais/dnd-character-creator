import { ListFilter } from 'lucide-react'
import { Button } from '../../core/ui/actions/Button'
import { ChoiceGroup } from '../../core/ui/choice/ChoiceGroup'
import { SearchField } from '../../core/ui/fields/SearchField'
import { LiveRegion } from '../../core/ui/layers/LiveRegion'
import { GROUP_BY_OPTIONS, SORT_BY_OPTIONS } from './galleryGrouping'
import type { GalleryView } from './useGalleryView'

/** Quantas fichas a busca achou, para o leitor de tela: a lista muda embaixo do campo sem dizer nada. */
function describeFound(shown: number): string {
  if (shown === 0) return 'Nenhuma ficha encontrada.'
  return shown === 1 ? '1 ficha encontrada.' : `${shown} fichas encontradas.`
}

/**
 * O "Filtrar" da lista de personagens (docs/ux/arquitetura.md): a busca pelo nome, o agrupar e o
 * ordenar, atrás de um botão que só aparece com muitas fichas e abre o painel no lugar, acima da
 * lista. Fechar o painel limpa o filtro (`useGalleryView`).
 */
export function GalleryFilter({ filter, shown }: { filter: GalleryView['filter']; shown: number }) {
  return (
    <div className="grid gap-3">
      <div className="flex justify-end">
        <Button variant="ghost" icon={<ListFilter size={18} strokeWidth={1.75} />} {...filter.button}>
          Filtrar
        </Button>
      </div>
      {/* O `hidden` fica num invólucro sem `display` próprio: a grade de dentro não o desfaz. */}
      <div {...filter.panel}>
        <div className="grid gap-4">
          <SearchField label="Buscar pelo nome" value={filter.query} onValueChange={filter.setQuery} />
          <LiveRegion hidden>{filter.query.trim() && describeFound(shown)}</LiveRegion>
          <ChoiceGroup
            title="Agrupar"
            headingLevel={2}
            kind="radio"
            layout="picks"
            items={GROUP_BY_OPTIONS.map(option => ({ value: option.value, name: option.label, checked: option.value === filter.groupBy }))}
            onToggle={filter.setGroupBy}
          />
          <ChoiceGroup
            title="Ordenar"
            headingLevel={2}
            kind="radio"
            layout="picks"
            items={SORT_BY_OPTIONS.map(option => ({ value: option.value, name: option.label, checked: option.value === filter.sortBy }))}
            onToggle={filter.setSortBy}
          />
        </div>
      </div>
    </div>
  )
}
