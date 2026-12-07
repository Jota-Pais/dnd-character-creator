import { useMemo } from 'react'
import type { AbilityMethod, BaseAbilityScores, CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import {
  ABILITY_LABELS, ALL_ABILITY_SCORES, CUSTOM_MAX, CUSTOM_MIN, POINT_BUY_COSTS, POINT_BUY_TOTAL, calculateModifier, getPointBuyCost,
  getRemainingPoints,
} from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getFinalAbilityScores, getRacialBonuses } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { getAreaPending } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import { formatSigned } from '../../../../../core/utils/formatSigned'
import { useCharacterStore } from '../../../stores/characterStore'
import type { ChangeQuestion } from '../../../../../core/ui/creator/changeQuestion'
import type { LimitReasons } from '../../../../../core/ui/creator/scoreTable'
import { EMPTY_SCORES, getFreeValues, getPoolState, getPoolValues, type AssignResult, type PoolValue } from './abilityPool'
import { getAbilitiesHelp, getRaceBonus, type AbilitiesHelpView, type RaceBonusView } from './abilitiesHelp'
import { getImprovementsView, type ImprovementsView } from './improvements/improvementsView'

export type { AbilitiesHelpView, QuickSuggestion, RaceBonusView } from './abilitiesHelp'

/** Os métodos na ordem da tela, com o nome e o que cada um é, com a página (PHB p. 13). */
export const ABILITY_METHODS: readonly { value: AbilityMethod; name: string; line: string }[] = [
  { value: 'standard-array', name: 'Arranjo padrão', line: 'Os valores 15, 14, 13, 12, 10 e 8, um em cada atributo (PHB p. 13).' },
  {
    value: 'point-buy',
    name: 'Compra de pontos',
    line: '27 pontos para gastar: cada atributo começa em 8 e vai até 15, e o valor mais alto custa mais. É uma variação, a critério do Mestre (PHB p. 13).',
  },
  {
    value: 'roll',
    name: 'Rolagem',
    line: '4d6 seis vezes, somando os três dados mais altos de cada vez, e um resultado em cada atributo (PHB p. 13). Os dados são do app; para usar os da mesa, escolha Livre.',
  },
  {
    value: 'custom',
    name: 'Livre',
    line: 'Fora do livro: cada atributo de 3 a 18, para os valores que vêm de fora do app, como os dados da mesa ou a regra do Mestre.',
  },
]

const methodName = (method: AbilityMethod) => ABILITY_METHODS.find(item => item.value === method)?.name ?? method
const abilityName = (ability: AbilityScore) => ABILITY_LABELS[ability].long

/** Uma linha da tabela: o atributo, o valor e o final com o modificador. */
export interface AbilityRowView {
  ability: AbilityScore
  name: string
  /** O valor do método, antes da raça; null sem valor. */
  base: number | null
  /** "17 (+3)", como o livro escreve (Bruenor, p. 13), ou "—" sem valor. */
  finalText: string
  /** Na compra e no livre: o menor e o maior valor que o "−" e o "+" alcançam agora (o que os pontos pagam). */
  range: { min: number; max: number } | null
  /** Na compra: o custo do valor ("custa 9"). */
  cost: string | null
  /**
   * O motivo de cada botão apagado, dito com ele: a nota embaixo da tabela (o custo de cada valor, a
   * faixa do livre) ou, na compra, o que sobra dos pontos.
   */
  reasons: LimitReasons
}

/** O arranjo padrão e a rolagem, depois de rolar: o conjunto e o que sobra. */
export interface AssignView {
  pool: PoolValue[]
  /** "Sobram 14, 13 e 8." ou "Os seis valores estão distribuídos." */
  remaining: string
  /** Algum atributo tem valor: o "Recomeçar a distribuição" aparece. */
  canReset: boolean
}

