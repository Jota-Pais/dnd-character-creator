import { useMemo } from 'react'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { getBackground, resolveBackgroundItems } from '@rpg/rules/systems/dnd5e/utils/backgroundUtils'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { formatCoins, formatInventoryItem } from '@rpg/rules/systems/dnd5e/utils/equipmentUtils'
import { describeChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import { useCharacterStore } from '../../../stores/characterStore'
import { getBackgroundItemViews, type BackgroundItemView } from './backgroundItems'
import { getClassChoiceViews, type ClassChoiceView } from './classChoices'
import { helpScoresOf } from './equipmentHelp'
import { getWealthView, type WealthView } from './wealth'

export type EquipmentMethod = 'standard' | 'wealth'

export interface EquipmentStepView {
  /** Sem a classe, a etapa leva até ela (o equipamento inicial e o ouro vêm dela) e mostra só o item do antecedente. */
  missing: boolean
  /** O método na tela: o da ficha ou, sem ele, o equipamento inicial, já marcado (fluxos F2, passo 9). */
  method: EquipmentMethod
  /** A ficha já tem o método: sem ele, o toque no marcado o grava. */
  methodSaved: boolean
  methods: { value: EquipmentMethod; name: string; checked: boolean }[]
  /** O que o marcado é, com a página. */
  methodLine: string
  /** A faixa da Ajuda ligada; null com ela desligada. */
  help: string | null
  /** O "Você já tem": o fixo da classe (no equipamento inicial), o do antecedente e o dinheiro dele. */
  had: { label: string; value: string }[]
  /** As escolhas da classe; vazias na compra. */
  classChoices: ClassChoiceView[]
  /** Os itens à escolha do antecedente, nos dois métodos. */
  backgroundChoices: BackgroundItemView[]
  /** O ouro e a compra; null no equipamento inicial. */
  wealth: WealthView | null
  /**
   * O primeiro item que falta, na ordem das tarefas do motor (`creatorSteps`): `class` (sem ela),
   * `method`, `gold`, a chave de uma escolha da classe ou a de um item do antecedente.
   */
  firstPending: string | null
}

const EMPTY: Omit<EquipmentStepView, 'missing' | 'method' | 'methodSaved' | 'methods' | 'methodLine'> = {
  help: null,
  had: [],
  classChoices: [],
  backgroundChoices: [],
  wealth: null,
  firstPending: null,
}

const done = (counter: { chosen: number; total: number }) => describeChoiceCounter(counter).state === 'done'

/** O que vem pronto: o fixo da classe no equipamento inicial, o do antecedente (menos o item à escolha) e o dinheiro dele. */
function describeHad(draft: CharacterDraft, method: EquipmentMethod): { label: string; value: string }[] {
  const had: { label: string; value: string }[] = []
  const fixed = method === 'standard' && draft.class ? getClass(draft.class)?.startingEquipment.fixed ?? [] : []
  if (fixed.length > 0) had.push({ label: 'Da classe', value: fixed.map(item => formatInventoryItem(item.id, item.quantity)).join('; ') })
  const background = draft.background ? getBackground(draft.background) : undefined
  if (background) {
    const items = resolveBackgroundItems(background, draft.backgroundChoices)
      .filter((_, i) => background.equipment.items[i].kind !== 'item-choice')
      .map(item => item.label)
    if (items.length > 0) had.push({ label: 'Do antecedente', value: items.join('; ') })
    if (background.equipment.goldPo > 0) had.push({ label: 'Dinheiro', value: `${formatCoins(background.equipment.goldPo * 100)} (${background.name})` })
  }
  return had
}

function describeHelp(method: EquipmentMethod, scored: boolean): string {
  if (method === 'wealth') return 'O livro não sugere o que comprar. A conta da CA e do ataque fica no equipamento inicial.'
  return scored
    ? 'O livro não sugere equipamento. Em dourado, o que cada opção dá com os seus atributos: a CA e o ataque (o bônus para acertar e o dano).'
    : 'O livro não sugere equipamento. Distribua os atributos antes, e a Ajuda mostra a CA e o ataque de cada opção.'
}

/**
 * A etapa Equipamento (arquitetura, etapa 8; fluxos F2, passo 9): o equipamento inicial da classe,
 * com as opções e o que cada uma dá, ou o ouro para comprar o seu (PHB p. 145), e os itens à escolha
 * do antecedente. Sem a classe, ela diz que falta e deixa escolher só o item do antecedente.
 */
export function getEquipmentStepView(draft: CharacterDraft, help: boolean): EquipmentStepView {
  const cls = draft.class ? getClass(draft.class) : undefined
  const saved = draft.equipment.method
  const method: EquipmentMethod = saved ?? 'standard'
  const formula = cls ? getWealthView(draft.equipment, cls.startingEquipment).formula : ''
  const base = {
    method,
    methodSaved: saved !== null,
    methods: [
      { value: 'standard' as const, name: 'Equipamento inicial', checked: method === 'standard' },
      { value: 'wealth' as const, name: 'Comprar com ouro', checked: method === 'wealth' },
    ],
    methodLine: method === 'standard'
      ? 'O da classe, com uma opção em cada escolha, e o do antecedente (PHB p. 145).'
      : `${formula} para comprar o seu equipamento, no lugar do da classe; o do antecedente continua (PHB p. 145).`,
  }
  const backgroundChoices = getBackgroundItemViews(draft)
  // O item do antecedente não depende da classe: ele fica na tela, depois do caminho até ela, como no motor.
  if (!cls) return { missing: true, ...base, ...EMPTY, backgroundChoices, firstPending: 'class' }

  const scores = help ? helpScoresOf(draft) : null
  const classChoices = method === 'standard' ? getClassChoiceViews(draft, cls.startingEquipment, scores) : []
  const wealth = method === 'wealth' ? getWealthView(draft.equipment, cls.startingEquipment) : null
  const pendingClass = classChoices.find(choice => !done(choice.counter) || choice.needsChange)?.key
  const pendingMethod = method === 'standard' && !saved && !pendingClass ? 'method' : undefined
  const pendingGold = wealth && wealth.gold === null ? 'gold' : undefined
  const pendingBackground = backgroundChoices.find(choice => choice.chosen === null)?.key
  return {
    missing: false,
    ...base,
    help: help ? describeHelp(method, scores !== null) : null,
    had: describeHad(draft, method),
    classChoices,
    backgroundChoices,
    wealth,
    firstPending: pendingClass ?? pendingMethod ?? pendingGold ?? pendingBackground ?? null,
  }
}

export function useEquipmentStepView(help: boolean): EquipmentStepView {
  const draft = useCharacterStore(state => state.draft)
  return useMemo(() => getEquipmentStepView(draft, help), [draft, help])
}
