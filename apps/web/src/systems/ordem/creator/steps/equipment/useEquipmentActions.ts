import { useMemo } from 'react'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemPatenteId } from '@rpg/rules/systems/ordem/types/patente'
import { useOrdemStore } from '../../../stores/characterStore'
import { addUnit, removeUnit, toggleCurse, toggleModification, togglePower, type DraftPatch, type PowerKey } from './equipmentPatches'

export interface EquipmentActions {
  /** Grava o que `make` tira do draft de agora (lido na hora do toque, nunca o de um desenho antigo). */
  apply: (make: (draft: OrdemCharacterDraft) => DraftPatch) => void
  add: (itemId: string, favorite?: 'favoriteWeapon' | 'favoriteEquipment') => void
  remove: (uid: string) => void
  setPatente: (patente: OrdemPatenteId) => void
  toggleModification: (uid: string, value: string) => void
  toggleCurse: (uid: string, curseId: string) => void
  togglePower: (uid: string, power: PowerKey) => void
}

/**
 * As mudanças da etapa. A store do Ordem não tem ação de equipamento: tudo passa pelo `updateDraft`,
 * que grava sozinho (o salvamento automático), com o que as funções puras de `equipmentPatches` tiram
 * do draft.
 */
export function useEquipmentActions(): EquipmentActions {
  const updateDraft = useOrdemStore(state => state.updateDraft)
  return useMemo<EquipmentActions>(() => {
    const apply = (make: (draft: OrdemCharacterDraft) => DraftPatch) => updateDraft(make(useOrdemStore.getState().draft))
    return {
      apply,
      add: (itemId, favorite) => apply(draft => addUnit(draft, itemId, favorite).patch),
      remove: uid => apply(draft => removeUnit(draft, uid)),
      setPatente: patente => updateDraft({ patente }),
      toggleModification: (uid, value) => apply(draft => toggleModification(draft, uid, value)),
      toggleCurse: (uid, curseId) => apply(draft => toggleCurse(draft, uid, curseId)),
      togglePower: (uid, power) => apply(draft => togglePower(draft, uid, power)),
    }
  }, [updateDraft])
}
