import { useMemo } from 'react'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import {
  CREATOR_STEPS,
  CREATOR_STEP_LABELS,
  getCreatorPending,
  getCreatorSteps,
  isCreatorStepDone,
  toCreatorStep,
  type CreatorStep,
} from '@rpg/rules/systems/ordem/utils/creatorSteps'
import {
  getCreatorView as getSharedCreatorView,
  type CreatorModel,
  type CreatorView as SharedCreatorView,
} from '../../../core/ui/creator/creatorView'
import { useOrdemStore } from '../stores/characterStore'

/** A vista da casca do criador do Ordem (a casca é a mesma nos dois sistemas: `core/ui/creator`). */
export type CreatorView = SharedCreatorView<CreatorStep>

/** As etapas do criador do Ordem, para a casca: as do motor (`creatorSteps`). */
export const ORDEM_CREATOR_MODEL: CreatorModel<CreatorStep, OrdemCharacterDraft> = {
  steps: CREATOR_STEPS,
  labels: CREATOR_STEP_LABELS,
  review: 'review',
  toStep: toCreatorStep,
  getPending: getCreatorPending,
  getSteps: getCreatorSteps,
  isDone: isCreatorStepDone,
}

/**
 * A vista da casca, sem React: a ficha, a etapa guardada e se ela veio do "Alterar" da Revisão. A
 * etapa que deixou de aparecer (a Trilha, de quem baixou o NEX abaixo de 10%; os Rituais, de quem
 * trocou de classe) dá lugar à seguinte.
 */
export function getCreatorView(draft: OrdemCharacterDraft, storedStep: string, returnToReview: boolean): CreatorView {
  return getSharedCreatorView(ORDEM_CREATOR_MODEL, draft, storedStep, returnToReview)
}

/** A vista da casca para a ficha aberta, refeita só quando a ficha ou a etapa muda. */
export function useCreatorView(): CreatorView {
  const draft = useOrdemStore(state => state.draft)
  const storedStep = useOrdemStore(state => state.currentStep)
  const returnToReview = useOrdemStore(state => state.returnToReview)
  return useMemo(() => getCreatorView(draft, storedStep, returnToReview), [draft, storedStep, returnToReview])
}
