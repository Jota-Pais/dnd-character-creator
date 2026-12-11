import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemRitual } from '@rpg/rules/systems/ordem/types/ritual'
import { getKnownRitualIds } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getRitualById } from '@rpg/rules/systems/ordem/utils/ritualUtils'

/**
 * Os rituais que você conhece, cada um uma vez: os escolhidos do Ocultista (nos espaços que o NEX
 * dá) e os concedidos (trilha, Aprender Ritual, os espaços de trilha). É a lista do ritual armazenado
 * na arma Ritualística, como no criador de antes. O ritual multielemento conhecido duas vezes aparece
 * uma só: a arma guarda o ritual, e não o elemento. A conta é a do motor (`getKnownRitualIds`), que
 * cobra o ritual armazenado que a ficha não conhece (M21).
 */
export function getKnownRituals(draft: OrdemCharacterDraft): OrdemRitual[] {
  return getKnownRitualIds(draft).flatMap(id => {
    const ritual = getRitualById(id)
    return ritual ? [ritual] : []
  })
}
