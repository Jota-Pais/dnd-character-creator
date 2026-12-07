import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft, ParanormalSourceKey } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemClass } from '@rpg/rules/systems/ordem/types/class'
import type { ClassPower } from '@rpg/rules/systems/ordem/types/power'
import { POWER_PARAM_SPECS, getChosenElementForPower, getClassPowerOptions } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getOrdemClass } from '@rpg/rules/systems/ordem/utils/classUtils'
import { getParanormalPower } from '@rpg/rules/systems/ordem/utils/paranormalPowerUtils'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { POWER_SLOT_NEX, VERSATILITY_NEX } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import { ELEMENT_NAMES } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'
import type { ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import type { StepOption } from '../../../../../core/ui/creator/stepOption'
import { describeKnownRituals, elementChoice, isOrdemElement, type ElementChoiceView } from './elementChoice'
import type { ReadingLine, ReadingView } from './reading'

/** Um poder de classe da lista de um espaço: a `line` (o texto) é o que a busca procura. */
export interface PowerOptionView extends StepOption {
  text: string
  prerequisite: string | null
}

/** O poder escolhido num espaço, no lugar da lista. */
export interface ChosenPowerView {
  id: string
  name: string
  text: string
  prerequisite: string | null
  /** Por que ele não vale aqui (o pré-requisito, outra classe, repetido); null quando vale. */
  issue: string | null
  /** O elemento que o poder pede (o Especialista e o Mestre em Elemento). */
  element: ElementChoiceView | null
  /** Onde fica a escolha que o poder abre em outra etapa (o Transcender, o Treinamento em Perícia). */
  elsewhere: string | null
}

/**
 * O que falta no espaço, na categoria das pendências do motor: escolher o poder, trocar o que não
 * vale (também o desconhecido, que fica marcado na lista) ou escolher o elemento.
 */
export type PowerPending = 'pick' | 'issue' | 'element'

/** Um espaço de poder de classe (NEX 15/30/45/60/75/90) ou o poder da Versatilidade. */
export interface PowerSlotView {
  /** A chave dos parâmetros e da fonte paranormal: "slot-0".."slot-5" ou "versatility". */
  key: string
  /** O índice em `powerChoices`; undefined na Versatilidade. */
  slot: number | undefined
  nex: number
  options: PowerOptionView[]
  /** null sem poder, ou com um que o app não conhece (ele fica marcado na lista, com o motivo). */
  chosen: ChosenPowerView | null
  counter: ChoiceCounter
  needsChange: boolean
  summary?: string
  pending: PowerPending | null
  /** Com a Ajuda ligada: o NEX em que o poder chega e o custo do Transcender. */
  help: string | null
}

/** Os motivos do motor, cada um uma frase com o ponto final. */
export function sentence(reasons: readonly string[]): string {
  return reasons.map(reason => (/[.!?]$/.test(reason) ? reason : `${reason}.`)).join(' ')
}

/** "do Especialista", "do Combatente e do Especialista": as classes donas de um poder. */
export function ofClasses(power: ClassPower): string {
  return joinPt(power.classIds.map(id => `do ${getOrdemClass(id)?.name ?? id}`))
}

/** O nome de um elemento guardado, ou o próprio valor quando ele não é elemento nenhum. */
export function elementName(value: string): string {
  return isOrdemElement(value) ? ELEMENT_NAMES[value] : value
}

/** O texto com o ponto final, sem dobrar o que já tem. */
export function withPeriod(text: string): string {
  return /[.!?]$/.test(text) ? text : `${text}.`
}

/** A opção da lista: o texto, o pré-requisito do livro e, bloqueada, o motivo do motor. */
export function powerOption(power: ClassPower, checked: boolean, available: boolean, reasons: readonly string[]): PowerOptionView {
  return {
    value: power.id,
    name: power.name,
    line: power.description,
    text: power.description,
    prerequisite: power.prerequisite,
    note: power.prerequisite ? `Pré-requisito: ${withPeriod(power.prerequisite)}` : undefined,
    checked,
    disabled: !checked && !available,
    reason: available ? undefined : sentence(reasons),
  }
}

/** O poder guardado que não está na lista da classe: o desconhecido, ou o de outra classe. */
function strayReason(powerId: string, cls: OrdemClass): string {
  const power = getPower(powerId)
  return power ? `É um poder ${ofClasses(power)}, não do ${cls.name}: escolha outro.` : 'O app não conhece este poder: escolha outro.'
}

/** Onde fica a escolha que um poder de classe abre fora daqui. */
export function elsewhereNote(powerId: string, params: readonly string[]): string | null {
  if (powerId === 'transcend') return 'O poder paranormal deste Transcender se escolhe na etapa Poderes paranormais.'
  if (powerId === 'favored-ritual') return 'O ritual predileto se escolhe na etapa Rituais.'
  if (powerId === 'utility-backpack') return 'O item da Mochila de Utilidades se escolhe na etapa Equipamento.'
  const spec = POWER_PARAM_SPECS[powerId]
  if (spec?.kind !== 'skills') return null
  const chosen = params.filter(Boolean)
  return chosen.length > 0
    ? `Perícias deste treinamento: ${joinPt(chosen.map(getSkillName))}. Elas se trocam na etapa Perícias.`
    : `As ${spec.count} perícias deste treinamento se escolhem na etapa Perícias.`
}

/** A Ajuda do elemento de um poder: o que o elemento muda, os rituais por elemento e, no Mestre, o do Especialista. */
export function elementHelp(draft: OrdemCharacterDraft, powerId: string): string {
  const parts = [`O ${getPower(powerId)?.name ?? powerId} vale nos rituais do elemento escolhido.`, describeKnownRituals(draft)]
  if (powerId === 'element-master') {
    const specialist = getChosenElementForPower(draft, 'element-specialist')
    parts.push(specialist
      ? `O pré-requisito pede o mesmo elemento do seu Especialista em Elemento: ${ELEMENT_NAMES[specialist]}.`
      : 'O pré-requisito pede o mesmo elemento do Especialista em Elemento, e o seu ainda não tem elemento.')
  }
  return parts.join(' ')
}

/** O poder de classe guardado num espaço ("slot-0") ou na Versatilidade. */
export function storedPowerId(draft: OrdemCharacterDraft, key: string): string | null {
  if (key === 'versatility') return draft.versatilityChoice?.kind === 'power' ? draft.versatilityChoice.powerId : null
  return draft.powerChoices[Number(key.slice('slot-'.length))] ?? null
}

/**
 * O que trocar o poder de um espaço apaga (o `setPowerChoice` e o `setVersatilityChoice`): o
 * elemento ou as perícias dele e, saindo de um Transcender, o poder paranormal escolhido nele.
 * `next`: o poder novo, ou null quando a Versatilidade vai para uma trilha.
 */
export function powerLosses(draft: OrdemCharacterDraft, key: string, next: string | null): string[] {
  const current = storedPowerId(draft, key)
  if (!current || current === next) return []
  const name = getPower(current)?.name ?? current
  const losses: string[] = []
  const params = (draft.powerParams[key] ?? []).filter(Boolean)
  const spec = POWER_PARAM_SPECS[current]
  if (spec && params.length > 0) {
    losses.push(spec.kind === 'element'
      ? `o elemento do ${name} (${joinPt(params.map(elementName))})`
      : `as perícias do ${name} (${joinPt(params.map(getSkillName))})`)
  }
  const paranormal = current === 'transcend' ? draft.paranormalPowerChoices[key as ParanormalSourceKey] : undefined
  if (paranormal) losses.push(`o poder paranormal deste Transcender (${getParanormalPower(paranormal.powerId)?.name ?? paranormal.powerId})`)
  return losses
}

function slotHelp(cls: OrdemClass, nex: number): string {
  return `Este poder chega no NEX ${nex}%: o pré-requisito conta o que você tem até ali. `
    + `Com o Transcender, você não ganha os ${cls.sanity.perNex} de Sanidade do NEX ${nex}%.`
}

/**
 * Um espaço de poder de classe, ou o poder da Versatilidade (`slot` undefined): a lista com o motivo
 * de cada bloqueio (`getClassPowerOptions`, medido no NEX do espaço) e o escolhido, com o que ele pede.
 */
export function powerSlotView(draft: OrdemCharacterDraft, cls: OrdemClass, slot: number | undefined, help: boolean): PowerSlotView {
  const key = slot === undefined ? 'versatility' : `slot-${slot}`
  const nex = slot === undefined ? VERSATILITY_NEX : POWER_SLOT_NEX[slot]
  const powerId = storedPowerId(draft, key)
  const listed = getClassPowerOptions(draft, cls, slot)
  const options = listed.map(o => powerOption(o.power, o.power.id === powerId, o.available, o.reasons))
  const own = listed.find(o => o.power.id === powerId)
  const known = powerId ? getPower(powerId) : undefined
  if (powerId && !own) {
    options.unshift({
      value: powerId,
      name: known?.name ?? powerId,
      line: known?.description,
      text: known?.description ?? '',
      prerequisite: known?.prerequisite ?? null,
      checked: true,
      reason: strayReason(powerId, cls),
    })
  }

  const issue = !powerId ? null : own ? (own.available ? null : sentence(own.reasons)) : strayReason(powerId, cls)
  const params = (draft.powerParams[key] ?? []).filter(Boolean)
  const spec = powerId ? POWER_PARAM_SPECS[powerId] : undefined
  const element = known && spec?.kind === 'element'
    ? elementChoice('Elemento', params, help ? elementHelp(draft, known.id) : null)
    : null
  const chosen: ChosenPowerView | null = known
    ? { id: known.id, name: known.name, text: known.description, prerequisite: known.prerequisite, issue, element, elsewhere: elsewhereNote(known.id, params) }
    : null

  const elementCount = element ? element.counter.chosen : 0
  const summary = !powerId
    ? undefined
    : element && params.length === 1
      ? `${known?.name ?? powerId} (${elementName(params[0])})`
      : known?.name ?? powerId
  return {
    key,
    slot,
    nex,
    options,
    chosen,
    counter: { chosen: (powerId ? 1 : 0) + elementCount, total: element ? 2 : 1 },
    needsChange: issue !== null,
    summary,
    pending: !powerId ? 'pick' : issue ? 'issue' : element && elementCount !== 1 ? 'element' : null,
    help: help ? slotHelp(cls, nex) : null,
  }
}

/** O texto inteiro de um poder, para a folha do "Ler". */
export function powerReading(name: string, text: string, prerequisite: string | null, more: ReadingLine[] = []): ReadingView {
  return {
    title: name,
    lines: [...(prerequisite ? [{ label: 'Pré-requisito:', text: withPeriod(prerequisite) }] : []), { text }, ...more],
  }
}
