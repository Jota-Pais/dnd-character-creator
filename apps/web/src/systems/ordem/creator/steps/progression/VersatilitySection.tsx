import { useState } from 'react'
import { useCatalogFocus } from '../../../../../core/ui/choice/catalogFocus'
import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import { Callout } from '../../../../../core/ui/content/Callout'
import { Note } from '../../../../../core/ui/content/Note'
import { SegmentedControl } from '../../../../../core/ui/fields/SegmentedControl'
import type { ReadingView } from '../common/reading'
import { PowerChoice } from './PowerChoice'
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
  /** Outro item que falta vem antes: a seção espera a vez, fechada (a lista abre uma por vez). */
  queued: boolean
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
  view, classLabel, pendingTarget, queued, onPickPower, onPickTrilha, onElement, onRead, onReadTrilha, onSkills,
}: VersatilitySectionProps) {
  const [mode, setMode] = useState<VersatilityMode>(view.saved ?? 'power')
  const { browsing, moved, browse, showChosen, reset } = useCatalogFocus()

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
      queued={queued}
    >
      <div className="grid gap-4">
        {view.help && <Callout tone="help" title="Ajuda ligada." text={view.help} />}
        <SegmentedControl<VersatilityMode>
          label="O que a Versatilidade dá"
          options={MODES}
          value={mode}
          onValueChange={next => {
            setMode(next)
            // O seletor fica com o foco: o escolhido do outro modo entra sem tomá-lo.
            reset()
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
