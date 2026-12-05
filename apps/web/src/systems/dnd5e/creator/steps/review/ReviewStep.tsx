import type { CreatorStep } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { Callout } from '../../../../../core/ui/content/Callout'
import { PendingSummary } from '../../../../../core/ui/creator/PendingSummary'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { useCharacterStore } from '../../../stores/characterStore'
import type { StepBodyProps } from '../types'
import { ReviewAnswers } from './ReviewAnswers'
import { ReviewNumbers } from './ReviewNumbers'
import { useReviewStepView } from './useReviewStepView'

/**
 * A Revisão (DESIGN.md, Revisão; o protótipo, sRevisao): "conferir respostas". De cima para baixo, o
 * que falta na ficha, cada item com "Resolver"; o nome, a linha e os números em grade; e uma seção
 * por etapa, com o resumo e o "Alterar". O "Resolver" e o "Alterar" levam à etapa, e o rodapé dela
 * passa a dizer "Voltar à Revisão"; o foco vai ao título do topo, que diz a etapa nova
 * (`onOpenStep`, da casca). O "Concluir ficha" é o botão de ouro da casca.
 *
 * O que falta na própria Revisão (o pré-requisito de multiclasse) vem primeiro, e o "Resolver agora"
 * da folha "Falta nesta etapa" leva o foco ao "Resolver" dele (`data-pending-target`).
 */
export function ReviewStep({ help, pending, onOpenStep }: StepBodyProps) {
  const view = useReviewStepView(help)
  const goToStep = useCharacterStore(state => state.goToStep)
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
