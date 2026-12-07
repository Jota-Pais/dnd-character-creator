import type { LongRestPreview } from '@rpg/rules/systems/dnd5e/utils/playState'
import { countLabel } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import { ordinal } from '../playFormat'

/**
 * Corta a escolha de Dados de Vida ao que o estado atual permite: cada tipo até o que foi gasto
 * dele, o total até o que volta (os maiores primeiro). Tipo que não está mais no poço sai.
 */
export function fitHitDiceChoice(
  choice: Readonly<Record<number, number>>,
  pool: readonly { die: number; spent: number }[],
  recoverable: number,
): Record<number, number> {
  let left = Math.max(0, recoverable)
  const fitted: Record<number, number> = {}
  for (const p of [...pool].sort((a, b) => b.die - a.die)) {
    const count = Math.max(0, Math.min(choice[p.die] ?? 0, p.spent, left))
    if (count > 0) fitted[p.die] = count
    left -= count
  }
  return fitted
}

/**
 * O que volta ao concluir o descanso longo, uma linha por coisa: o PV (que desce quando o ajuste
 * temporário do máximo acaba), os Dados de Vida (quando não há tipos a escolher), os espaços, o
 * Pacto e os recursos. Bloqueado, nada.
 */
export function getLongRestGains(preview: LongRestPreview, pickTypes: boolean): string[] {
  if (preview.blocked) return []
  const { hp } = preview
  const slots = preview.spellSlots.map((n, i) => ({ level: i + 1, n })).filter(s => s.n > 0)
  return [
    hp.after !== hp.before
      ? `PV ${hp.before} → ${hp.after} (o máximo${hp.after < hp.before ? ', sem o ajuste' : ''})`
      : `PV ${hp.before}: já no máximo`,
    ...(preview.hitDice.recoverable > 0 && !pickTypes
      ? [countLabel(preview.hitDice.recoverable, 'Dado de Vida', 'Dados de Vida')]
      : []),
    ...(slots.length > 0 ? [`Espaços de magia: ${slots.map(s => `${s.n} de ${ordinal(s.level)}`).join(', ')}`] : []),
    ...(preview.pactSlots > 0 ? [countLabel(preview.pactSlots, 'espaço de Pacto', 'espaços de Pacto')] : []),
    ...preview.resources.map(r => r.name),
  ]
}
