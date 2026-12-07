import { useCatalogFocus } from '../../../../../core/ui/choice/catalogFocus'
import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import type { ReadingView } from '../common/reading'
import { PowerChoice } from './PowerChoice'
import type { PowerSlotView } from './powerView'

export interface PowerSlotProps {
  view: PowerSlotView
  /** O nome da classe: o título da seção ("Poder de Combatente"). */
  classLabel: string
  /** O espaço é o primeiro item que falta na etapa. */
  pendingTarget: boolean
  /** Outro item que falta vem antes: este espera a vez, fechado (a lista abre uma por vez). */
  queued: boolean
  /** Grava o poder; `then` troca a lista pelo escolhido, depois da pergunta, quando há o que perder. */
  onPick: (powerId: string, then: () => void) => void
  onElement: (value: string) => void
  onRead: (reading: ReadingView) => void
}

/**
 * Um espaço de poder de classe numa seção que abre e fecha (DESIGN.md, Escolha), com o NEX, o estado e
 * o escolhido no botão. A que falta começa aberta, se for a vez dela; completar o espaço a fecha, com o
 * foco no botão.
 */
export function PowerSlot({ view, classLabel, pendingTarget, queued, onPick, onElement, onRead }: PowerSlotProps) {
  // A lista aberta pelo "Trocar de poder", com o poder do espaço marcado.
  const { browsing, moved, browse, showChosen } = useCatalogFocus()
  return (
    <CollapsibleChoice
      title={`Poder de ${classLabel}`}
      meta={`NEX ${view.nex}%`}
      headingLevel={4}
      counter={view.counter}
      needsChange={view.needsChange}
      summary={view.summary}
      pendingTarget={pendingTarget}
      pendingInside
      queued={queued}
    >
      <PowerChoice
        view={view}
        label={`Poderes de ${classLabel} do NEX ${view.nex}%`}
        browsing={browsing}
        moved={moved}
        pendingTarget={pendingTarget}
        onBrowse={browse}
        onPick={powerId => onPick(powerId, showChosen)}
        onElement={onElement}
        onRead={onRead}
      />
    </CollapsibleChoice>
  )
}
