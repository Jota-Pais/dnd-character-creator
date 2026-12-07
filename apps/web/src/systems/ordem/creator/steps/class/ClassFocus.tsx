import { ChoiceFocus } from '../../../../../core/ui/choice/ChoiceFocus'
import { Callout } from '../../../../../core/ui/content/Callout'
import { FeatureList } from '../../../../../core/ui/content/FeatureList'
import { GainList } from '../../../../../core/ui/content/GainList'
import { Note } from '../../../../../core/ui/content/Note'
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
 * A classe escolhida, no lugar da lista: o nome com o "Trocar de classe", o que ela é, a conta da Ajuda,
 * o "Você ganha" (o fixo em texto, a habilidade e a progressão até o NEX da ficha) e as próximas linhas
 * da progressão, menores. Embaixo, onde ficam as escolhas que ela abre.
 */
export function ClassFocus({ focus, autoFocus, onChange }: ClassFocusProps) {
  return (
    <>
      <ChoiceFocus name={focus.name} changeLabel="Trocar de classe" onChange={onChange} autoFocus={autoFocus}>
        <p className="text-lead text-ink-muted">{focus.lead}</p>
        {focus.help && (
          <Callout tone="help" title="Ajuda ligada." text={focus.help.text}>
            <GainList items={focus.help.gains} />
          </Callout>
        )}
        <StepSection title={focus.gainsTitle}>
          <GainList items={focus.gains} />
          <FeatureList items={focus.features} />
        </StepSection>
        {focus.later.length > 0 && (
          <StepSection title="Nos próximos NEX">
            <FeatureList later items={focus.later.map(name => ({ name }))} />
          </StepSection>
        )}
      </ChoiceFocus>
      {focus.notes.map(note => (
        <Note key={note}>{note}</Note>
      ))}
    </>
  )
}
