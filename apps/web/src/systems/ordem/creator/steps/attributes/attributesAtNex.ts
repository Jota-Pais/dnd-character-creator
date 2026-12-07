import type { OrdemAttributes, OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getEffectiveAttributes } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getReachedAttributeIncreaseSlots } from '@rpg/rules/systems/ordem/utils/progressionUtils'

/**
 * Os atributos no NEX da ficha: os da criação com os aumentos que o NEX já alcançou, no teto do motor.
 * O `getEffectiveAttributes` soma todo aumento guardado, também o de um NEX acima do da ficha (a que
 * baixou o NEX), e a etapa não pode mostrar como valendo o que ainda não vale. Por isso ela passa a
 * ele só os aumentos alcançados (lista de correções do motor, C5). Servem às etapas Atributos e Classe.
 */
export function getAttributesAtNex(draft: OrdemCharacterDraft): OrdemAttributes {
  const reached = getReachedAttributeIncreaseSlots(draft.nex).length
  return getEffectiveAttributes({ ...draft, attributeIncreaseChoices: draft.attributeIncreaseChoices.slice(0, reached) })
}
