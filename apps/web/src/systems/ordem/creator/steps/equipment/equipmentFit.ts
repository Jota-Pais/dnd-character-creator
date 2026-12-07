import { countLabel } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemPatente } from '@rpg/rules/systems/ordem/types/patente'
import { CATEGORY_ROMAN, fitsPatenteSlots, getEffectiveCategoryCounts, getLoadState } from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { getCategoryLimit, getPatente } from '@rpg/rules/systems/ordem/utils/patenteUtils'

/** Se a mudança cabe na patente e na carga, e o porquê de não caber ou o aviso de que cabe com custo. */
export interface FitCheck {
  ok: boolean
  /** Por que não cabe, à vista ao lado do controle apagado. */
  reason?: string
  /** Cabe, mas com consequência (a sobrecarga). */
  note?: string
}

/** Quantos itens têm a categoria `k` ou maior, e quantas vagas a patente tem de `k` para cima. */
function cumulative(counts: readonly number[], patente: OrdemPatente, k: number): { items: number; slots: number } {
  let items = 0
  let slots = 0
  for (let c = k; c <= 4; c++) {
    items += counts[c] ?? 0
    slots += getCategoryLimit(patente, c)
  }
  return { items, slots }
}

/**
 * O que passa das vagas da patente (Tabela 3.1, com o item menor descendo em vaga maior): a
 * categoria mais alta que estoura, como o motor a diz nas pendências. Cabendo, `null`.
 */
export function describeSlotOverflow(counts: readonly number[], patente: OrdemPatente): string | null {
  for (let k = 4; k >= 1; k--) {
    const { items, slots } = cumulative(counts, patente, k)
    if (items <= slots) continue
    const room = slots === 0 ? 'não tem vaga' : `tem ${countLabel(slots, 'vaga', 'vagas')}`
    return `${patente.name} ${room} de categoria ${CATEGORY_ROMAN[k]} ou maior para ${countLabel(items, 'item', 'itens')}.`
  }
  return null
}

/** A mudança aumenta o que disputa alguma vaga? Item de categoria 0 e item que desce não aumentam. */
function takesMoreSlots(before: readonly number[], after: readonly number[]): boolean {
  let a = 0
  let b = 0
  for (let k = 4; k >= 1; k--) {
    a += before[k] ?? 0
    b += after[k] ?? 0
    if (b > a) return true
  }
  return false
}

/**
 * A mudança (`next`) cabe? Não cabe quando passa das vagas da patente ou do dobro da carga — e só
 * quando ela piora o que já está: com a patente estourada, o item de categoria 0 continua entrando.
 * Passar da carga sem chegar ao dobro cabe, com o aviso da sobrecarga (p. 53).
 */
export function checkFit(draft: OrdemCharacterDraft, next: OrdemCharacterDraft): FitCheck {
  const before = getLoadState(draft)
  const after = getLoadState(next)
  if (after.impossible && after.spaces > before.spaces) {
    return { ok: false, reason: `Passaria do dobro da sua carga (${after.max} espaços).` }
  }
  const patente = getPatente(next.patente)
  const counts = getEffectiveCategoryCounts(next)
  if (!fitsPatenteSlots(counts, patente) && takesMoreSlots(getEffectiveCategoryCounts(draft), counts)) {
    return { ok: false, reason: `Sem vaga: ${describeSlotOverflow(counts, patente)}` }
  }
  if (after.overloaded && !before.overloaded && !before.impossible) return { ok: true, note: 'Você ficaria sobrecarregado.' }
  return { ok: true }
}
