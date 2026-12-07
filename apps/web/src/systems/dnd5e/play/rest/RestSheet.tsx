import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Sheet, type SheetHandle } from '../../../../core/ui/layers/Sheet'
import { usePlayStore, type RestPanel } from '../../stores/playStore'
import { RestBody, type RestKind } from './RestBody'
import type { PlayTabProps } from '../usePlayView'

const TITLES: Record<RestPanel, string> = { choose: 'Descanso', short: 'Descanso curto', long: 'Descanso longo' }

/**
 * A folha do descanso, montada na casca do jogo: abre de qualquer aba (o "Descansar" da aba Estado,
 * o chip do topo) pelo `setRestPanel('choose')` do playStore, que guarda o passo aberto e o rascunho
 * do curto. O descanso escolhido abre como passo de dentro dela: o "←" e o voltar do Android voltam à
 * escolha (o rascunho do curto vai junto), e no primeiro passo fecham a folha. O "Concluir", o
 * "Cancelar", o Esc e a cortina fecham, e o foco volta a quem a abriu.
 */
export function RestSheet({ view }: { view: PlayTabProps }) {
  const panel = usePlayStore(s => s.restPanel)
  if (!panel) return null
  return <OpenRestSheet view={view} panel={panel} />
}

function OpenRestSheet({ view, panel }: { view: PlayTabProps; panel: RestPanel }) {
  const setPanel = usePlayStore(s => s.setRestPanel)
  const sheetRef = useRef<SheetHandle>(null)
  // O descanso de onde se voltou: na escolha, o foco volta ao cartão dele.
  const [returnTo, setReturnTo] = useState<RestKind | null>(null)
  const close = () => setPanel(null)

  // O cartão tocado sai com a escolha: o foco vai ao título do passo novo (nunca a um campo, que
  // abriria o teclado do celular).
  function choose(rest: RestKind) {
    flushSync(() => setPanel(rest))
    sheetRef.current?.focusTitle()
  }

  function back() {
    if (panel === 'choose') return
    setReturnTo(panel)
    setPanel('choose')
  }

  return (
    <Sheet
      ref={sheetRef}
      title={TITLES[panel]}
      onClose={close}
      onBack={panel === 'choose' ? undefined : back}
      backLabel="Voltar aos descansos"
      onFocusAway={focusOpenTab}
    >
      <RestBody view={view} panel={panel} returnTo={returnTo} onChoose={choose} onClose={close} />
    </Sheet>
  )
}

/** Quem abriu a folha sumiu enquanto ela estava aberta: o foco vai à aba aberta, nunca ao body. */
function focusOpenTab() {
  document.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus()
}
