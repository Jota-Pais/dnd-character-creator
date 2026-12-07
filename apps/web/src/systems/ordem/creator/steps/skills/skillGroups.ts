import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { formatDicePool, type DicePool } from '@rpg/rules/systems/ordem/utils/attributeUtils'
import { GRADE_BONUS, getSkillGrade } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getSkillBonusTotal, getSkillDicePool } from '@rpg/rules/systems/ordem/utils/sheetEffects'
import { SKILLS, getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'
import type { ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import { patchDraft, type SkillPatch } from './skillPatch'

/** As perícias na ordem da Tabela 2.1, que já é a dos nomes. */
export const SKILL_IDS: readonly string[] = SKILLS.map(skill => skill.id)

export interface SkillOption {
  value: string
  name: string
  /** Com a Ajuda e os atributos distribuídos, o teste da perícia com a escolha: "2d20 +5". */
  check: string | null
  checked: boolean
  /** A marcada que não vale, com o que fazer. */
  reason?: string
  /** O destaque da Ajuda: nenhuma outra opção da escolha tem mais dados nem mais bônus. */
  suggested: boolean
}

export interface SkillGroup {
  key: string
  /** O nome do botão da seção: "Perícias livres (Combatente)". */
  title: string
  /** O nome do grupo de opções para o leitor de tela. */
  label: string
  /** O que se escolhe, numa frase. */
  description: string
  kind: 'radio' | 'checkbox'
  counter: ChoiceCounter
  needsChange: boolean
  /** O escolhido, com a seção fechada: "Luta e Atletismo". */
  summary?: string
  /** O que a ficha guarda, na ordem dela: o toque parte daqui. */
  chosen: readonly string[]
  options: SkillOption[]
  /** O que não aparece e por quê. */
  hidden: string | null
  /** A escolha de caixa cheia: o motivo do bloqueio das livres. */
  limitReason?: string
  /** A de 1: tocar em outra opção troca a marcada. */
  swaps: boolean
  /** O motor tem pendência nesta escolha: o "Resolver agora" vai à primeira assim. */
  pending: boolean
  /** O NEX que dá a escolha: as da criação vêm primeiro (0), as da progressão na ordem do NEX. */
  sortNex: number
  /** O que a ficha grava com os marcados de depois do toque. */
  patch: (next: string[]) => SkillPatch
}

/** O que cada grupo recebe de quem o monta (`sourceGroups.ts`). */
export interface GroupInput {
  key: string
  title: string
  label: string
  description: string
  total: number
  chosen: readonly string[]
  /** As opções livres, já sem o que outra fonte dá: o motor as entrega assim. */
  available: readonly string[]
  /** Os motivos das marcadas que não valem, por id. */
  reasons: Readonly<Record<string, string>>
  hidden: string | null
  /** A mesma conta das pendências do motor (`creatorSteps.ts`) para esta escolha. */
  pending: boolean
  sortNex: number
  patch: (next: string[]) => SkillPatch
}

/** O teste de uma perícia: os dados do atributo e o bônus (o do grau e os incondicionais da ficha). */
export interface SkillCheck {
  pool: DicePool
  bonus: number
}

/** O teste que a perícia teria com a escolha, para a Ajuda. */
export type CheckOf = (input: GroupInput, id: string, swaps: boolean) => SkillCheck

/**
 * O teste de cada perícia, pelo motor: os dados (`getSkillDicePool`) e o bônus do grau que ela teria
 * com a escolha (`getSkillGrade` sobre a ficha com ela marcada, e `GRADE_BONUS`), mais os bônus
 * incondicionais da ficha (`getSkillBonusTotal`). É a soma da ficha impressa (as colunas Treino e
 * Outros) e do `skillModifier` das reações de defesa; o motor não tem uma função que a dê pronta.
 */
export function skillChecks(draft: OrdemCharacterDraft): CheckOf {
  const pools = new Map<string, DicePool>()
  const others = new Map<string, number>()
  const poolOf = (id: string) => {
    if (!pools.has(id)) pools.set(id, getSkillDicePool(draft, id))
    return pools.get(id)!
  }
  const otherOf = (id: string) => {
    if (!others.has(id)) others.set(id, getSkillBonusTotal(draft, id))
    return others.get(id)!
  }
  return (input, id, swaps) => {
    const marked = input.chosen.includes(id)
    const next = marked ? [...input.chosen] : swaps ? [id] : [...input.chosen, id]
    const grade = getSkillGrade(marked ? draft : patchDraft(draft, input.patch(next)), id)
    return { pool: poolOf(id), bonus: GRADE_BONUS[grade] + otherOf(id) }
  }
}

function signed(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`
}

export function formatCheck(check: SkillCheck): string {
  return `${formatDicePool(check.pool)} ${signed(check.bonus)}`
}

/**
 * As opções em destaque: as que não perdem para nenhuma outra nem nos dados nem no bônus. O motor não
 * compara "3d20 +5" com "2d20 +10", então, sem uma que vença nos dois, nada se destaca; com todas
 * iguais, também não. O dado de pior resultado (a penalidade em dados) não entra na comparação.
 */
export function strongestOf(checks: ReadonlyMap<string, SkillCheck>): Set<string> {
  const entries = [...checks]
  const beats = (a: SkillCheck, b: SkillCheck) =>
    a.pool.mode === 'best' && b.pool.mode === 'best' && a.pool.dice >= b.pool.dice && a.bonus >= b.bonus
  const top = entries.filter(([, a]) => entries.every(([, b]) => beats(a, b)))
  return new Set(top.length === entries.length ? [] : top.map(([id]) => id))
}

/** "Já são 3: desmarque uma para trocar."; a de 1 só tem limite com marcadas a mais. */
function limitReasonOf(total: number): string {
  return total === 1 ? 'Só cabe uma: desmarque para trocar.' : `Já são ${total}: desmarque uma para trocar.`
}

/** "Ciências e Investigação não aparecem: já vêm da origem Acadêmico.", uma frase por fonte, na ordem dada. */
export function describeGiven(entries: readonly { id: string; from: string }[]): string | null {
  const bySource = new Map<string, string[]>()
  for (const { id, from } of entries) bySource.set(from, [...(bySource.get(from) ?? []), getSkillName(id)])
  const sentences = [...bySource].map(([from, names]) => {
    const plural = names.length > 1
    return `${joinPt(names)} não ${plural ? 'aparecem' : 'aparece'}: já ${plural ? 'vêm' : 'vem'} ${from}.`
  })
  return sentences.length > 0 ? sentences.join(' ') : null
}

/**
 * Um grupo de escolha: as opções livres e as marcadas sempre, mesmo fora delas, com o motivo. A de 1
 * é rádio (a outra opção troca a marcada); a de N, e a de 1 com marcadas a mais, para no limite. Sem
 * nada a escolher (as escolhas de grupo que a classe não tem), ficam só as marcadas, para desmarcar.
 */
export function buildGroup(input: GroupInput, checkOf: CheckOf | null): SkillGroup {
  const { chosen, total } = input
  const free = total === 0 ? [] : input.available
  const shown = new Set([...free, ...chosen])
  const ids = [...SKILL_IDS.filter(id => shown.has(id)), ...[...new Set(chosen)].filter(id => !SKILL_IDS.includes(id))]
  const swaps = total === 1 && chosen.length <= 1
  // A marcada a trocar não mostra número nem entra no destaque.
  const invalid = (id: string) => chosen.includes(id) && input.reasons[id] !== undefined
  const checks = new Map<string, SkillCheck>()
  if (checkOf) for (const id of ids) if (SKILL_IDS.includes(id) && !invalid(id)) checks.set(id, checkOf(input, id, swaps))
  const strongest = strongestOf(checks)
  const options = ids.map((id): SkillOption => {
    const check = checks.get(id)
    return {
      value: id,
      name: getSkillName(id),
      check: check ? formatCheck(check) : null,
      checked: chosen.includes(id),
      reason: chosen.includes(id) ? input.reasons[id] : undefined,
      suggested: strongest.has(id),
    }
  })
  return {
    key: input.key,
    title: input.title,
    label: input.label,
    description: input.description,
    kind: swaps ? 'radio' : 'checkbox',
    counter: { chosen: chosen.length, total },
    needsChange: options.some(option => option.reason !== undefined),
    summary: chosen.length > 0 ? joinPt(chosen.map(getSkillName)) : undefined,
    chosen,
    options,
    hidden: total === 0 ? null : input.hidden,
    // Na que troca, nada se bloqueia; sem nada a escolher, não há livre a bloquear.
    limitReason: swaps || total === 0 ? undefined : limitReasonOf(total),
    swaps,
    pending: input.pending,
    sortNex: input.sortNex,
    patch: input.patch,
  }
}

/**
 * O toque numa opção (o `toggleChoice` do D&D, que um sistema não importa do outro): a marcada sai;
 * na de 1, a nova troca a marcada; na de N, cheia, a nova não entra (null).
 */
export function toggleChoice(selected: readonly string[], id: string, max: number, swap: boolean): string[] | null {
  if (selected.includes(id)) return selected.filter(item => item !== id)
  if (swap) return [id]
  if (selected.length >= max) return null
  return [...selected, id]
}
