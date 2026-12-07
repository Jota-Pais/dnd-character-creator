import { Button } from '../../../../../core/ui/actions/Button'
import { ChoiceFocus } from '../../../../../core/ui/choice/ChoiceFocus'
import { Callout } from '../../../../../core/ui/content/Callout'
import { FeatureList } from '../../../../../core/ui/content/FeatureList'
import { Note } from '../../../../../core/ui/content/Note'
import { ElementLabel } from '../../common/ElementLabel'
import { ElementPicks } from '../progression/ElementPicks'
import { withPeriod } from '../progression/powerView'
import type { ReadingView } from '../progression/reading'
import { ExpansionChoice } from './ExpansionChoice'
import type { ChosenParanormalView, SourcePending } from './sourceView'

export interface SourceChoiceProps {
  chosen: ChosenParanormalView
  /** O item que falta da fonte, quando ela é o primeiro da etapa. */
  target: SourcePending | null
  /** A lista e o escolhido trocaram de lugar por um toque: o foco vai ao nome do poder. */
  moved: boolean
  onBrowse: () => void
  onResist: (value: string) => void
  onTarget: (powerId: string, then: () => void) => void
  onTargetParam: (value: string) => void
  onRead: (reading: ReadingView | null) => void
  onClass: () => void
}

/**
 * O poder paranormal escolhido numa fonte, no lugar da lista: o nome, o "Trocar de poder", o aviso
 * de quando ele não vale aqui, o elemento, o texto, a linha Afinidade (a que vem depois em tom mais
 * fraco) e a escolha que ele abre: o elemento do Resistir a Elemento, o poder de outra classe da
 * Expansão de Conhecimento ou a nota do ritual do Aprender Ritual, que se escolhe na etapa Rituais.
 */
export function SourceChoice({ chosen, target, moved, onBrowse, onResist, onTarget, onTargetParam, onRead, onClass }: SourceChoiceProps) {
  return (
    <ChoiceFocus name={chosen.name} changeLabel="Trocar de poder" onChange={onBrowse} headingLevel={4} size="heading" autoFocus={moved}>
      {chosen.issue && (
        <div data-pending-target={target === 'issue' ? '' : undefined}>
          <Callout title="Este poder não vale aqui." text={chosen.issue}>
            <div>
              <Button onClick={onBrowse}>Escolher outro poder</Button>
            </div>
          </Callout>
        </div>
      )}
      {chosen.element && (
        <p className="font-sans text-meta text-ink-faint">
          Elemento: <ElementLabel element={chosen.element} />
        </p>
      )}
      {chosen.prerequisite && <p className="font-sans text-meta text-ink-faint">Pré-requisito: {withPeriod(chosen.prerequisite)}</p>}
      <p className="font-sans text-small text-ink-muted">{chosen.text}</p>
      {chosen.affinity && (
        <div className="grid gap-1">
          <FeatureList items={[{ name: 'Afinidade', text: chosen.affinity.text }]} later={!chosen.affinity.received} />
          <p className="font-sans text-meta text-ink-faint">{chosen.affinity.note}</p>
        </div>
      )}
      {chosen.resist && <ElementPicks choice={chosen.resist} pendingTarget={target === 'element'} onPick={onResist} />}
      {chosen.expansion && (
        <ExpansionChoice view={chosen.expansion} target={target} onPick={onTarget} onElement={onTargetParam} onRead={onRead} onClass={onClass} />
      )}
      {chosen.ritualNote && <Note>{chosen.ritualNote}</Note>}
    </ChoiceFocus>
  )
}
