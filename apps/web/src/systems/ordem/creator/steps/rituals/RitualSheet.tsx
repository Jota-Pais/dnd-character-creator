import type { OrdemElement } from '@rpg/rules/systems/ordem/types/ritual'
import { GainList } from '../../../../../core/ui/content/GainList'
import { Sheet } from '../../../../../core/ui/layers/Sheet'
import { useOrdemStore } from '../../../stores/characterStore'
import { RitualElements } from './RitualLine'
import { describeCircle, getRitualSheetView } from './ritualText'

/**
 * O texto inteiro do ritual, numa folha (o "Ler" da lista): o círculo e o elemento, a ficha técnica
 * do livro com o custo e a DT da ficha, e o efeito em parágrafos, como o livro o diagrama: as opções
 * do efeito, quando o ritual manda escolher uma, o Discente e o Verdadeiro. Ler não marca nada; o foco
 * volta ao "Ler" ao fechar.
 */
export function RitualSheet({ ritualId, element, onClose }: { ritualId: string; element: OrdemElement | null; onClose: () => void }) {
  const draft = useOrdemStore(state => state.draft)
  const view = getRitualSheetView(draft, ritualId, element)
  if (!view) return null
  return (
    <Sheet title={view.name} onClose={onClose}>
      <div className="grid gap-4 font-sans">
        <p className="text-small text-ink-muted">
          Ritual de {describeCircle(view.circle)} · <RitualElements elements={view.elements} />
        </p>
        <GainList items={view.rows} />
        <div className="grid gap-2 text-body text-ink">
          {view.paragraphs.map((paragraph, index) => (
            <p key={`${index}-${paragraph.slice(0, 24)}`}>{paragraph}</p>
          ))}
        </div>
      </div>
    </Sheet>
  )
}
