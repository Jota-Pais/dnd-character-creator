import type { PlayNotice, PlayState } from '@rpg/rules/systems/dnd5e/types/playState'
import {
  getSpellCastOptions, suggestTempHpChoice, type SelfSpellResult, type SpellCastOption,
} from '@rpg/rules/systems/dnd5e/utils/playState'
import { findSpellbookEntry } from '@rpg/rules/systems/dnd5e/utils/spellbook'
import type { SpellGuide } from '@rpg/rules/systems/dnd5e/utils/spellGuide'
import { getSpell } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { normalizeMinus } from '../../../../core/utils/normalizeMinus'
import { ordinal } from '../playFormat'
import type { PlayTabProps, SpellCastTarget } from '../usePlayView'

/** A folha de conjurar tem o que mostrar: a magia está na conjuração e há um jeito de pagar. */
export function canOpenCast(view: PlayTabProps, target: SpellCastTarget): boolean {
  return Boolean(
    getSpell(target.spellId) &&
    findSpellbookEntry(view.sheet.spellbook, target.casterKey, target.spellId) &&
    getSpellCastOptions(view.state, view.sheet, target.casterKey, target.spellId).length > 0,
  )
}

/** A chave de um jeito de pagar, para o grupo de rádio. */
export const optionKey = (o: SpellCastOption) => `${o.pay}:${o.castLevel}`

/** "— restam 3", "— nenhum restante"; nada no que não se conta. */
function remaining(available: SpellCastOption['available']): string {
  if (available === null) return ''
  if (available === 'unlimited') return ' — usos ilimitados'
  if (available === 0) return ' — nenhum restante'
  return available === 1 ? ' — resta 1' : ` — restam ${available}`
}

/** Como a folha escreve cada jeito de pagar. */
export function optionLabel(option: SpellCastOption, spellLevel: number, listLabel: string): string {
  switch (option.pay) {
    case 'free': return spellLevel === 0 ? 'Truque: sem gastar espaço' : `No ${ordinal(option.castLevel)} nível, sem gastar espaço`
    case 'slot': return `Espaço de ${ordinal(option.castLevel)} nível${remaining(option.available)}`
    case 'pact': return `Espaço de Pacto (${ordinal(option.castLevel)} nível)${remaining(option.available)}`
    case 'resource': return `O uso de ${listLabel}${remaining(option.available)}`
    case 'ritual': return 'Como ritual (+10 min, sem gastar espaço)'
  }
}

/** O jeito que a folha propõe: o primeiro que ainda tem o que gastar, o ritual só por último. */
export function defaultOption(options: readonly SpellCastOption[]): SpellCastOption | undefined {
  return options.find(o => o.pay !== 'ritual' && o.available !== 0) ?? options.find(o => o.pay === 'ritual') ?? options[0]
}

/**
 * Os avisos de regra da conjuração, os que valem antes do toque: a ação já usada, a magia de ação
 * bônus, a mesma magia que não acumula, os benefícios que a armadura tira (`warning`) e a
 * concentração que vai terminar (`concentrationReplaced`). Os de resultado ficam para o aviso do pé,
 * depois de conjurar: o gasto (que o jeito escolhido já diz), a cura, os PV temporários, o efeito
 * sustentado que terminou com a concentração.
 */
const PREVIEW_KINDS: ReadonlySet<PlayNotice['kind']> = new Set(['warning', 'concentrationReplaced'])

/** A recusa do motor, quando a conjuração não vale. */
export const refusalOf = (notices: readonly PlayNotice[]) => notices.find(n => n.kind === 'refused' || n.kind === 'unresolvedRule')

/** A prévia: os avisos de regra que a conjuração daria agora, ou a recusa. */
export function previewNotices(notices: readonly PlayNotice[]): { lines: string[]; refused: boolean } {
  const refused = refusalOf(notices)
  return refused
    ? { lines: [refused.text], refused: true }
    : { lines: notices.filter(n => PREVIEW_KINDS.has(n.kind)).map(n => n.text), refused: false }
}

/** Os números que a mesa rolou para o "Em você?", como foram digitados. */
export type TypedAmounts = { heal: string; tempHp: string; maxHp: string }
export type AmountField = keyof TypedAmounts
export type TempHpChoice = 'keep' | 'replace'

/** O número que a mesa rolou: inteiro positivo, ou null. */
function parseAmount(text: string): number | null {
  const t = normalizeMinus(text).trim()
  return /^\d+$/.test(t) && Number(t) > 0 ? Number(t) : null
}

/** O "Em você?" resolvido: o que ele pede, o que falta e o que vai ao `castSpell`. */
export type SelfTarget = {
  /** A magia marca um efeito em você, cura, dá PV temporários ou sobe o PV máximo. */
  canTarget: boolean
  /** Os campos que pedem o número da mesa. A Ajuda soma um valor fixo: sem campo. */
  asks: Record<AmountField, boolean>
  /** O aumento fixo do PV máximo (a Ajuda), sem número a digitar. */
  fixedMaxHp: number | null
  amounts: Record<AmountField, number | null>
  /** O primeiro número que falta, com o alvo em você: o Conjurar fica apagado e diz isso no toque. */
  missing: AmountField | null
  /** Manter ou trocar os PV temporários que já existem (pág. 200), quando eles existem. */
  choice: TempHpChoice | undefined
  /** O que vai ao `castSpell`, com o alvo em você. */
  self: SelfSpellResult | undefined
}

const FIELDS: readonly AmountField[] = ['heal', 'tempHp', 'maxHp']

/**
 * O "Em você?" pelo guia da magia no nível escolhido: o que pede um número da mesa (a cura, os PV
 * temporários e o PV máximo), o que falta e o resultado que vai ao `castSpell`.
 */
export function resolveSelfTarget({ guide, hasToggle, onSelf, typed, state, tempHpChoice }: {
  guide: SpellGuide | null
  hasToggle: boolean
  onSelf: boolean
  typed: TypedAmounts
  state: PlayState
  tempHpChoice: TempHpChoice | null
}): SelfTarget {
  const fixedMaxHp = guide?.maxHpIncrease && !guide.maxHpIncrease.dice ? guide.maxHpIncrease.modifier : null
  const asks = { heal: Boolean(guide?.heal), tempHp: Boolean(guide?.tempHp), maxHp: Boolean(guide?.maxHpIncrease) && fixedMaxHp === null }
  const amounts = { heal: parseAmount(typed.heal), tempHp: parseAmount(typed.tempHp), maxHp: parseAmount(typed.maxHp) }
  const missing = onSelf ? FIELDS.find(field => asks[field] && amounts[field] === null) ?? null : null
  const choice = state.tempHp > 0 && amounts.tempHp !== null ? tempHpChoice ?? suggestTempHpChoice(state, amounts.tempHp) : undefined
  const self: SelfSpellResult | undefined = onSelf
    ? {
      ...(asks.heal && amounts.heal !== null ? { heal: amounts.heal } : {}),
      ...(asks.tempHp && amounts.tempHp !== null ? { tempHp: amounts.tempHp, ...(choice ? { tempHpChoice: choice } : {}) } : {}),
      ...(fixedMaxHp !== null ? { maxHpIncrease: fixedMaxHp } : asks.maxHp && amounts.maxHp !== null ? { maxHpIncrease: amounts.maxHp } : {}),
    }
    : undefined
  return {
    canTarget: Boolean(hasToggle || guide?.heal || guide?.tempHp || guide?.maxHpIncrease),
    asks,
    fixedMaxHp,
    amounts,
    missing,
    choice,
    self,
  }
}
