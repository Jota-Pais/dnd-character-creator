import { formatModifier } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import type { GuideExtraDice, RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import type { SpellGuide } from '@rpg/rules/systems/dnd5e/utils/spellGuide'

/** "Envenenado, Caído": quem deu o modo, na ordem do guia. */
export const reasonLabels = (reasons: readonly { label: string }[]) => reasons.map(r => r.label).join(', ')

/** "1d4 radiante", ou "+2d4" com o sinal (a parcela do "de onde vem"; a da Perdição, "−1d4"). */
export function formatExtraDice(d: GuideExtraDice, times = 1, signed = false): string {
  const sign = signed ? (d.sign < 0 ? '−' : '+') : ''
  return `${sign}${d.count * times}d${d.sides}${d.damageType ? ` ${d.damageType}` : ''}`
}

/** O que a folha mostra e rola agora: a fórmula da jogada, ou a do crítico no modo crítico. */
export type ShownRoll = { formula: string; dice: string }

/** Uma jogada ligada a esta, aberta de dentro da folha: o dano de um ataque. */
export type RecipeLink = { label: string; entry: RollGuideEntry }

/** Do ataque de uma magia, o dano dela (por feixe, na Rajada Mística): a receita leva a ele. */
export function spellDamageLinks(guide: SpellGuide): RecipeLink[] {
  return guide.damage.map(entry => ({ label: guide.instances ? `Dano por ${guide.instances.noun}` : 'Dano', entry }))
}

/** Vantagem e desvantagem dos dois lados: sem modo, mas com os motivos (pág. 175). */
export const isCanceled = (entry: RollGuideEntry) =>
  entry.mode === 'normal' && entry.advantage.length > 0 && entry.disadvantage.length > 0

/**
 * O aviso do modo da jogada de d20, como o protótipo o escreve ("Caído: desvantagem. Role 2d20 e use
 * o menor."), com os motivos da entrada do guia: a ficha, as condições e a circunstância da mesa. Null
 * no modo normal sem motivos.
 */
export type ModeNotice = { mode: 'advantage' | 'disadvantage' | 'canceled'; title: string; text?: string }

export function describeModeNotice(entry: RollGuideEntry): ModeNotice | null {
  if (entry.kind !== 'd20') return null
  if (entry.mode === 'advantage') {
    return { mode: 'advantage', title: `${reasonLabels(entry.advantage)}: vantagem.`, text: 'Role 2d20 e use o maior.' }
  }
  if (entry.mode === 'disadvantage') {
    return { mode: 'disadvantage', title: `${reasonLabels(entry.disadvantage)}: desvantagem.`, text: 'Role 2d20 e use o menor.' }
  }
  if (isCanceled(entry)) {
    return {
      mode: 'canceled',
      title: `Vantagem (${reasonLabels(entry.advantage)}) e desvantagem (${reasonLabels(entry.disadvantage)}) se anulam: role um d20 só.`,
    }
  }
  return null
}

/** A frase do modo de agora, também no normal: o que o leitor de tela ouve quando a mesa a muda. */
export function describeModeSentence(entry: RollGuideEntry): string {
  const notice = describeModeNotice(entry)
  if (!notice) return 'Sem vantagem nem desvantagem: role um d20.'
  return notice.text ? `${notice.title} ${notice.text}` : notice.title
}

/**
 * O que o modo faz no "de onde vem": ele não muda o número, só o jeito de rolar ("Caído não muda o
 * número: muda o jeito de rolar (desvantagem)."). Null sem modo.
 */
export function describeModeOnNumber(entry: RollGuideEntry): string | null {
  if (entry.kind !== 'd20' || entry.mode === 'normal') return null
  const reasons = entry.mode === 'advantage' ? entry.advantage : entry.disadvantage
  const verb = reasons.length > 1 ? 'mudam' : 'muda'
  const mode = entry.mode === 'advantage' ? 'vantagem' : 'desvantagem'
  return `${reasonLabels(reasons)} não ${verb} o número: ${verb} o jeito de rolar (${mode}).`
}

/** A jogada tem parcelas a abrir: o modificador, ou os dados a mais (a Rede com o Auxílio Divino). */
export const hasSource = (entry: RollGuideEntry) => entry.breakdown.length > 0 || (entry.extraDice ?? []).length > 0

/**
 * O nome do botão do "de onde vem", com o número que ele abre ("De onde vem o +5"). O dano fixo diz o
 * total ("De onde vem o 4", do "4 concussão"); a jogada sem parcela de modificador, só "De onde vem".
 */
export function sourceButtonLabel(entry: RollGuideEntry): string {
  if (entry.breakdown.length === 0) return 'De onde vem'
  if (entry.kind === 'd20' || entry.dice) return `De onde vem o ${formatModifier(entry.modifier)}`
  return `De onde vem o ${entry.modifier}`
}

/** Os rótulos das jogadas ligadas, sem repetir: a lista do "O que rolar" usa o rótulo como chave. */
export function distinctLabels(labels: readonly string[]): string[] {
  return labels.map((label, i) => (labels.indexOf(label) === i ? label : `${label} (${i + 1})`))
}