export interface AbilitiesStepView {
  /** O método da tela: sem método na ficha, o arranjo padrão, que já vem marcado (fluxos F2, passo 6). */
  method: AbilityMethod
  /** A ficha já guarda o método; sem ele, o toque no marcado o grava, com os valores de agora. */
  methodSaved: boolean
  methods: { value: AbilityMethod; name: string; checked: boolean }[]
  /** O que o método marcado é, embaixo dele. */
  methodLine: string
  rows: AbilityRowView[]
  /** O conjunto a distribuir por toque; null na compra, no livre e antes de rolar. */
  assign: AssignView | null
  /** A rolagem sem os seis valores: o "Rolar" no lugar da tabela. */
  needsRoll: boolean
  /** A compra: "Sobram 12 de 27 pontos." */
  budget: string | null
  /** Embaixo da tabela da compra e do livre: o custo de cada valor, ou a faixa. */
  rangeNote: string | null
  /** De onde vem a diferença entre o valor e o final. */
  finalNote: string | null
  help: AbilitiesHelpView | null
  raceBonus: RaceBonusView | null
  /** Os Aprimoramentos: o talento do humano variante e os incrementos alcançados; null sem nenhum. */
  improvements: ImprovementsView | null
  /**
   * O primeiro item que falta na etapa, para o "Resolver agora": o método (os seis com valor, sem
   * método: o arquivo com um método que este app não conhece), os valores, o bônus da raça ou um
   * espaço dos Aprimoramentos.
   */
  pendingTarget: 'method' | 'scores' | 'raceBonus' | 'improvements' | null
  /** O que trocar de método apaga; vazio, a troca não pergunta. */
  methodLosses: string[]
}

/** O maior valor que o "+" alcança na compra com os pontos que sobram (PHB p. 13: até 15). */
export function getAffordableMax(base: number, remaining: number): number {
  let max = base
  while (max < 15 && getPointBuyCost(max + 1) - getPointBuyCost(base) <= remaining) max++
  return max
}

/** "Sobram 14, 13 e 8." ou, sem nada livre, "Os seis valores estão distribuídos." */
export function describeRemaining(pool: readonly number[], scores: BaseAbilityScores): string {
  const free = getFreeValues(pool, scores)
  if (free.length === 0) return 'Os seis valores estão distribuídos.'
  return `${free.length === 1 ? 'Sobra' : 'Sobram'} ${joinPt(free.map(String))}.`
}

function describeBudget(remaining: number): string {
  if (remaining === 0) return `Os ${POINT_BUY_TOTAL} pontos foram gastos.`
  if (remaining < 0) return `A compra passou ${-remaining} ${remaining === -1 ? 'ponto' : 'pontos'} do limite de ${POINT_BUY_TOTAL}.`
  return `${remaining === 1 ? 'Sobra 1 ponto' : `Sobram ${remaining} pontos`} de ${POINT_BUY_TOTAL}.`
}

const COST_NOTE = `O custo de cada valor (PHB p. 13): ${joinPt(
  Object.entries(POINT_BUY_COSTS).map(([value, cost]) => `${value} custa ${cost}`),
)}.`

const CUSTOM_NOTE = `Cada atributo vai de ${CUSTOM_MIN} a ${CUSTOM_MAX}, a faixa dos dados.`

/** "+2 em Força e +1 em Destreza", só os que somam. */
function describeBonuses(bonuses: Record<AbilityScore, number>): string | null {
  const parts = ALL_ABILITY_SCORES.filter(ability => bonuses[ability] !== 0).map(ability => `${formatSigned(bonuses[ability])} em ${abilityName(ability)}`)
  return parts.length > 0 ? joinPt(parts) : null
}

/** O que separa o valor do final: o bônus da raça e os aprimoramentos (o que passa de 20 não entra). */
export function describeFinalSources(draft: CharacterDraft): string | null {
  if (!draft.race) return 'O final ganha o bônus da raça quando você a escolher, na etapa Raça.'
  const racial = getRacialBonuses(draft)
  const finals = getFinalAbilityScores(draft)
  const improvements = {} as Record<AbilityScore, number>
  // O teto de 20 pode comer o bônus (a ficha importada com 30): o que ele come não é aprimoramento negativo.
  for (const ability of ALL_ABILITY_SCORES) improvements[ability] = Math.max(0, finals[ability] - (draft.abilityScores[ability] ?? 10) - racial[ability])
  const race = describeBonuses(racial)
  const asi = describeBonuses(improvements)
  const parts = [race && `o bônus da raça (${race})`, asi && `os aprimoramentos (${asi})`].filter((part): part is string => !!part)
  return parts.length > 0 ? `O final soma ao valor ${joinPt(parts)}.` : null
}

