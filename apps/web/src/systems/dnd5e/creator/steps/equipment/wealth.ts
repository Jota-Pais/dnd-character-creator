import { parseNotation, roll, type DieRoller } from '@rpg/rules/core/dice'
import type { ClassStartingEquipment, EquipmentDraft } from '@rpg/rules/systems/dnd5e/types/equipment'
import { getPurchasesTotalCopper } from '@rpg/rules/systems/dnd5e/utils/equipmentUtils'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'

/** O ouro inicial da classe (a tabela Riqueza Inicial por Classe, PHB p. 145) e o que a compra gastou dele. */
export interface WealthView {
  /** Os dados da tabela: "5d4". */
  notation: string
  /** A linha da tabela: "5d4 × 10 po" (o monge, "5d4 po"). */
  formula: string
  count: number
  sides: number
  multiplier: number
  /** O ouro gravado, em po; null antes de rolar. */
  gold: number | null
  /** A soma dos dados que dá o ouro gravado, para o campo; null quando ele não sai de uma soma (o arquivo antigo). */
  sum: number | null
  /** Em cobre, como os preços do capítulo 5: o ouro, o gasto e o que sobra. Null antes de rolar. */
  budget: { totalCopper: number; spentCopper: number; remainingCopper: number } | null
}

export function getWealthView(equipment: EquipmentDraft, classEquipment: ClassStartingEquipment): WealthView {
  const { count, sides } = parseNotation(classEquipment.wealthDice).dice[0]
  const multiplier = classEquipment.wealthMultiplier
  const gold = equipment.rolledGold
  const sum = gold !== null && gold % multiplier === 0 && gold / multiplier >= count && gold / multiplier <= count * sides ? gold / multiplier : null
  const spentCopper = getPurchasesTotalCopper(equipment.purchasedItems)
  return {
    notation: classEquipment.wealthDice,
    formula: `${classEquipment.wealthDice}${multiplier > 1 ? ` × ${multiplier}` : ''} ${classEquipment.wealthUnit}`,
    count,
    sides,
    multiplier,
    gold,
    sum,
    budget: gold === null ? null : { totalCopper: gold * 100, spentCopper, remainingCopper: gold * 100 - spentCopper },
  }
}

/** A soma digitada: o número, se vale; `empty` sem texto; `wait` enquanto ainda pode virar um que vale; ou o erro. */
export type SumEntry = { value: number } | { empty: true } | { wait: true } | { error: string }

type DiceOf = Pick<WealthView, 'notation' | 'count' | 'sides'>

/** "A soma de 5d4 vai de 5 a 20.": o erro da soma que não vale. */
export const describeSumRange = (wealth: DiceOf) => `A soma de ${wealth.notation} vai de ${wealth.count} a ${wealth.count * wealth.sides}.`

/**
 * O que a pessoa digitou como a soma dos dados (rolou os dela, como prefere a turma). Entre o mínimo e
 * o máximo vale; o número curto que ainda pode chegar lá ("1" de "12", nos 5d4) espera; o resto é erro.
 */
export function readDiceSum(text: string, wealth: DiceOf): SumEntry {
  const trimmed = text.trim()
  if (!trimmed) return { empty: true }
  const min = wealth.count
  const max = wealth.count * wealth.sides
  const error = { error: describeSumRange(wealth) }
  if (!/^\d+$/.test(trimmed)) return error
  const value = Number(trimmed)
  if (value >= min && value <= max) return { value }
  return value > 0 && value < min && value * 10 <= max ? { wait: true } : error
}

/** O sorteio da tabela com os dados do motor: as faces e a soma. Os testes fixam as faces pelo `roller`. */
export function rollWealth(notation: string, roller?: DieRoller): { faces: number[]; sum: number } {
  const record = roll(notation, { roller })
  return { faces: record.terms[0].dice.map(die => die.value), sum: record.total }
}

/** "Os dados deram 3, 4, 1, 2 e 2: 12 × 10 = 120 po." */
export function describeWealthRoll(faces: readonly number[], sum: number, multiplier: number): string {
  return `Os dados deram ${joinPt(faces.map(String))}: ${sum}${multiplier > 1 ? ` × ${multiplier} = ${sum * multiplier}` : ''} po.`
}
