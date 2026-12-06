import { ChoiceFocus } from '../../../../../core/ui/choice/ChoiceFocus'
import { Callout } from '../../../../../core/ui/content/Callout'
import { FeatureList } from '../../../../../core/ui/content/FeatureList'
import { GainList } from '../../../../../core/ui/content/GainList'
import { Note } from '../../../../../core/ui/content/Note'
import { CausedRepetitions } from '../common/CausedRepetitions'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import type { BackgroundFocusView } from './useBackgroundStepView'

export interface BackgroundFocusProps {
  focus: BackgroundFocusView
  /** O antecedente chegou por um toque (a escolha na lista): o foco vai ao nome dele, porque a lista sumiu. */
  autoFocus: boolean
  /** O "Trocar de antecedente", que volta à lista. */
  onChange: () => void
  /** A escolha de outra fonte que o antecedente passou a repetir, com a frase pronta. */
  caused: readonly string[]
  /** Vai à etapa Perícias e idiomas, onde se troca a repetida. */
  onResolveCaused: () => void
}

/**
 * O antecedente escolhido, no lugar da lista (o protótipo, sAntecedente): o nome com o "Trocar de
 * antecedente", o que ele é, o "Você ganha" com a característica, o aviso da escolha de outra fonte
 * que ele passou a repetir, a perícia ou a ferramenta fixa que ele repete (com a troca que o livro
 * deixa fazer) e onde ficam as escolhas que ele abre.
 */
export function BackgroundFocus({ focus, autoFocus, onChange, caused, onResolveCaused }: BackgroundFocusProps) {
  return (
    <>
      <ChoiceFocus name={focus.name} changeLabel="Trocar de antecedente" onChange={onChange} autoFocus={autoFocus}>
        <p className="text-lead text-ink-muted">{focus.lead}</p>
        {focus.help && <Callout tone="help" title="Ajuda ligada." text={focus.help} />}
        <StepSection title="Você ganha">
          <GainList items={focus.gains} />
          <FeatureList items={focus.features} />
        </StepSection>
      </ChoiceFocus>
      <CausedRepetitions texts={caused} onResolve={onResolveCaused} />
      {focus.overlapNote && <Note>{focus.overlapNote}</Note>}
      {focus.choicesNote && <Note>{focus.choicesNote}</Note>}
    </>
  )
}