/** O que trocar de método apaga, com o que já foi feito no de agora. */
export function getMethodLosses(draft: CharacterDraft): string[] {
  const scores = ALL_ABILITY_SCORES.map(ability => draft.abilityScores[ability])
  switch (draft.abilityMethod) {
    case 'roll': {
      if (draft.rolledValues.length === 0) return []
      return scores.some(score => score !== null) ? ['os seis valores rolados', 'a distribuição deles'] : ['os seis valores rolados']
    }
    case 'point-buy':
      return scores.some(score => score !== 8) ? ['os pontos gastos'] : []
    case 'custom':
      return scores.some(score => score !== 10) ? ['os valores que você pôs'] : []
    default:
      return scores.some(score => score !== null) ? ['a distribuição dos valores'] : []
  }
}

/** A pergunta antes de trocar de método, quando ele apaga o que foi feito. */
export function describeMethodChange(from: AbilityMethod, to: AbilityMethod, losses: readonly string[]): ChangeQuestion {
  return {
    title: `Trocar ${methodName(from)} por ${methodName(to)}?`,
    text: `Trocar de método apaga ${joinPt(losses)}.`,
    confirmLabel: `Trocar por ${methodName(to)}`,
    cancelLabel: `Manter ${methodName(from)}`,
  }
}

export const REROLL_QUESTION: ChangeQuestion = {
  title: 'Rolar de novo?',
  text: 'Os seis valores de agora saem, e os atributos ficam sem valor.',
  confirmLabel: 'Rolar de novo',
  cancelLabel: 'Manter os valores',
}

/** O que o toque num atributo fez, para o leitor de tela: "15 em Força. Sobram 14, 13, 12, 10 e 8." */
export function describeAssign(ability: AbilityScore, result: AssignResult, pool: readonly number[]): string {
  const what =
    result.returned !== null
      ? `${abilityName(ability)} devolveu o ${result.returned}.`
      : result.given !== null
        ? `${result.given} em ${abilityName(ability)}.${result.filled ? ` ${result.filled.value} em ${abilityName(result.filled.ability)}, o último.` : ''}`
        : 'Nenhum valor sobrou: toque num atributo com valor para devolvê-lo.'
  return `${what} ${describeRemaining(pool, result.scores)}`
}

/** O que a sugestão da Ajuda fez: "15 em Força e 14 em Constituição. Sobram 13, 12, 10 e 8." */
export function describePlaced(first: AbilityScore, second: AbilityScore, pool: readonly number[], scores: BaseAbilityScores): string {
  return `${pool[0]} em ${abilityName(first)} e ${pool[1]} em ${abilityName(second)}. ${describeRemaining(pool, scores)}`
}

/** A rolagem feita, do maior ao menor: "Rolados 16, 14, 12, 11, 9 e 7." */
export function describeRolled(values: readonly number[]): string {
  return `Rolados ${joinPt([...values].sort((a, b) => b - a).map(String))}.`
}

/** O "Recomeçar a distribuição" feito. */
export function describeReset(pool: readonly number[]): string {
  return `Os atributos ficaram sem valor. ${describeRemaining(pool, EMPTY_SCORES)}`
}

