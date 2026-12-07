import { useState } from 'react'
import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import { PowerChoice } from './PowerChoice'
import type { PowerSlotView } from './powerView'
import type { ReadingView } from './reading'

export interface PowerSlotProps {
  view: PowerSlotView
  /** O nome da classe: o título da seção ("Poder de Combatente"). */
  classLabel: string
  /** O espaço é o primeiro item que falta na etapa. */
  pendingTarget: boolean
  /** Grava o poder; `then` troca a lista pelo escolhido, depois da pergunta, quando há o que perder. */
  onPick: (powerId: string, then: () => void) => void
  onElement: (value: string) => void
  onRead: (reading: ReadingView) => void
}

/**
 * Um espaço de poder de classe numa seção que abre e fecha (DESIGN.md, Escolha), com o NEX, o estado e
 * o escolhido no botão. A que falta começa aberta; completar o espaço a fecha, com o foco no botão.
 */
export function PowerSlot({ view, classLabel, pendingTarget, onPick, onElement, onRead }: PowerSlotProps) {
  // A lista aberta pelo "Trocar de poder", com o poder do espaço marcado.
  const [browsing, setBrowsing] = useState(false)
  // Um toque já trocou a lista pelo escolhido (ou o contrário): o que monta depois leva o foco.
  const [moved, setMoved] = useState(false)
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
    >
      <PowerChoice
        view={view}
        label={`Poderes de ${classLabel} do NEX ${view.nex}%`}
        browsing={browsing}
        moved={moved}
        pendingTarget={pendingTarget}
        onBrowse={() => {
          setBrowsing(true)
          setMoved(true)
        }}
        onPick={powerId =>
          onPick(powerId, () => {
            setBrowsing(false)
            setMoved(true)
          })
        }
        onElement={onElement}
        onRead={onRead}
      />
    </CollapsibleChoice>
  )
}
