import type { BaseAbilityScores } from '@rpg/rules/systems/dnd5e/types/character'
import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import { ALL_ABILITY_SCORES, STANDARD_ARRAY } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'

/*
 * A distribuição por toque (o protótipo, sAtributos; fluxos F2, passo 6): os seis valores do arranjo
 * padrão, ou os seis rolados, um em cada atributo. Cada toque dá ao atributo o maior valor que sobrou,
 * e o toque de novo o devolve. Nenhuma conta aqui perde um valor do conjunto.
 */

/** Os valores a distribuir, do maior ao menor: o arranjo padrão, ou os seis rolados (nenhum antes da rolagem). */
export function getPoolValues(method: 'standard-array' | 'roll', rolledValues: readonly number[]): number[] {
  if (method === 'standard-array') return [...STANDARD_ARRAY]
  return rolledValues.length === 6 ? [...rolledValues].sort((a, b) => b - a) : []
}

/**
 * Os valores do conjunto que ainda não estão em nenhum atributo, do maior ao menor. O conjunto pode
 * repetir valor (a rolagem), então cada valor dado tira uma cópia só; o que não é do conjunto (a ficha
 * importada) não tira nada.
 */
export function getFreeValues(pool: readonly number[], scores: BaseAbilityScores): number[] {
  const free = [...pool]
  for (const ability of ALL_ABILITY_SCORES) {
    const value = scores[ability]
    const index = value === null ? -1 : free.indexOf(value)
    if (index !== -1) free.splice(index, 1)
  }
  return free
}

/** Um valor do conjunto, e se já está num atributo. */
export interface PoolValue {
  value: number
  used: boolean
}

/** O conjunto na ordem, do maior ao menor, com os usados marcados primeiro entre os iguais. */
export function getPoolState(pool: readonly number[], scores: BaseAbilityScores): PoolValue[] {
  const left = new Map<number, number>()
  for (const value of getFreeValues(pool, scores)) left.set(value, (left.get(value) ?? 0) + 1)
  const total = new Map<number, number>()
  for (const value of pool) total.set(value, (total.get(value) ?? 0) + 1)
  const seen = new Map<number, number>()
  return pool.map(value => {
    const index = seen.get(value) ?? 0
    seen.set(value, index + 1)
    // Dos iguais, os primeiros são os usados: "~~15~~ 15".
    return { value, used: index < (total.get(value) ?? 0) - (left.get(value) ?? 0) }
  })
}

/** O que um toque fez, para a tela dizer. */
export interface AssignResult {
  scores: BaseAbilityScores
  /** O valor que o atributo recebeu; null quando ele devolveu o dele, ou quando não sobrou nenhum. */
  given: number | null
  /** O valor que o atributo devolveu. */
  returned: number | null
  /** O último atributo que recebeu sozinho o último valor. */
  filled: { ability: AbilityScore; value: number } | null
}

/**
 * O toque num atributo: sem valor, ele recebe o maior que sobrou; com valor, ele o devolve. Quando o
 * toque que dá deixa um atributo só e um valor só, o último entra sozinho (só ao dar: ao devolver um
 * valor, nada se preenche, senão o toque de volta não teria efeito).
 */
export function assignNext(pool: readonly number[], scores: BaseAbilityScores, ability: AbilityScore): AssignResult {
  const current = scores[ability]
  if (current !== null) return { scores: { ...scores, [ability]: null }, given: null, returned: current, filled: null }
  const free = getFreeValues(pool, scores)
  if (free.length === 0) return { scores, given: null, returned: null, filled: null }
  const next = { ...scores, [ability]: free[0] }
  const empty = ALL_ABILITY_SCORES.filter(other => next[other] === null)
  const rest = getFreeValues(pool, next)
  if (empty.length === 1 && rest.length === 1) {
    next[empty[0]] = rest[0]
    return { scores: next, given: free[0], returned: null, filled: { ability: empty[0], value: rest[0] } }
  }
  return { scores: next, given: free[0], returned: null, filled: null }
}

/**
 * Põe `value` em `ability`, trocando com o atributo que o tinha (fora os de `keep`): o que estava em
 * `ability` vai para ele. Sem ninguém com o valor, ele sai do que sobrou, e o de antes volta. Sem o
 * valor livre nem trocável, nada muda.
 */
export function placeValue(
  pool: readonly number[],
  scores: BaseAbilityScores,
  ability: AbilityScore,
  value: number,
  keep: readonly AbilityScore[] = [],
): BaseAbilityScores {
  if (scores[ability] === value) return scores
  const holder = ALL_ABILITY_SCORES.find(other => other !== ability && !keep.includes(other) && scores[other] === value)
  if (holder) return { ...scores, [holder]: scores[ability], [ability]: value }
  return getFreeValues(pool, scores).includes(value) ? { ...scores, [ability]: value } : scores
}

/**
 * A sugestão da Construção Rápida: o maior valor do conjunto em `first` e o segundo em `second`, sem
 * apagar nada do resto. O que estava nos dois vai para quem tinha esses valores.
 */
export function placeQuickBuild(pool: readonly number[], scores: BaseAbilityScores, first: AbilityScore, second: AbilityScore): BaseAbilityScores {
  if (pool.length < 2) return scores
  const withFirst = placeValue(pool, scores, first, pool[0])
  return placeValue(pool, withFirst, second, pool[1], [first])
}

/** Os seis sem valor: o "Recomeçar a distribuição". O conjunto (os rolados) continua. */
export const EMPTY_SCORES: BaseAbilityScores = { STR: null, DEX: null, CON: null, INT: null, WIS: null, CHA: null }
