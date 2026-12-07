import type { PlayNotice, PlaySheet, PlayState } from '@rpg/rules/systems/dnd5e/types/playState'
import {
  completeShortRest, endTogglesOnRest, getCurrentHp, getEffectiveMaxHp, isAtZeroHp, previewShortRest, recordRoll, spendHitDie,
  type ShortRestPreview,
} from '@rpg/rules/systems/dnd5e/utils/playState'
import { countLabel } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import type { PlayOperation, ShortRestSpend } from '../../stores/playStore'

export const isRefused = (notices: readonly PlayNotice[]) => notices.some(n => n.kind === 'refused')

/** O rascunho aplicado: o estado de depois, a conta de cada dado, os alertas (uma vez cada) e a recusa. */
export type SpendSimulation = { state: PlayState; lines: string[]; warnings: string[]; refused: string | null }

/**
 * Aplica o rascunho a `start`, só para mostrar (nada é gravado): a conta de cada dado, o PV parcial e
 * o que ainda resta. Para no primeiro dado recusado.
 */
export function simulateSpends(start: PlayState, sheet: PlaySheet, spends: readonly ShortRestSpend[]): SpendSimulation {
  let current = start
  const lines: string[] = []
  const warnings: string[] = []
  for (const s of spends) {
    const r = spendHitDie(current, sheet, { die: s.die, value: s.value })
    const refusal = r.notices.find(n => n.kind === 'refused')
    if (refusal) return { state: current, lines, warnings, refused: refusal.text }
    current = r.state
    for (const n of r.notices) {
      if (n.kind === 'hitDie') lines.push(n.text)
      else if (n.kind === 'warning' && !warnings.includes(n.text)) warnings.push(n.text)
    }
  }
  return { state: current, lines, warnings, refused: null }
}

/** O que o passo do descanso curto mostra, sobre o estado de agora e o rascunho. */
export type ShortRestDraft = {
  /**
   * De onde os Dados de Vida partem: o efeito que acaba no descanso (a Fúria) termina no começo dele,
   * e os dados, gastos no fim (pág. 188), veem o estado de depois — com a exaustão do Frenesi já no PV
   * máximo.
   */
  start: PlayState
  simulation: SpendSimulation
  /** O que o descanso devolve; com `blockReason`, o fim de um efeito leva à exaustão 6, e ele não vale. */
  preview: ShortRestPreview
  /**
   * Por que não se gastam Dados de Vida agora, com o descanso valendo: a 0 PV (decisão de
   * 2026-10-25), com o texto da própria recusa.
   */
  diceBlocked: string | null
  /** O que volta ao concluir, além do que os Dados de Vida curarem. */
  comesBack: string[]
  hp: { before: number; after: number; max: number }
}

export function getShortRestDraft(state: PlayState, sheet: PlaySheet, spends: readonly ShortRestSpend[]): ShortRestDraft {
  const ending = endTogglesOnRest(state, sheet, 'shortRest')
  const start = isRefused(ending.notices) ? state : ending.state
  const simulation = simulateSpends(start, sheet, spends)
  const preview = previewShortRest(state, sheet)
  const firstDie = sheet.hitDice[0]?.die
  const diceBlocked = isAtZeroHp(state) && firstDie !== undefined
    ? spendHitDie(state, sheet, { die: firstDie, value: 1 }).notices.find(n => n.kind === 'refused')?.text ?? null
    : null
  return {
    start,
    simulation,
    preview,
    diceBlocked,
    comesBack: [
      ...(preview.pactSlots > 0 ? [countLabel(preview.pactSlots, 'espaço de Pacto', 'espaços de Pacto')] : []),
      ...preview.resources.map(r => r.name),
    ],
    hp: {
      before: getCurrentHp(start, sheet),
      after: getCurrentHp(simulation.state, sheet),
      max: getEffectiveMaxHp(simulation.state, sheet),
    },
  }
}

/**
 * O "Concluir" do descanso curto, numa operação só (um passo do desfazer): o efeito que acaba no
 * descanso termina antes dos dados, como no rascunho; depois os Dados de Vida, com a rolagem do app
 * de cada um no histórico; por fim o que o descanso devolve (`completeShortRest`). A conta de cada dado
 * o jogador já viu no rascunho: o aviso leva só o resumo e os alertas, uma vez cada.
 */
export function completeShortRestDraft(spends: readonly ShortRestSpend[]): PlayOperation {
  return (st, sh) => {
    const ending = endTogglesOnRest(st, sh, 'shortRest')
    if (isRefused(ending.notices)) return { state: st, notices: ending.notices }
    let current = ending.state
    const notices: PlayNotice[] = []
    for (const s of spends) {
      const r = spendHitDie(current, sh, { die: s.die, value: s.value })
      if (isRefused(r.notices)) return { state: st, notices: r.notices }
      current = s.record ? recordRoll(r.state, s.record).state : r.state
      for (const n of r.notices) {
        if (n.kind === 'hitDie' || n.kind === 'healed') continue
        if (!notices.some(m => m.kind === n.kind && m.text === n.text)) notices.push(n)
      }
    }
    if (spends.length > 0) {
      const before = getCurrentHp(ending.state, sh)
      const after = getCurrentHp(current, sh)
      notices.unshift({
        kind: 'healed',
        text: `${countLabel(spends.length, 'Dado de Vida', 'Dados de Vida')}: +${after - before} PV (${before} → ${after}).`,
      })
    }
    const rest = completeShortRest(current, sh, { hitDiceSpent: spends.length })
    if (isRefused(rest.notices)) return { state: st, notices: rest.notices }
    const all = [...ending.notices, ...notices, ...rest.notices]
    return { state: rest.state, notices: all.length > 0 ? all : [{ kind: 'info', text: 'Descanso curto concluído.' }] }
  }
}
