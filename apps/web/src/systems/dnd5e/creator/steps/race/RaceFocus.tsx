import { ChoiceFocus } from '../../../../../core/ui/choice/ChoiceFocus'
import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import { Callout } from '../../../../../core/ui/content/Callout'
import { FeatureList } from '../../../../../core/ui/content/FeatureList'
import { GainList } from '../../../../../core/ui/content/GainList'
import { Note } from '../../../../../core/ui/content/Note'
import { CausedRepetitions } from '../common/CausedRepetitions'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import { toMarkedItems } from '../../../../../core/ui/creator/markedItems'
import type { RaceFocusView, SubraceChoiceView } from './useRaceStepView'

export interface RaceFocusProps {
  focus: RaceFocusView
  subrace: SubraceChoiceView | null
  /** A raça chegou por um toque (a escolha na lista): o foco vai ao nome dela, porque a lista sumiu. */
  autoFocus: boolean
  /** O "Trocar de raça", que volta à lista. */
  onChange: () => void
  onPickSubrace: (value: string) => void
  /** A escolha de outra fonte que a raça passou a repetir, com a frase pronta. */
  caused: readonly string[]
  /** Vai à etapa Perícias e idiomas, onde se troca a repetida. */
  onResolveCaused: () => void
}

/**
 * A raça escolhida, no lugar da lista (o protótipo, sRaca): o nome com o "Trocar de raça", o que ela
 * é, o "Você ganha" com os traços, a sub-raça (ou a variação do humano) e onde ficam as escolhas que
 * ela abre, com o aviso da escolha de outra fonte que a raça passou a repetir. Marcar a sub-raça muda
 * o "Você ganha" e pode perguntar antes, então as setas só levam o foco (`activation="manual"`).
 */
export function RaceFocus({ focus, subrace, autoFocus, onChange, onPickSubrace, caused, onResolveCaused }: RaceFocusProps) {
  return (
    <>
      <ChoiceFocus name={focus.name} changeLabel="Trocar de raça" onChange={onChange} autoFocus={autoFocus}>
        <p className="text-lead text-ink-muted">{focus.lead}</p>
        <StepSection title="Você ganha">
          <GainList items={focus.gains} />
          {focus.traits.length > 0 && <FeatureList items={focus.traits} />}
        </StepSection>
      </ChoiceFocus>
      {subrace && (
        // O "Resolver agora" da folha "Falta nesta etapa" traz o foco para cá.
        <div data-pending-target={subrace.counter.chosen === 0 ? '' : undefined}>
          <ChoiceGroup
            title={subrace.title}
            counter={subrace.counter}
            help={subrace.help ? <Callout tone="help" title="Ajuda ligada." text={subrace.help} /> : undefined}
            kind="radio"
            activation="manual"
            items={toMarkedItems(subrace.options)}
            onToggle={onPickSubrace}
          />
        </div>
      )}
      <CausedRepetitions texts={caused} onResolve={onResolveCaused} />
      {focus.choicesNote && <Note>{focus.choicesNote}</Note>}
    </>
  )
}
