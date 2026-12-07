import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import { Callout } from '../../../../../core/ui/content/Callout'
import { ElementPicks } from '../progression/ElementPicks'
import type { AffinityView } from './affinityView'

export interface AffinitySectionProps {
  view: AffinityView
  /** O elemento de afinidade é o primeiro item que falta da etapa. */
  pendingTarget: boolean
  onPick: (value: string) => void
}

/**
 * A afinidade do NEX 50%, numa seção que abre e fecha, entre os poderes, onde o NEX a põe: o estado
 * (conexão ou afinidade, e com que Transcender ela veio) e os quatro elementos, com o ícone e o nome.
 */
export function AffinitySection({ view, pendingTarget, onPick }: AffinitySectionProps) {
  return (
    <CollapsibleChoice
      title="Afinidade"
      meta={`NEX ${view.nex}%`}
      headingLevel={3}
      counter={view.counter}
      needsChange={view.needsChange}
      summary={view.summary}
      pendingTarget={pendingTarget}
      pendingInside
    >
      <div className="grid gap-4">
        <p className="font-sans text-small text-ink-muted">{view.state}</p>
        {view.help && <Callout tone="help" title="Ajuda ligada." text={view.help} />}
        <ElementPicks choice={view.choice} titled={false} pendingTarget={pendingTarget} onPick={onPick} />
      </div>
    </CollapsibleChoice>
  )
}
