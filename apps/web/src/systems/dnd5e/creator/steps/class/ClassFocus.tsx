import { ChoiceFocus } from '../../../../../core/ui/choice/ChoiceFocus'
import { Callout } from '../../../../../core/ui/content/Callout'
import { FeatureList } from '../../../../../core/ui/content/FeatureList'
import { GainList } from '../../../../../core/ui/content/GainList'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import type { ClassFocusView } from './useClassStepView'

export interface ClassFocusProps {
  focus: ClassFocusView
  /** A classe chegou por um toque (a escolha na lista): o foco vai ao nome dela, porque a lista sumiu. */
  autoFocus: boolean
  /** O "Trocar de classe", que volta à lista. */
  onChange: () => void
}

/**
 * A classe escolhida, no lugar da lista (o protótipo, sClasse): o nome com o "Trocar de classe", o
 * que ela é, o "Você ganha" com as características de agora e os próximos níveis. As escolhas que ela
 * abre vêm depois, em `ClassChoices`.
 */
export function ClassFocus({ focus, autoFocus, onChange }: ClassFocusProps) {
  return (
    <ChoiceFocus name={focus.name} changeLabel="Trocar de classe" onChange={onChange} autoFocus={autoFocus}>
      <p className="text-lead text-ink-muted">{focus.lead}</p>
      {focus.helpNote && <Callout tone="help" title="Ajuda ligada." text={focus.helpNote} />}
      <StepSection title={focus.gainsTitle}>
        <GainList items={focus.gains} />
        {focus.features.length > 0 && (
          <FeatureList
            items={focus.features.map(feature => ({
              name: feature.name,
              text: feature.choiceBelow ? (
                <>
                  {feature.text} <span className="text-meta text-ink-faint">Escolha abaixo.</span>
                </>
              ) : (
                feature.text
              ),
            }))}
          />
        )}
      </StepSection>
      {focus.later.length > 0 && (
        <StepSection title="Nos próximos níveis">
          <FeatureList later items={focus.later.map(name => ({ name }))} />
        </StepSection>
      )}
    </ChoiceFocus>
  )
}
