import { useRef } from 'react'
import { Sheet } from '../../../../core/ui/layers/Sheet'
import type { PlayView } from '../usePlayView'
import type { HpAction } from './hpEntry'
import { HpSheetBody } from './HpSheetBody'

/**
 * A folha de PV, aberta pelo "−" ou pelo "+" do topo: já no Dano ou na Cura, com o foco no campo (no
 * celular, o teclado abre no mesmo toque). Digitar e "Aplicar" fecham a folha: o PV novo fica à vista
 * no topo, e o aviso da ação (a concentração, a queda a 0 PV) no pé, que a folha cobriria. Os PV
 * temporários, o tipo do dano e o ajuste do PV máximo ficam dentro dela (`HpSheetBody`).
 */
export function HpSheet({ view, action, onClose, onFocusAway }: {
  view: PlayView
  action: HpAction
  onClose: () => void
  /** Quem abriu sumiu com a ação (o "−" e o "+" saem com a morte): a tela diz para onde vai o foco. */
  onFocusAway?: () => void
}) {
  const fieldRef = useRef<HTMLInputElement>(null)
  return (
    <Sheet title="Pontos de vida" onClose={onClose} onFocusAway={onFocusAway} initialFocus={fieldRef}>
      <HpSheetBody view={view} initialAction={action} inputRef={fieldRef} onApplied={onClose} />
    </Sheet>
  )
}
