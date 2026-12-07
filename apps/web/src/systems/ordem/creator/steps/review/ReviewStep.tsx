import type { CreatorStep } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { Callout } from '../../../../../core/ui/content/Callout'
import { PendingSummary } from '../../../../../core/ui/creator/PendingSummary'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { useOrdemStore } from '../../../stores/characterStore'
import type { StepBodyProps } from '../types'
import { ReviewAnswers } from './ReviewAnswers'
import { ReviewNumbers } from './ReviewNumbers'
import { useReviewStepView } from './useReviewStepView'

/**
 * A Revisão do criador novo do Ordem, no modelo "conferir respostas" da do D&D. De cima para baixo:
 * o que falta na ficha, cada item com "Resolver"; o nome, a linha e os números (PV, PE, Sanidade e
 * Defesa) em grade; e uma seção por etapa, com o resumo, o que falta, os avisos que não travam e o
 * "Alterar". O "Resolver" e o "Alterar" levam à etapa, e o rodapé dela passa a dizer "Voltar à
 * Revisão" (`onOpenStep`, da casca, que leva o foco ao título do topo). O "Concluir ficha" é o botão de
 * ouro da casca, que também diz quanto falta: a Revisão não tem região viva própria.
 */
export function ReviewStep({ help, pending, onOpenStep }: StepBodyProps) {
  const view = useReviewStepView(help)
  const goToStep = useOrdemStore(state => state.goToStep)
  const open = onOpenStep ?? ((step: CreatorStep) => goToStep(step, { fromReview: true }))
  return (
    <>
      <StepIntro title="Confira as respostas" lead="“Alterar” leva à etapa e volta para cá." />
      {view.pending.length > 0 && (
        <div data-pending-target={pending.length > 0 ? '' : undefined}>
          <PendingSummary items={view.pending} onResolve={open} />
        </div>
      )}
      {view.help && (
        <Callout tone="help" title="Ajuda ligada.">
          <ul className="grid gap-1 text-small">
            {view.help.map(line => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </Callout>
      )}
      <ReviewNumbers numbers={view.numbers} />
      <ReviewAnswers sections={view.sections} onChange={open} />
    </>
  )
}
