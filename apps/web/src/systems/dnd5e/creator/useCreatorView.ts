import { useMemo } from 'react'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import {
  CREATOR_STEPS,
  CREATOR_STEP_LABELS,
  getCreatorPending,
  getCreatorSteps,
  isCreatorStepDone,
  toCreatorStep,
  type CreatorStep,
} from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import {
  getCreatorView as getSharedCreatorView,
  type CreatorModel,
  type CreatorView as SharedCreatorView,
} from '../../../core/ui/creator/creatorView'
import { useCharacterStore } from '../stores/characterStore'

export { describeMissing } from '../../../core/ui/creator/creatorView'

/** A vista da casca do criador do D&D (a casca é a mesma nos dois sistemas: `core/ui/creator`). */
export type CreatorView = SharedCreatorView<CreatorStep>

/** As etapas do criador do D&D, para a casca: as do motor (`creatorSteps`). */
export const DND_CREATOR_MODEL: CreatorModel<CreatorStep, CharacterDraft> = {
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
 * etapa de antes da troca chega pelo `toCreatorStep` (os Aprimoramentos abrem em Atributos), e a
 * que deixou de aparecer (Magias, de quem trocou para uma classe que não conjura) dá lugar à seguinte.
 */
export function getCreatorView(draft: CharacterDraft, storedStep: string, returnToReview: boolean): CreatorView {
  return getSharedCreatorView(DND_CREATOR_MODEL, draft, storedStep, returnToReview)
}

/** A vista da casca para a ficha aberta, refeita só quando a ficha ou a etapa muda. */
export function useCreatorView(): CreatorView {
  const draft = useCharacterStore(state => state.draft)
  const storedStep = useCharacterStore(state => state.currentStep)
  const returnToReview = useCharacterStore(state => state.returnToReview)
  return useMemo(() => getCreatorView(draft, storedStep, returnToReview), [draft, storedStep, returnToReview])
}
