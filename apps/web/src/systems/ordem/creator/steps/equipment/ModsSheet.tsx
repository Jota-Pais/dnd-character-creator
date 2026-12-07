import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import { ChangeAnnouncer } from '../../../../../core/ui/layers/ChangeAnnouncer'
import { Sheet } from '../../../../../core/ui/layers/Sheet'
import { ElementLabel } from '../../common/ElementLabel'
import type { ModsSheetItem, ModsSheetView } from './modsSheetView'

export interface ModsSheetProps {
  view: ModsSheetView
  onToggleMod: (uid: string, value: string) => void
  onToggleCurse: (uid: string, curseId: string) => void
  onClose: () => void
}

/** O elemento e o preço da maldição, embaixo do texto dela. */
function curseExtra(item: ModsSheetItem) {
  if (!item.element && !item.price) return undefined
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-small">
      {item.element && <ElementLabel element={item.element} />}
      {item.price && <span className="text-ink-muted">Preço: {item.price}.</span>}
    </span>
  )
}

const toItem = (item: ModsSheetItem, extra?: ModsSheetItem) => ({
  value: item.value,
  name: item.name,
  line: item.line || undefined,
  extra: extra ? curseExtra(extra) : undefined,
  checked: item.checked,
  disabled: item.disabled,
  reason: item.reason,
})

/**
 * A folha "Modificar" da unidade: as modificações e as maldições que valem para o item, cada uma com
 * o texto do livro. Marcar o que sobe a categoria além do que a patente libera, ou além de IV, fica
 * apagado com o motivo; desmarcar sempre pode. A categoria nova é dita a cada toque.
 */
export function ModsSheet({ view, onToggleMod, onToggleCurse, onClose }: ModsSheetProps) {
  return (
    <Sheet title={`Modificar ${view.label}`} onClose={onClose}>
      <div className="grid gap-5">
        <div className="grid gap-0.5">
          <p className="text-body font-semibold text-ink">{view.category}</p>
          {view.breakdown && <p className="text-meta text-ink-faint">{view.breakdown}</p>}
          <ChangeAnnouncer text={`${view.label}: ${view.category}`} />
        </div>
        {view.modifiable && (
          <ChoiceGroup
            title="Modificações"
            kind="checkbox"
            description="Cada uma sobe a categoria do item em I."
            items={view.mods.map(item => toItem(item))}
            onToggle={value => onToggleMod(view.uid, value)}
          />
        )}
        {view.curses.length > 0 ? (
          <ChoiceGroup
            title="Maldições"
            kind="checkbox"
            description={view.cursesNote ?? 'A primeira sobe a categoria do item em II; cada uma das outras, em I (p. 144).'}
            items={view.curses.map(item => toItem(item, item))}
            onToggle={value => onToggleCurse(view.uid, value)}
          />
        ) : (
          view.cursesNote && <p className="text-small text-ink-muted">{view.cursesNote}</p>
        )}
      </div>
    </Sheet>
  )
}
