import { useCallback } from 'react'
import { useOrdemStore } from '../../../stores/characterStore'
import type { SkillPatch } from './skillPatch'

/**
 * A gravação de uma escolha da etapa, pelo setter do store que guarda o campo dela. O Perito, o
 * Treinamento em Perícia e a limpeza dos grupos não têm setter próprio: vão pelo `updateDraft`.
 * Nenhum desses setters apaga outra escolha, então nenhum toque pergunta antes.
 */
export function useApplySkillPatch(): (patch: SkillPatch) => void {
  const setOriginGmSkillChoices = useOrdemStore(state => state.setOriginGmSkillChoices)
  const setChoiceGroupPick = useOrdemStore(state => state.setChoiceGroupPick)
  const setFreeSkillChoices = useOrdemStore(state => state.setFreeSkillChoices)
  const setSkillGradeChoice = useOrdemStore(state => state.setSkillGradeChoice)
  const updateDraft = useOrdemStore(state => state.updateDraft)
  return useCallback(
    (patch: SkillPatch) => {
      switch (patch.to) {
        case 'origin':
          return setOriginGmSkillChoices(patch.skills)
        case 'group':
          return setChoiceGroupPick(patch.index, patch.skill)
        case 'groupPicks':
          return updateDraft({ classChoiceGroupPicks: patch.picks })
        case 'free':
          return setFreeSkillChoices(patch.skills)
        case 'expert':
          return updateDraft({ expertSkillChoices: patch.skills })
        case 'grade':
          return setSkillGradeChoice(patch.index, patch.skills)
        case 'power': {
          // Os parâmetros dos outros poderes ficam: lidos na hora, não no render.
          const powerParams = useOrdemStore.getState().draft.powerParams
          return updateDraft({ powerParams: { ...powerParams, [patch.key]: patch.skills } })
        }
      }
    },
    [setOriginGmSkillChoices, setChoiceGroupPick, setFreeSkillChoices, setSkillGradeChoice, updateDraft],
  )
}
