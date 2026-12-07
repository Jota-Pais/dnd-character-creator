import type { GuideReason, RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'

const names = (reasons: GuideReason[]) => reasons.map(reason => reason.label).join(', ')

/**
 * Quem mudou o jeito de rolar, para a sublinha da linha da jogada (decisão do teste do protótipo:
 * "a condição que muda uma jogada aparece na linha dela"): "Desvantagem: Caído", "Vantagem: Fúria",
 * "Vantagem (Fúria) e desvantagem (Caído) se anulam" e "Falha automática: Paralisado". Null quando
 * nada muda o modo: a linha fica com a sublinha dela. As mesmas fontes e a mesma regra da pág. 175 do
 * `describeRollGuide`, que dá o nome do botão.
 */
export function describeRollReasons(entry: RollGuideEntry): string | null {
  const parts: string[] = []
  if (entry.mode === 'advantage') parts.push(`Vantagem: ${names(entry.advantage)}`)
  else if (entry.mode === 'disadvantage') parts.push(`Desvantagem: ${names(entry.disadvantage)}`)
  else if (entry.advantage.length > 0 && entry.disadvantage.length > 0) {
    parts.push(`Vantagem (${names(entry.advantage)}) e desvantagem (${names(entry.disadvantage)}) se anulam`)
  }
  if (entry.autoFail.length > 0) parts.push(`Falha automática: ${names(entry.autoFail)}`)
  return parts.length > 0 ? parts.join(' · ') : null
}
