import { useState } from 'react'
import { Button } from '../../../../../core/ui/actions/Button'
import { ChoiceFocus } from '../../../../../core/ui/choice/ChoiceFocus'
import { Callout } from '../../../../../core/ui/content/Callout'
import { Note } from '../../../../../core/ui/content/Note'
import { ElementPicks } from '../progression/ElementPicks'
import { PowerPicker, type PickerOption } from '../progression/PowerPicker'
import { withPeriod, type PowerOptionView } from '../progression/powerView'
import type { ReadingView } from '../progression/reading'
import { EXPANSION_SEARCH } from '../progression/searchTexts'
import { expansionReading, type ExpansionView } from './expansionView'
import type { SourcePending } from './sourceView'

/** A opção para o seletor: a classe dona e o pré-requisito embaixo do texto. */
function toPickerOption(option: PowerOptionView): PickerOption {
  return { ...option, extra: option.note ? <span className="text-meta text-ink-faint">{option.note}</span> : undefined }
}

const isExpansionPending = (target: SourcePending | null) =>
  target === 'target' || target === 'target-element' || target === 'target-issue'

export interface ExpansionChoiceProps {
  view: ExpansionView
  /** O item que falta da fonte: o poder de outra classe, o elemento dele ou o aviso de que ele não vale. */
  target: SourcePending | null
  /** Grava o poder; `then` troca a lista pelo escolhido, depois da pergunta, quando há o que perder. */
  onPick: (powerId: string, then: () => void) => void
  onElement: (value: string) => void
  onRead: (reading: ReadingView | null) => void
  onClass: () => void
}

/**
 * O poder de outra classe da Expansão de Conhecimento (p. 114), dentro do poder escolhido: a lista
 * dos poderes das outras classes, com a busca, o motivo de cada bloqueio e o "Ler"; escolhido, só ele,
 * com o elemento que ele pede e o "Trocar". Sem a classe, não há "outra classe": o botão leva à Classe.
 */
export function ExpansionChoice({ view, target, onPick, onElement, onRead, onClass }: ExpansionChoiceProps) {
  const [browsing, setBrowsing] = useState(false)
  const [moved, setMoved] = useState(false)
  const browse = () => {
    setBrowsing(true)
    setMoved(true)
  }

  if (view.noClass) {
    return (
      <div data-pending-target={target === 'target' ? '' : undefined}>
        <Callout title="Falta a classe." text="A Expansão de Conhecimento ensina um poder de outra classe: escolha a sua antes.">
          <div>
            <Button onClick={onClass}>Escolher a classe</Button>
          </div>
        </Callout>
      </div>
    )
  }

  const { chosen } = view
  if (!chosen || browsing) {
    return (
      <PowerPicker
        label="Poderes de outra classe"
        heading={{ title: 'Poder de outra classe', level: 5, counter: { chosen: view.summary ? 1 : 0, total: 1 }, needsChange: view.needsChange }}
        options={view.options.map(toPickerOption)}
        texts={EXPANSION_SEARCH}
        pendingTarget={isExpansionPending(target)}
        autoFocus={browsing && moved}
        onPick={powerId =>
          onPick(powerId, () => {
            setBrowsing(false)
            setMoved(true)
          })
        }
        onRead={powerId => onRead(expansionReading(powerId))}
      />
    )
  }

  return (
    <ChoiceFocus name={chosen.name} changeLabel="Trocar de poder de outra classe" onChange={browse} headingLevel={5} size="heading" autoFocus={moved}>
      <p className="font-sans text-meta text-ink-faint">{chosen.classes}</p>
      {chosen.issue && (
        <div data-pending-target={target === 'target-issue' ? '' : undefined}>
          <Callout title="Este poder de outra classe não vale aqui." text={chosen.issue}>
            <div>
              <Button onClick={browse}>Escolher outro poder de outra classe</Button>
            </div>
          </Callout>
        </div>
      )}
      {chosen.prerequisite && <p className="font-sans text-meta text-ink-faint">Pré-requisito: {withPeriod(chosen.prerequisite)}</p>}
      <p className="font-sans text-small text-ink-muted">{chosen.text}</p>
      {chosen.element && <ElementPicks choice={chosen.element} pendingTarget={target === 'target-element'} onPick={onElement} />}
      {chosen.elsewhere && <Note>{chosen.elsewhere}</Note>}
    </ChoiceFocus>
  )
}
