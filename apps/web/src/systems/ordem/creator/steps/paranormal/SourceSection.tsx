import { useState } from 'react'
import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import { Callout } from '../../../../../core/ui/content/Callout'
import { Note } from '../../../../../core/ui/content/Note'
import { ElementLabel } from '../../common/ElementLabel'
import { PowerPicker, type PickerOption } from '../progression/PowerPicker'
import type { ReadingView } from '../progression/reading'
import { PARANORMAL_POWER_SEARCH } from '../progression/searchTexts'
import { SourceChoice } from './SourceChoice'
import { paranormalReading, sourcePhrase, type ParanormalOptionView, type SourceView } from './sourceView'

/** A opção para o seletor: o elemento (ou "Geral"), o pré-requisito e a 2ª escolha, embaixo do texto. */
function toPickerOption(option: ParanormalOptionView): PickerOption {
  if (!option.text) return option
  return {
    ...option,
    extra: (
      <span className="flex flex-wrap items-center gap-x-3 text-meta text-ink-faint">
        {option.element ? <ElementLabel element={option.element} /> : <span>Geral</span>}
        {option.note && <span>{option.note}</span>}
        {option.secondPick && <span>2ª escolha: recebe a linha Afinidade.</span>}
      </span>
    ),
  }
}

export interface SourceSectionProps {
  view: SourceView
  /** A fonte é o primeiro item que falta da etapa. */
  pendingTarget: boolean
  /** Grava o poder; `then` troca a lista pelo escolhido, depois da pergunta, quando há o que perder. */
  onPick: (powerId: string, then: () => void) => void
  onResist: (value: string) => void
  onTarget: (powerId: string, then: () => void) => void
  onTargetParam: (value: string) => void
  onRead: (reading: ReadingView | null) => void
  onClass: () => void
}

/**
 * Uma fonte de poder paranormal numa seção que abre e fecha: a lista dos poderes, com a busca, o
 * elemento de cada um e o motivo de cada bloqueio, e, escolhido, só ele (`SourceChoice`).
 */
export function SourceSection({ view, pendingTarget, onPick, onResist, onTarget, onTargetParam, onRead, onClass }: SourceSectionProps) {
  // A lista aberta pelo "Trocar de poder", com o poder da ficha marcado.
  const [browsing, setBrowsing] = useState(false)
  // Um toque já trocou a lista pelo escolhido (ou o contrário): o que monta depois leva o foco.
  const [moved, setMoved] = useState(false)
  const target = pendingTarget ? view.pending : null

  return (
    <CollapsibleChoice
      title={view.title}
      meta={view.meta}
      headingLevel={3}
      counter={view.counter}
      needsChange={view.needsChange}
      summary={view.summary}
      pendingTarget={pendingTarget}
      pendingInside
    >
      <div className="grid gap-4">
        {view.originNote && <Note>{view.originNote}</Note>}
        {view.help && <Callout tone="help" title="Ajuda ligada." text={view.help} />}
        {!view.chosen || browsing ? (
          <PowerPicker
            label={`Poderes paranormais para ${sourcePhrase(view.key, view.nex)}`}
            options={view.options.map(toPickerOption)}
            texts={PARANORMAL_POWER_SEARCH}
            pendingTarget={pendingTarget}
            autoFocus={browsing && moved}
            onPick={powerId =>
              onPick(powerId, () => {
                setBrowsing(false)
                setMoved(true)
              })
            }
            onRead={powerId => onRead(paranormalReading(powerId))}
          />
        ) : (
          <SourceChoice
            chosen={view.chosen}
            target={target}
            moved={moved}
            onBrowse={() => {
              setBrowsing(true)
              setMoved(true)
            }}
            onResist={onResist}
            onTarget={onTarget}
            onTargetParam={onTargetParam}
            onRead={onRead}
            onClass={onClass}
          />
        )}
      </div>
    </CollapsibleChoice>
  )
}
