import { useState } from 'react'
import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import { Callout } from '../../../../../core/ui/content/Callout'
import { Note } from '../../../../../core/ui/content/Note'
import { SegmentedControl } from '../../../../../core/ui/fields/SegmentedControl'
import { PowerChoice } from './PowerChoice'
import type { ReadingView } from './reading'
import { VersatilityTrilha } from './VersatilityTrilha'
import type { VersatilityMode, VersatilityView } from './versatilityView'

const MODES: readonly { value: VersatilityMode; label: string }[] = [
  { value: 'power', label: 'Poder de classe' },
  { value: 'trilha', label: 'Poder de outra trilha' },
]

export interface VersatilitySectionProps {
  view: VersatilityView
  classLabel: string
  pendingTarget: boolean
  /** Grava o poder ou a trilha; `then` troca a lista pelo escolhido, depois da pergunta, quando há o que perder. */
  onPickPower: (powerId: string, then: () => void) => void
  onPickTrilha: (trilhaId: string, then: () => void) => void
  onElement: (value: string) => void
  onRead: (reading: ReadingView) => void
  onReadTrilha: (trilhaId: string) => void
  onSkills: () => void
}

/**
 * A Versatilidade do NEX 50% numa seção que abre e fecha: o seletor do que ela dá (um poder da classe
 * ou o 1º poder de outra trilha) e, embaixo, a escolha do modo à vista. Olhar o outro modo não muda a
 * ficha: só escolher nele troca a escolha, e a nota diz o que a Versatilidade dá hoje.
 */
export function VersatilitySection({
  view, classLabel, pendingTarget, onPickPower, onPickTrilha, onElement, onRead, onReadTrilha, onSkills,
}: VersatilitySectionProps) {
  const [mode, setMode] = useState<VersatilityMode>(view.saved ?? 'power')
  const [browsing, setBrowsing] = useState(false)
  const [moved, setMoved] = useState(false)
  const browse = () => {
    setBrowsing(true)
    setMoved(true)
  }
  const showChosen = () => {
    setBrowsing(false)
    setMoved(true)
  }

  return (
    <CollapsibleChoice
      title="Versatilidade"
      meta={`NEX ${view.nex}%`}
      headingLevel={4}
      counter={view.counter}
      needsChange={view.needsChange}
      summary={view.summary}
      pendingTarget={pendingTarget}
      pendingInside
    >
      <div className="grid gap-4">
        {view.help && <Callout tone="help" title="Ajuda ligada." text={view.help} />}
        <SegmentedControl<VersatilityMode>
          label="O que a Versatilidade dá"
          options={MODES}
          value={mode}
          onValueChange={next => {
            setMode(next)
            setBrowsing(false)
            setMoved(false)
          }}
        />
        {view.saved !== null && view.saved !== mode && view.savedNote && <Note>{view.savedNote}</Note>}
        {mode === 'power' ? (
          <PowerChoice
            view={view.power}
            label={`Poderes de ${classLabel} para a Versatilidade`}
            browsing={browsing}
            moved={moved}
            pendingTarget={pendingTarget}
            onBrowse={browse}
            onPick={powerId => onPickPower(powerId, showChosen)}
            onElement={onElement}
            onRead={onRead}
          />
        ) : (
          <VersatilityTrilha
            view={view}
            browsing={browsing}
            moved={moved}
            pendingTarget={pendingTarget}
            onBrowse={browse}
            onPick={trilhaId => onPickTrilha(trilhaId, showChosen)}
            onRead={onReadTrilha}
            onSkills={onSkills}
          />
        )}
      </div>
    </CollapsibleChoice>
  )
}
