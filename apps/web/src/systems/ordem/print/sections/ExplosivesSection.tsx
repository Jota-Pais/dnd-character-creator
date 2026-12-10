import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getSheetExplosives } from '@rpg/rules/systems/ordem/utils/sheetEffects'
import { PrintNote, PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintTable, type PrintColumn } from '../../../../core/ui/print/PrintLists'

const COLUMNS: readonly PrintColumn[] = [{ label: 'Item' }, { label: 'Alcance / Área' }, { label: 'Dano' }, { label: 'Resistência' }]

/**
 * Os explosivos, um por tipo com a contagem (quatro granadas iguais são o mesmo teste), com a DT do
 * teste de resistência já calculada (10 + limite de PE + atributo). Só aparece com explosivo.
 */
export function ExplosivesSection({ draft }: { draft: OrdemCharacterDraft }) {
  const explosives = getSheetExplosives(draft)
  if (explosives.length === 0) return null
  return (
    <PrintSection title="Explosivos">
      <PrintTable
        columns={COLUMNS}
        rows={explosives.map(e => [
          <strong className="font-semibold">
            {e.name}
            {e.count > 1 ? ` ×${e.count}` : ''}
          </strong>,
          `${e.range} · ${e.area}`,
          e.damage ?? '—',
          e.resistance ? `${e.resistance.skill} DT ${e.resistance.dt} — ${e.resistance.effect}` : '—',
        ])}
      />
      <PrintNote className="mt-1">Ação padrão para arremessar num ponto do alcance; afeta a área toda (sem teste de ataque).</PrintNote>
    </PrintSection>
  )
}
