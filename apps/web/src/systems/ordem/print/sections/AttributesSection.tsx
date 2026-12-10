import type { AttributeId } from '@rpg/rules/systems/ordem/types/attribute'
import type { OrdemAttributes } from '@rpg/rules/systems/ordem/types/character'
import { ATTRIBUTE_ABBREV, getAttribute } from '@rpg/rules/systems/ordem/utils/attributeUtils'
import { PrintGrid, PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintStat } from '../../../../core/ui/print/PrintNumbers'

/**
 * O lugar de cada atributo no pentágono, numa grade de seis colunas: cada caixa ocupa duas, e o
 * centro dela fica num vértice. A ordem é a da Ficha de Agente: Agilidade em cima, Força e Intelecto
 * dos lados, Presença e Vigor embaixo.
 */
const PENTAGON: readonly [AttributeId, string][] = [
  ['agility', 'col-span-2 col-start-3 row-start-1'],
  ['strength', 'col-span-2 col-start-1 row-start-2'],
  ['intellect', 'col-span-2 col-start-5 row-start-2'],
  ['presence', 'col-span-2 col-start-2 row-start-3'],
  ['vigor', 'col-span-2 col-start-4 row-start-3'],
]

/** Os atributos no pentágono, o arranjo do Ordem: o nome, o valor e a sigla que as perícias usam. */
export function AttributesSection({ attributes }: { attributes: OrdemAttributes }) {
  return (
    <PrintSection title="Atributos">
      <PrintGrid cols={6} className="mx-auto max-w-xs">
        {PENTAGON.map(([id, place]) => (
          <PrintStat key={id} label={getAttribute(id)?.name ?? ATTRIBUTE_ABBREV[id]} value={attributes[id]} note={ATTRIBUTE_ABBREV[id]} className={place} />
        ))}
      </PrintGrid>
    </PrintSection>
  )
}
