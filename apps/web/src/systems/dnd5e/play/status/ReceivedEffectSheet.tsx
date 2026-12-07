import { useRef } from 'react'
import { Sheet, type SheetHandle } from '../../../../core/ui/layers/Sheet'
import { ReceivedEffectBody } from './ReceivedEffectBody'
import { useReceivedEffect } from './useReceivedEffect'
import type { PlayView } from '../usePlayView'

/**
 * "Recebeu uma magia?", numa folha só com os dois passos: a lista e, da magia que pede escolha, o
 * detalhe, com o nome dela no título e o "←" do cabeçalho de volta à lista (o voltar do Android
 * também; o Esc fecha). Marcar fecha a folha, e o foco volta ao "Recebeu uma magia?".
 */
export function ReceivedEffectSheet({ view, onClose }: { view: PlayView; onClose: () => void }) {
  const sheet = useRef<SheetHandle>(null)
  const flow = useReceivedEffect(view, { onMarked: onClose, focusTitle: () => sheet.current?.focusTitle() })
  return (
    <Sheet ref={sheet} title={flow.title} onClose={onClose} onBack={flow.back} backLabel="Voltar à lista de magias">
      <ReceivedEffectBody view={view} flow={flow} />
    </Sheet>
  )
}
