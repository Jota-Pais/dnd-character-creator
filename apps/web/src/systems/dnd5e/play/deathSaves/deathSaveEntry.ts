import type { GuideExtraDice } from '@rpg/rules/systems/dnd5e/utils/rollGuide'

/**
 * O que o jogador digitou no teste contra a morte (pág. 199), lido para o `recordDeathSave`: o d20
 * natural e os dados a mais de um efeito ligado (o d4 da Bênção, o da Perdição), que o app não sabe
 * quanto saíram. O app soma o resto: o modificador que vale para todo teste de resistência e os
 * dados a mais, com o sinal de cada um. O 1 e o 20 naturais decidem sozinhos, sem os dados a mais.
 */

/** O aviso do d20 que não é um d20. */
export const D20_INVALID = 'Digite o d20 que saiu (1 a 20); o app soma o resto.'

const readInt = (text: string): number | null => (/^\d+$/.test(text.trim()) ? Number(text.trim()) : null)

/** O maior valor de um grupo de dados a mais (o 1d4 vai de 1 a 4). */
const maxOf = (die: GuideExtraDice) => die.count * die.sides

/** "1d4 de Bênção (1 a 4)". */
export function describeExtraDie(die: GuideExtraDice): string {
  return `${die.count}d${die.sides} de ${die.label} (${die.count} a ${maxOf(die)})`
}

/** O rótulo do campo do dado a mais: "1d4 de Bênção (1 a 4), somado ao d20". */
export function extraDieLabel(die: GuideExtraDice): string {
  return `${describeExtraDie(die)}, ${die.sign < 0 ? 'subtraído do' : 'somado ao'} d20`
}

/** O aviso do dado a mais que ainda falta, com o d20 já digitado. */
export function describeMissingDie(die: GuideExtraDice): string {
  return `Falta o ${describeExtraDie(die)}; o app soma o resto.`
}

/** O aviso do dado a mais digitado fora do que ele pode dar. */
export function describeInvalidDie(die: GuideExtraDice): string {
  return `Digite o ${die.count}d${die.sides} que saiu (${die.count} a ${maxOf(die)}).`
}

/** O valor digitado de um grupo de dados a mais, ou null fora de count…count×lados. */
export function readExtraDie(text: string, die: GuideExtraDice): number | null {
  const value = readInt(text)
  return value !== null && value >= die.count && value <= maxOf(die) ? value : null
}

export interface DeathSaveReading {
  /** O d20 natural, de 1 a 20, ou null. */
  natural: number | null
  /** O texto do d20 não é um d20: o campo fica inválido. Vazio não é inválido. */
  naturalInvalid: boolean
  /** Cada dado a mais, com o valor lido e se o texto dele é inválido (vazio não é). */
  extras: { die: GuideExtraDice; value: number | null; invalid: boolean }[]
  /** O dado a mais ainda vazio que impede registrar: o d20 já vale e não decide sozinho. */
  missing: GuideExtraDice | null
  /** O total do teste, para registrar; null enquanto falta algo. */
  total: number | null
}

export function readDeathSave(
  text: string,
  extraText: readonly string[],
  dice: readonly GuideExtraDice[],
  modifier: number,
): DeathSaveReading {
  const typed = readInt(text)
  const natural = typed !== null && typed >= 1 && typed <= 20 ? typed : null
  const extras = dice.map((die, i) => {
    const raw = extraText[i] ?? ''
    const value = readExtraDie(raw, die)
    return { die, value, invalid: raw.trim() !== '' && value === null }
  })
  const decidesAlone = natural === 1 || natural === 20
  const pending = natural !== null && !decidesAlone ? extras.find(e => e.value === null) : undefined
  const sum = extras.reduce((acc, e) => acc + e.die.sign * (e.value ?? 0), 0)
  return {
    natural,
    naturalInvalid: text.trim() !== '' && natural === null,
    extras,
    // O inválido já diz o que falta no campo dele.
    missing: pending && !pending.invalid ? pending.die : null,
    total: natural === null || pending ? null : natural + modifier + sum,
  }
}
