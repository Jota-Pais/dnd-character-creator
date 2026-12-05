import { useCallback } from 'react'
import { useCharacterStore } from '../../../stores/characterStore'
import type { SpellPatch } from './spellGroups'

/**
 * A gravação de uma escolha da etapa, no lugar onde a ficha a guarda: as magias da classe inicial ou
 * da adicional, o truque da subclasse (nas escolhas dela), o da raça e as magias do talento. A etapa
 * nova não muda o draft: cada escolha continua no campo da fonte dela.
 */
export function useApplySpellPatch(): (patch: SpellPatch) => void {
  const updateSpellChoices = useCharacterStore(state => state.updateSpellChoices)
  const updateAdditionalSpellChoices = useCharacterStore(state => state.updateAdditionalSpellChoices)
  const updateClassChoices = useCharacterStore(state => state.updateClassChoices)
  const updateAdditionalClassChoices = useCharacterStore(state => state.updateAdditionalClassChoices)
  const updateRaceChoices = useCharacterStore(state => state.updateRaceChoices)
  const updateFeatSelections = useCharacterStore(state => state.updateFeatSelections)
  return useCallback(
    (patch: SpellPatch) => {
      switch (patch.to) {
        case 'class':
          if (patch.primary) updateSpellChoices(patch.choices)
          else updateAdditionalSpellChoices(patch.classId, patch.choices)
          return
        case 'subclass':
          if (patch.primary) updateClassChoices({ subclassExtras: patch.extras })
          else updateAdditionalClassChoices(patch.classId, { subclassExtras: patch.extras })
          return
        case 'race':
          updateRaceChoices(patch.choices)
          return
        case 'feat':
          updateFeatSelections(patch.featId, patch.selections)
      }
    },
    [updateSpellChoices, updateAdditionalSpellChoices, updateClassChoices, updateAdditionalClassChoices, updateRaceChoices, updateFeatSelections],
  )
}
