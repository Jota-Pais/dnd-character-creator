import type { OrdemCharacterDraft, ParanormalSourceKey } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemElement, OrdemRitual, OrdemRitualCircle } from '@rpg/rules/systems/ordem/types/ritual'
import { getBonusRitualSlots } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getLearnRitualSlots, getParanormalInstances } from '@rpg/rules/systems/ordem/utils/paranormalPowerUtils'
import {
  ELEMENT_NAMES, bonusRitualElementKey, getMaxRitualCircle, getRitualById, getRitualSlotNex, getRitualSlotsCount,
} from '@rpg/rules/systems/ordem/utils/ritualUtils'
import type { ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import type { StepOption } from '../../../../../core/ui/creator/stepOption'
import {
  bonusSlotKey, earlierHolder, elementKnownBy, knownBy, learnSlotKey, occultistSlotKey, otherHolders, ritualInstance,
  type RitualHolder,
} from './ritualHolders'
import {
  RITUALS_BY_CIRCLE, describeCircles, describeRitualLine, ritualElements, ritualInstanceName, summarizeRitual, type RitualNumbers,
} from './ritualText'

/** Onde a escolha do espaço mora no draft. */
export type RitualTarget =
  | { kind: 'occultist'; index: number }
  | { kind: 'learn'; key: ParanormalSourceKey }
  | { kind: 'bonus'; key: string }

/** Um ritual da lista do espaço. Sem `ritual`, é o id guardado que o livro não tem. */
export interface RitualOption extends StepOption {
  ritual: OrdemRitual | null
  elements: OrdemElement[]
  /** O custo final, com as reduções do motor ("0 PE (predileto −1)"). */
  cost: string | null
  /** Com a Ajuda: a DT para resistir, no ritual que pede teste. */
  dt: string | null
}

export interface ElementPick {
  value: OrdemElement
  checked: boolean
  disabled?: boolean
  reason?: string
}

/** O elemento do ritual de mais de um (Amaldiçoar Arma), escolhido junto com ele. */
export interface ElementChoiceView {
  label: string
  /** A frase do ritual que pede a escolha. */
  description: string
  picks: ElementPick[]
}

export interface RitualSlotView {
  key: string
  target: RitualTarget
  title: string
  meta: string
  /** O nome do grupo para o leitor de tela. */
  label: string
  counter: ChoiceCounter
  /** Cheio, com uma marcada que não vale: o contador diz "trocar". */
  needsChange: boolean
  /** O motor cobra este espaço. */
  pending: boolean
  /** A ordem em que o motor diz o que falta: o "Resolver agora" vai ao primeiro, como o rodapé. */
  pendingOrder: number
  summary?: string
  options: RitualOption[]
  /** O que a lista não mostra e por quê ("Só aparecem rituais de 1º círculo: …"). */
  hidden: string | null
  element: ElementChoiceView | null
  /** O escolhido, para a pergunta antes de uma troca que apaga o elemento. */
  chosen: { ritualId: string; name: string; element: OrdemElement | null } | null
}

/** Os rituais do livro que o espaço aceita, com o marcado que não entra (o círculo alto, o id desconhecido) no topo. */
interface SlotSpec {
  key: string
  target: RitualTarget
  title: string
  meta: string
  allows: (ritual: OrdemRitual) => boolean
  hidden: string | null
  /** O id guardado no espaço e o elemento. */
  id: string | null
  element: OrdemElement | null
  /** O motivo da marcada que não vale, que o espaço já sabe (o círculo, o problema do motor). */
  reason?: string
  pending: boolean
  pendingOrder: number
  /** O motor cobra a repetição deste espaço (e o contador diz "trocar"). */
  needsChange: boolean
}

export interface SlotContext {
  draft: OrdemCharacterDraft
  numbers: RitualNumbers
  holders: readonly RitualHolder[]
  help: boolean
}

export const UNKNOWN_RITUAL = 'Não é um ritual do livro: escolha um da lista.'

export function toOption(ctx: SlotContext, spec: Pick<SlotSpec, 'key' | 'id' | 'element' | 'reason'>, ritual: OrdemRitual): RitualOption {
  const checked = ritual.id === spec.id
  const element = checked ? spec.element : null
  const elements = ritualElements(ritual, element)
  const cost = ctx.numbers.cost(ritual, element)
  const option: RitualOption = {
    value: ritual.id,
    name: ritual.name,
    line: describeRitualLine(ritual, elements, cost),
    note: summarizeRitual(ritual),
    checked,
    ritual,
    elements,
    cost,
    dt: ctx.help ? ctx.numbers.dt(ritual, element) : null,
  }
  if (checked) {
    const earlier = ritual.elements.length > 1 ? undefined : earlierHolder(ctx.holders, ritual.id, spec.key)
    const reason = spec.reason ?? (earlier ? knownBy(earlier) : undefined)
    return reason ? { ...option, reason } : option
  }
  const held = ritual.elements.length > 1 ? undefined : otherHolders(ctx.holders, ritual.id, spec.key)[0]
  return held ? { ...option, disabled: true, reason: knownBy(held) } : option
}

export function elementChoice(ctx: SlotContext, slot: string, ritual: OrdemRitual, chosen: OrdemElement | null): ElementChoiceView {
  const picks: ElementPick[] = ritual.elements.map(value => {
    const instance = ritualInstance(ritual, value)
    if (value === chosen) {
      const earlier = earlierHolder(ctx.holders, instance, slot)
      return earlier ? { value, checked: true, reason: elementKnownBy(ritual, value, earlier) } : { value, checked: true }
    }
    const held = otherHolders(ctx.holders, instance, slot)[0]
    return held ? { value, checked: false, disabled: true, reason: elementKnownBy(ritual, value, held) } : { value, checked: false }
  })
  if (chosen && !ritual.elements.includes(chosen)) {
    picks.unshift({ value: chosen, checked: true, reason: `${ritual.name} não tem o elemento ${ELEMENT_NAMES[chosen]}: escolha outro.` })
  }
  return { label: `Elemento de ${ritual.name}`, description: summarizeRitual(ritual), picks }
}

/** O espaço pronto para a tela, pelo que ele aceita e pelo que tem guardado. */
function buildSlot(ctx: SlotContext, spec: SlotSpec): RitualSlotView {
  const ritual = spec.id ? getRitualById(spec.id) ?? null : null
  const multi = Boolean(ritual && ritual.elements.length > 1)
  const listed = RITUALS_BY_CIRCLE.filter(spec.allows)
  const options = listed.map(item => toOption(ctx, spec, item))
  if (spec.id && !ritual) {
    options.unshift({ value: spec.id, name: spec.id, checked: true, ritual: null, elements: [], cost: null, dt: null, reason: spec.reason ?? UNKNOWN_RITUAL })
  } else if (ritual && !spec.allows(ritual)) {
    options.unshift(toOption(ctx, spec, ritual))
  }
  const element = ritual && multi ? elementChoice(ctx, spec.key, ritual, spec.element) : null
  const badElement = Boolean(element?.picks.some(pick => pick.checked && pick.reason))
  const badRitual = options.some(option => option.checked && option.reason)
  return {
    key: spec.key,
    target: spec.target,
    title: spec.title,
    meta: spec.meta,
    label: `${spec.title}, ${spec.meta}`,
    counter: { chosen: (spec.id ? 1 : 0) + (multi && spec.element ? 1 : 0), total: multi ? 2 : 1 },
    needsChange: spec.needsChange || badRitual || badElement,
    pending: spec.pending,
    pendingOrder: spec.pendingOrder,
    summary: spec.id ? (ritual ? ritualInstanceName(ritual, multi ? spec.element : null) : spec.id) : undefined,
    options,
    hidden: spec.hidden,
    element,
    chosen: spec.id ? { ritualId: spec.id, name: ritual ? ritualInstanceName(ritual, multi ? spec.element : null) : spec.id, element: multi ? spec.element : null } : null,
  }
}

const upTo = (cap: OrdemRitualCircle) => (ritual: OrdemRitual) => ritual.circle <= cap

/** Os rituais do Ocultista (Escolhido pelo Outro Lado): três de 1º círculo e um por NEX, até o círculo daquele NEX. */
export function getOccultistSlots(ctx: SlotContext): RitualSlotView[] {
  const { draft } = ctx
  if (draft.class !== 'occultist') return []
  const seen = new Set<string>()
  return Array.from({ length: getRitualSlotsCount(draft.nex) }, (_, index) => {
    const initial = index < 3
    const nex = getRitualSlotNex(index)
    const cap = initial ? 1 : getMaxRitualCircle(nex)
    const id = draft.ritualChoices[index] ?? null
    const ritual = id ? getRitualById(id) : undefined
    const multi = Boolean(ritual && ritual.elements.length > 1)
    const element = multi ? draft.ritualElementChoices[String(index)] ?? null : ritual?.elements[0] ?? null
    // A repetição, como o motor a confere: só entre os espaços do Ocultista, o id ou o par com o elemento.
    const instance = id && (!multi || element) ? (multi ? `${id}::${element}` : id) : null
    const repeated = Boolean(instance && seen.has(instance))
    if (instance) seen.add(instance)
    const overCap = Boolean(ritual && ritual.circle > cap)
    // O elemento marcado que o ritual não tem (p. 124, M18).
    const wrongElement = Boolean(ritual && multi && element && !ritual.elements.includes(element))
    return buildSlot(ctx, {
      key: occultistSlotKey(index),
      target: { kind: 'occultist', index },
      title: `Ritual ${index + 1}`,
      meta: initial ? 'Inicial · 1º círculo' : `NEX ${nex}% · até o ${cap}º círculo`,
      allows: upTo(cap),
      hidden: cap === 4 ? null : initial
        ? 'Só aparecem rituais de 1º círculo: os três iniciais do Ocultista são de 1º círculo.'
        : `Só aparecem rituais até o ${cap}º círculo: no NEX ${nex}%, o Ocultista conjura até o ${cap}º.`,
      id,
      element,
      reason: overCap
        ? (initial ? 'Os rituais iniciais são de 1º círculo: troque este.' : `No NEX ${nex}%, o Ocultista conjura até o ${cap}º círculo: troque este.`)
        : undefined,
      // O motor cobra também o ritual acima do círculo do espaço, o que o livro não tem e o elemento que
      // o ritual não tem (M14, M15 e M18).
      pending: !id || !ritual || overCap || (multi && !element) || wrongElement || repeated,
      pendingOrder: 2,
      needsChange: repeated,
    })
  })
}

/** O ritual de cada Aprender Ritual, até o círculo do NEX em que o poder veio (p. 114). */
export function getLearnSlots(ctx: SlotContext): RitualSlotView[] {
  const { draft } = ctx
  const instances = new Map(getParanormalInstances(draft).map(instance => [instance.key, instance]))
  return getLearnRitualSlots(draft).map(slot => {
    const problems = instances.get(slot.key)?.ritualProblems ?? []
    const id = draft.paranormalPowerChoices[slot.key]?.ritualId ?? null
    const circle = problems.find(problem => problem.startsWith('Ritual de '))
    return buildSlot(ctx, {
      key: learnSlotKey(slot.key),
      target: { kind: 'learn', key: slot.key },
      title: 'Aprender Ritual',
      meta: `${slot.sourceLabel} · até o ${slot.maxCircle}º círculo`,
      allows: upTo(slot.maxCircle),
      hidden: `Só aparecem rituais até o ${slot.maxCircle}º círculo: escolhido no NEX ${slot.acquisitionNex}%, o Aprender Ritual vai até o ${slot.maxCircle}º.`,
      id,
      element: slot.element,
      reason: circle ? `${circle}.` : undefined,
      pending: !slot.complete || problems.length > 0,
      // O que o motor cobra da instância (em Poderes paranormais) vem depois de tudo o que é da etapa.
      pendingOrder: slot.complete ? 5 : 0,
      needsChange: problems.length > 0,
    })
  })
}

/** Os espaços bônus da trilha (Saber Ampliado, Grimório Ritualístico), por característica. */
export function getBonusSections(ctx: SlotContext): { title: string; slots: RitualSlotView[] }[] {
  const { draft } = ctx
  const sections = new Map<string, RitualSlotView[]>()
  for (const slot of getBonusRitualSlots(draft)) {
    const list = sections.get(slot.sourceLabel) ?? []
    sections.set(slot.sourceLabel, list)
    const id = draft.bonusRitualChoices[slot.key] ?? null
    const ritual = id ? getRitualById(id) : undefined
    const element = ritual && ritual.elements.length > 1 ? draft.ritualElementChoices[bonusRitualElementKey(slot.key)] ?? null : ritual?.elements[0] ?? null
    const circles = describeCircles(slot.circles)
    list.push(buildSlot(ctx, {
      key: bonusSlotKey(slot.key),
      target: { kind: 'bonus', key: slot.key },
      title: `Ritual ${list.length + 1}`,
      meta: slot.key.includes('-circle-') ? `${circles} · círculo novo` : circles,
      allows: ritual => slot.circles.includes(ritual.circle),
      hidden: slot.circles.length === 4 ? null : `Só aparecem rituais de ${circles}: é o que o ${slot.featureName} dá neste espaço.`,
      id,
      element,
      reason: ritual && !slot.circles.includes(ritual.circle) ? `O ${slot.featureName} só aceita aqui ritual de ${circles}: troque este.` : undefined,
      pending: !slot.complete,
      pendingOrder: 1,
      needsChange: false,
    }))
  }
  return [...sections].map(([title, slots]) => ({ title, slots }))
}
