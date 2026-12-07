import type { RefObject } from 'react'
import { HpEntryForm } from './HpEntryForm'
import type { HpAction } from './hpEntry'
import { MaxHpSection } from './MaxHpSection'
import type { PlayView } from '../usePlayView'

/**
 * O conteúdo da folha de PV, sem o `Sheet` que o embrulha: na frente, o campo e o "Aplicar" do dano,
 * da cura e dos PV temporários, com o tipo do dano e as defesas; embaixo, o ajuste do PV máximo.
 */
export function HpSheetBody({ view, initialAction, inputRef, onApplied }: {
  view: PlayView
  /** O lado já escolhido ao abrir: o "−" do topo abre no Dano, o "+" na Cura. */
  initialAction: HpAction | null
  /** O campo do valor, para a folha pôr o foco nele ao abrir. */
  inputRef: RefObject<HTMLInputElement | null>
  /** Aplicado (não recusado): a folha fecha, e o PV novo e o aviso ficam à vista. */
  onApplied: () => void
}) {
  return (
    <div className="grid gap-6">
      <HpEntryForm view={view} initialAction={initialAction} inputRef={inputRef} onApplied={onApplied} />
      <MaxHpSection view={view} />
    </div>
  )
}
