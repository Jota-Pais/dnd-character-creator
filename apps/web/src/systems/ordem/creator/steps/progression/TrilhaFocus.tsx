import { ChoiceFocus } from '../../../../../core/ui/choice/ChoiceFocus'
import { Callout } from '../../../../../core/ui/content/Callout'
import { FeatureList } from '../../../../../core/ui/content/FeatureList'
import { Note } from '../../../../../core/ui/content/Note'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import { withPeriod } from '../common/powerOption'
import { TrilhaIssueCallout } from './TrilhaIssueCallout'
import type { TrilhaFocusView } from './trilhaView'

export interface TrilhaFocusProps {
  focus: TrilhaFocusView
  help: string | null
  /** A trilha que não vale é o primeiro item que falta: o aviso dela leva a marca. */
  pendingTarget: boolean
  /** A trilha chegou por um toque (a escolha na lista): o foco vai ao nome dela, porque a lista sumiu. */
  autoFocus: boolean
  /** O "Trocar de trilha", que volta à lista. */
  onBrowse: () => void
  onSkills: () => void
}

/**
 * A trilha escolhida, no lugar da lista: o nome com o "Trocar de trilha", o que ela é, o requisito, o
 * que ela já dá no NEX da ficha e, mais apagado, o que vem nos próximos NEX. As escolhas que ela abre
 * em outra etapa (os rituais, a arma favorita) ficam numa nota.
 */
export function TrilhaFocus({ focus, help, pendingTarget, autoFocus, onBrowse, onSkills }: TrilhaFocusProps) {
  return (
    <ChoiceFocus name={focus.name} changeLabel="Trocar de trilha" onChange={onBrowse} autoFocus={autoFocus}>
      <p className="font-sans text-lead text-ink-muted">{focus.lead}</p>
      {focus.requirement && <p className="font-sans text-meta text-ink-faint">Requisito: {withPeriod(focus.requirement)}</p>}
      {focus.issue && <TrilhaIssueCallout issue={focus.issue} pendingTarget={pendingTarget} onBrowse={onBrowse} onSkills={onSkills} />}
      {help && <Callout tone="help" title="Ajuda ligada." text={help} />}
      {focus.reached.length > 0 && (
        <StepSection title="Você ganha">
          <FeatureList items={focus.reached} />
        </StepSection>
      )}
      {focus.later.length > 0 && (
        <StepSection title="Nos próximos NEX">
          <FeatureList items={focus.later} later />
        </StepSection>
      )}
      {focus.notes.map(note => (
        <Note key={note}>{note}</Note>
      ))}
    </ChoiceFocus>
  )
}
