import { ChoiceFocus } from '../../../../../core/ui/choice/ChoiceFocus'
import { Callout } from '../../../../../core/ui/content/Callout'
import { FeatureList } from '../../../../../core/ui/content/FeatureList'
import { GainList } from '../../../../../core/ui/content/GainList'
import { Note } from '../../../../../core/ui/content/Note'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import type { OriginFocusView } from './useOriginStepView'

export interface OriginFocusProps {
  focus: OriginFocusView
  /** A origem chegou por um toque (a escolha na lista): o foco vai ao nome dela, porque a lista sumiu. */
  autoFocus: boolean
  /** O "Trocar de origem", que volta à lista. */
  onChange: () => void
}

/**
 * A origem escolhida, no lugar da lista: o nome com o "Trocar de origem", o que ela é e o "Você ganha"
 * (as perícias, em texto, e o poder, com o nome e o texto). Embaixo, onde ficam as escolhas que ela abre.
 */
export function OriginFocus({ focus, autoFocus, onChange }: OriginFocusProps) {
  return (
    <>
      <ChoiceFocus name={focus.name} changeLabel="Trocar de origem" onChange={onChange} autoFocus={autoFocus}>
        <p className="text-lead text-ink-muted">{focus.lead}</p>
        {focus.help && <Callout tone="help" title="Ajuda ligada." text={focus.help} />}
        <StepSection title="Você ganha">
          <GainList items={focus.gains} />
          <FeatureList items={focus.features} />
        </StepSection>
      </ChoiceFocus>
      {focus.notes.map(note => (
        <Note key={note}>{note}</Note>
      ))}
    </>
  )
}
