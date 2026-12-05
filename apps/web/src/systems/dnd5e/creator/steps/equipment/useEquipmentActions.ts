import { toggleChoice } from '@rpg/rules/systems/dnd5e/utils/choiceToggle'
import { useCharacterStore } from '../../../stores/characterStore'
import type { BackgroundItemView } from './backgroundItems'
import type { ClassChoiceView } from './classChoices'
import type { EquipmentMethod, EquipmentStepView } from './useEquipmentStepView'

/**
 * O que cada toque da etapa grava, pelas ações da store que o criador antigo usa: o método, a opção e
 * os itens de cada escolha da classe, o item do antecedente, o ouro e as compras. Nada se apaga ao
 * trocar de método: as escolhas da classe e o carrinho ficam no draft, à espera da volta.
 */
export function useEquipmentActions(view: Pick<EquipmentStepView, 'method' | 'methodSaved'>) {
  const setEquipmentMethod = useCharacterStore(state => state.setEquipmentMethod)
  const resolveEquipmentChoice = useCharacterStore(state => state.resolveEquipmentChoice)
  const updateBackgroundChoices = useCharacterStore(state => state.updateBackgroundChoices)
  const backgroundItems = useCharacterStore(state => state.draft.backgroundChoices.items)
  const setRolledGold = useCharacterStore(state => state.setRolledGold)
  const addPurchasedItem = useCharacterStore(state => state.addPurchasedItem)
  const removePurchasedItem = useCharacterStore(state => state.removePurchasedItem)

  // O equipamento inicial vem marcado sem estar na ficha: o primeiro toque numa escolha da classe o
  // grava, porque o motor só conta os itens da classe com o método gravado.
  const saveStandard = () => {
    if (!view.methodSaved) setEquipmentMethod('standard')
  }

  function pickMethod(method: EquipmentMethod) {
    // O marcado continua marcado; sem método na ficha, o toque nele o grava.
    if (method === view.method && view.methodSaved) return
    setEquipmentMethod(method)
  }

  function pickOption(choice: ClassChoiceView, value: string) {
    const optionIndex = Number(value)
    saveStandard()
    // O rádio marcado continua marcado: a troca é tocar em outro, e ela recomeça o que vem dentro.
    if (optionIndex !== choice.optionIndex) resolveEquipmentChoice(choice.index, { optionIndex, pickedIds: [] })
  }

  function pickItem(choice: ClassChoiceView, value: string) {
    const picker = choice.picker
    const item = picker?.items.find(option => option.value === value)
    if (!picker || !item) return
    if (picker.kind === 'radio' && item.checked) {
      saveStandard()
      return
    }
    const next = toggleChoice(picker.chosen, value, picker.counter.total)
    if (!next) return
    saveStandard()
    resolveEquipmentChoice(choice.index, { optionIndex: choice.optionIndex, pickedIds: next })
  }

  function pickBackgroundItem(choice: BackgroundItemView, value: string) {
    if (choice.chosen === value) return
    // A store junta os campos do antecedente por cima, sem descer: o mapa dos itens vai inteiro.
    updateBackgroundChoices({ items: { ...backgroundItems, [choice.itemKey]: value } })
  }

  /** O "+" e o "−" da loja: um a mais, ou um a menos, do item. */
  function setQuantity(itemId: string, quantity: number, current: number) {
    if (quantity > current) addPurchasedItem(itemId)
    else if (quantity < current) removePurchasedItem(itemId)
  }

  return { pickMethod, pickOption, pickItem, pickBackgroundItem, setGold: setRolledGold, setQuantity }
}
