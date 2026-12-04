import { useCallback } from 'react'
import { useCharacterStore } from '../../../stores/characterStore'
import type { ProficiencyPatch } from './proficiencyGroups'

/**
 * A gravação de uma escolha da etapa, no lugar onde a ficha a guarda: a classe inicial ou a adicional,
 * a raça, o antecedente ou o talento. A etapa nova não muda o draft: cada escolha continua no campo da
 * fonte dela.
 */
export function useApplyProficiencyPatch(): (patch: ProficiencyPatch) => void {
  const updateClassChoices = useCharacterStore(state => state.updateClassChoices)
  const updateAdditionalClassChoices = useCharacterStore(state => state.updateAdditionalClassChoices)
  const updateRaceChoices = useCharacterStore(state => state.updateRaceChoices)
  const updateBackgroundChoices = useCharacterStore(state => state.updateBackgroundChoices)
  const updateFeatSelections = useCharacterStore(state => state.updateFeatSelections)
  return useCallback(
    (patch: ProficiencyPatch) => {
      switch (patch.to) {
        case 'class':
          if (patch.primary) updateClassChoices(patch.choices)
          else updateAdditionalClassChoices(patch.classId, patch.choices)
          return
        case 'race':
          updateRaceChoices(patch.choices)
          return
        case 'background':
          updateBackgroundChoices(patch.choices)
          return
        case 'feat':
          updateFeatSelections(patch.featId, patch.selections)
      }
    },
    [updateClassChoices, updateAdditionalClassChoices, updateRaceChoices, updateBackgroundChoices, updateFeatSelections],
  )
}
