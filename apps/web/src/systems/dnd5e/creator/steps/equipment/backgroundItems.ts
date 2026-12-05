import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { getBackground, getBackgroundItemChoices, getChosenBackgroundItem } from '@rpg/rules/systems/dnd5e/utils/backgroundUtils'
import { getItemName, getToolEquivalent } from '@rpg/rules/systems/dnd5e/utils/equipmentUtils'
import { describeToolWithoutProficiency, getAllGrantedTools } from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'
import type { ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'

/** O item à escolha do antecedente (os Dados de Osso ou o Baralho do Soldado, PHB p. 142). */
export interface BackgroundItemView {
  key: string
  /** A chave do item no draft (`backgroundChoices.items`). */
  itemKey: string
  title: string
  /** O nome do grupo, sem o antecedente: o título da seção já o diz. */
  label: string
  counter: ChoiceCounter
  summary?: string
  items: { value: string; name: string; meta?: string; checked: boolean }[]
  /** O que é usar a ferramenta sem proficiência, quando alguma opção é assim. */
  note?: string
  chosen: string | null
}

/**
 * Os itens à escolha do antecedente, que valem nos dois métodos (o app lê assim a p. 145: o ouro troca
 * o equipamento da classe, e o do antecedente continua). O item que é ferramenta, ou vale como uma (os
 * Dados de Osso, p. 142), diz quando falta a proficiência nela.
 */
export function getBackgroundItemViews(draft: CharacterDraft): BackgroundItemView[] {
  const background = draft.background ? getBackground(draft.background) : undefined
  if (!background) return []
  const granted = new Set(getAllGrantedTools(draft))
  return getBackgroundItemChoices(background).map(choice => {
    const chosen = getChosenBackgroundItem(choice, draft.backgroundChoices)
    const items = choice.options.map(id => {
      const tool = getToolEquivalent(id)
      return { value: id, name: getItemName(id), meta: tool && !granted.has(tool.id) ? 'sem proficiência' : undefined, checked: id === chosen }
    })
    return {
      key: `background:${choice.key}`,
      itemKey: choice.key,
      title: `${choice.label} (${background.name})`,
      label: choice.label,
      counter: { chosen: chosen ? 1 : 0, total: 1 },
      summary: chosen ? getItemName(chosen) : undefined,
      items,
      note: items.some(item => item.meta) ? `Sem proficiência, você ${describeToolWithoutProficiency(false)} (PHB p. 156).` : undefined,
      chosen,
    }
  })
}
