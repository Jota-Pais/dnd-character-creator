import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemRitual } from '@rpg/rules/systems/ordem/types/ritual'
import { getGrantedRituals } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getRitualById, getRitualSlotsCount } from '@rpg/rules/systems/ordem/utils/ritualUtils'

/**
 * Os rituais que você conhece, cada um uma vez: os escolhidos do Ocultista (nos espaços que o NEX
 * dá) e os concedidos (trilha, Aprender Ritual, os espaços de trilha). É a lista do ritual armazenado
 * na arma Ritualística, como no criador de antes. O ritual multielemento conhecido duas vezes aparece
 * uma só: a arma guarda o ritual, e não o elemento.
 */
export function getKnownRituals(draft: OrdemCharacterDraft): OrdemRitual[] {
  const slots = draft.class === 'occultist' ? draft.ritualChoices.slice(0, getRitualSlotsCount(draft.nex)) : []
  const chosen = slots.flatMap(id => {
    const ritual = id ? getRitualById(id) : undefined
    return ritual ? [ritual] : []
  })
  const all = [...chosen, ...getGrantedRituals(draft).map(granted => granted.ritual)]
  return [...new Map(all.map(ritual => [ritual.id, ritual])).values()]
}