/** A tabela: o valor, o final e, na compra e no livre, o alcance do "−" e do "+". */
function getRows(draft: CharacterDraft, method: AbilityMethod): AbilityRowView[] {
  const finals = getFinalAbilityScores(draft)
  const remaining = method === 'point-buy' ? getRemainingPoints(pointBuyScores(draft.abilityScores)) : 0
  return ALL_ABILITY_SCORES.map(ability => {
    const base = draft.abilityScores[ability]
    const final = base === null ? null : finals[ability]
    const row: AbilityRowView = {
      ability,
      name: abilityName(ability),
      base,
      finalText: final === null ? '—' : `${final} (${formatSigned(calculateModifier(final))})`,
      range: null,
      cost: null,
      reasons: { decrease: null, increase: null },
    }
    if (method === 'point-buy') {
      const value = base ?? 8
      const max = getAffordableMax(value, remaining)
      // O "+" para no 15, o fim da tabela de custos, ou onde os pontos acabam.
      const reasons: LimitReasons = { decrease: value <= 8 ? 'note' : null, increase: value >= max ? (value >= 15 ? 'note' : 'budget') : null }
      return { ...row, range: { min: 8, max }, cost: `custa ${getPointBuyCost(value)}`, reasons }
    }
    if (method === 'custom') {
      const value = base ?? CUSTOM_MIN
      const reasons: LimitReasons = { decrease: value <= CUSTOM_MIN ? 'note' : null, increase: value >= CUSTOM_MAX ? 'note' : null }
      return { ...row, range: { min: CUSTOM_MIN, max: CUSTOM_MAX }, reasons }
    }
    return row
  })
}

/** A compra conta o atributo sem valor (a ficha importada) como 8, o começo dela. */
function pointBuyScores(scores: BaseAbilityScores): Record<AbilityScore, number> {
  const out = {} as Record<AbilityScore, number>
  for (const ability of ALL_ABILITY_SCORES) out[ability] = scores[ability] ?? 8
  return out
}

/** A etapa Atributos inteira, para a tela. */
export function getAbilitiesStepView(draft: CharacterDraft, help: boolean): AbilitiesStepView {
  const method = draft.abilityMethod ?? 'standard-array'
  const distributes = method === 'standard-array' || method === 'roll'
  const pool = distributes ? getPoolValues(method, draft.rolledValues) : []
  const scores = draft.abilityScores
  const assign: AssignView | null =
    pool.length > 0
      ? { pool: getPoolState(pool, scores), remaining: describeRemaining(pool, scores), canReset: ALL_ABILITY_SCORES.some(a => scores[a] !== null) }
      : null
  const scoresPending = getAreaPending(draft, 'abilities').length > 0
  const methodPending = scoresPending && draft.abilityMethod === null && ALL_ABILITY_SCORES.every(a => scores[a] !== null)
  // Só o bônus à escolha: o talento do humano variante, também da etapa, mora nos Aprimoramentos.
  const raceBonus = getRaceBonus(draft, help)
  const raceBonusPending = !!raceBonus && raceBonus.counter.chosen < raceBonus.counter.total
  const improvements = getImprovementsView(draft)
  return {
    method,
    methodSaved: draft.abilityMethod !== null,
    methods: ABILITY_METHODS.map(item => ({ value: item.value, name: item.name, checked: item.value === method })),
    methodLine: ABILITY_METHODS.find(item => item.value === method)?.line ?? '',
    rows: getRows(draft, method),
    assign,
    needsRoll: method === 'roll' && pool.length === 0,
    budget: method === 'point-buy' ? describeBudget(getRemainingPoints(pointBuyScores(scores))) : null,
    rangeNote: method === 'point-buy' ? COST_NOTE : method === 'custom' ? CUSTOM_NOTE : null,
    finalNote: describeFinalSources(draft),
    help: help ? getAbilitiesHelp(draft, method, pool) : null,
    raceBonus,
    improvements,
    pendingTarget: methodPending
      ? 'method'
      : scoresPending
        ? 'scores'
        : raceBonusPending
          ? 'raceBonus'
          : improvements?.firstPending
            ? 'improvements'
            : null,
    methodLosses: getMethodLosses(draft),
  }
}

/** A vista da etapa sobre a ficha da store. */
export function useAbilitiesStepView(help: boolean): AbilitiesStepView {
  const draft = useCharacterStore(state => state.draft)
  return useMemo(() => getAbilitiesStepView(draft, help), [draft, help])
}
