import type { PlayNotice, PlayResult, PlaySheet, PlayState } from '@rpg/rules/systems/dnd5e/types/playState'
import { getTurnExtraActions, performAction } from '@rpg/rules/systems/dnd5e/utils/playState'

/** A ação Atacar (`data/combat-actions.json`, pág. 194). */
export const ATTACK_ACTION_ID = 'attack'

const isRefusal = (n: PlayNotice) => n.kind === 'refused' || n.kind === 'unresolvedRule'

/** O que o "Atacar" daria agora, antes do toque: a recusa do motor, ou os avisos de regra (a ação já usada). */
export type AttackPreview = { refused: string | null; warnings: string[] }

export function previewAttack(state: PlayState, sheet: PlaySheet): AttackPreview {
  const { notices } = performAction(state, sheet, ATTACK_ACTION_ID, { now: 0 })
  return {
    refused: notices.find(isRefusal)?.text ?? null,
    warnings: notices.filter(n => n.kind === 'warning').map(n => n.text),
  }
}

/** A resposta do toque: o que a folha diz na região viva dela, porque o aviso do pé fica atrás da folha. */
export type AttackResponse = { lines: string[]; refused: boolean }

/**
 * O que o toque fez, pelo resultado do `performAction`: a recusa; ou a ação marcada — com a ação a
 * mais do turno (o Surto de Ação, a Velocidade), quando o gasto saiu dela — e os avisos de regra.
 */
export function describeAttackTap(before: PlayState, sheet: PlaySheet, result: PlayResult): AttackResponse {
  const refusal = result.notices.find(isRefusal)
  if (refusal) return { lines: [refusal.text], refused: true }
  const usedExtra = getTurnExtraActions(result.state, sheet) < getTurnExtraActions(before, sheet)
  const marked = usedExtra ? 'Ação Atacar marcada com a ação a mais deste turno.' : 'Ação Atacar marcada neste turno.'
  return { lines: [marked, ...result.notices.filter(n => n.kind === 'warning').map(n => n.text)], refused: false }
}

/** A linha embaixo do "Atacar", antes do toque. */
export function describeAttackHint(attacksPerAction: number): string {
  return attacksPerAction > 1
    ? `Marca a ação Atacar no turno. Ela tem ${attacksPerAction} ataques: um toque marca a ação, e você rola os ${attacksPerAction}.`
    : 'Marca a ação Atacar no turno.'
}

/** O que diz a folha com a ação já marcada: os outros ataques do Ataque Extra são da mesma ação. */
export function describeMarkedAttack(attacksPerAction: number): string {
  return attacksPerAction > 1
    ? `A ação Atacar já está marcada neste turno. Os ${attacksPerAction} ataques são desta mesma ação: role os outros sem marcar de novo.`
    : 'A ação Atacar já está marcada neste turno.'
}

/** A linha do "Atacar com a ação a mais", ou o caminho de quem já está em outro turno. */
export function describeExtraAttack(extraActions: number): string {
  if (extraActions === 0) return 'Se já é outro turno, toque em Novo turno, na aba Ações.'
  return extraActions === 1
    ? 'Você tem uma ação a mais neste turno: ela pode ser outra ação Atacar.'
    : `Você tem ${extraActions} ações a mais neste turno: cada uma pode ser outra ação Atacar.`
}
