import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft, ParanormalPowerChoice, ParanormalSourceKey } from '@rpg/rules/systems/ordem/types/character'
import type { ClassPower } from '@rpg/rules/systems/ordem/types/power'
import { POWER_PARAM_SPECS } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getOrdemClass } from '@rpg/rules/systems/ordem/utils/classUtils'
import { getAvailableExpansionPowers } from '@rpg/rules/systems/ordem/utils/paranormalPowerUtils'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'
import { elementChoice, type ElementChoiceView } from '../progression/elementChoice'
import {
  elementHelp, elementName, elsewhereNote, ofClasses, powerOption, powerReading, withPeriod, type PowerOptionView,
} from '../progression/powerView'
import type { ReadingView } from '../progression/reading'

/**
 * As frases do motor sobre o poder de classe que a Expansão de Conhecimento ensina
 * (`getParanormalInstances`), as mesmas que o `creatorSteps` espelha: o motor não as exporta.
 */
const UNKNOWN_CLASS_POWER = 'Poder de classe desconhecido'
const EXPANSION_OWN_CLASS = 'Expansão de Conhecimento só aprende poderes que NÃO pertençam à sua classe'
const EXPANSION_REPEATED = 'Poder de classe já aprendido por outra Expansão'

/**
 * O problema do motor que é do poder ensinado, na frase da tela; null quando o problema é da própria
 * Expansão (o pré-requisito dela, a 2ª escolha). O motor prefixa os pré-requisitos do ensinado com o nome dele.
 */
export function targetProblem(problem: string, target: ClassPower | undefined): string | null {
  if (problem === EXPANSION_OWN_CLASS) return 'A Expansão de Conhecimento só ensina poder de outra classe.'
  if (problem === EXPANSION_REPEATED) return 'Outra Expansão de Conhecimento já ensina este poder.'
  if (problem === UNKNOWN_CLASS_POWER) return 'O app não conhece este poder de classe: escolha outro.'
  if (target && problem.startsWith(`${target.name}: `)) return withPeriod(problem.slice(target.name.length + 2))
  return null
}

/** O poder de classe que a Expansão ensina, no lugar da lista. */
export interface ExpansionTargetView {
  id: string
  name: string
  text: string
  prerequisite: string | null
  /** "Poder do Especialista": a classe dona, porque ele é de outra. */
  classes: string
  issue: string | null
  element: ElementChoiceView | null
  elsewhere: string | null
}

export type ExpansionPending = 'target' | 'target-element' | 'target-issue'

export interface ExpansionView {
  /** Sem a classe (ou com uma que o app não conhece), não há "outra classe" ainda. */
  noClass: boolean
  options: PowerOptionView[]
  chosen: ExpansionTargetView | null
  pending: ExpansionPending | null
  /** O que entra no contador da seção: o poder ensinado e, quando ele pede, o elemento. */
  parts: { chosen: number; total: number }
  summary: string | null
  /** O guardado que não vale (desconhecido, da própria classe): a seção diz "trocar". */
  needsChange: boolean
}

function expansionOption(power: ClassPower, checked: boolean, available: boolean, reasons: readonly string[]): PowerOptionView {
  const classes = `Poder ${ofClasses(power)}`
  return {
    ...powerOption(power, checked, available, reasons),
    // A busca também acha pela classe ("Especialista").
    line: `${classes} ${power.description}`,
    note: power.prerequisite ? `${classes} · Pré-requisito: ${withPeriod(power.prerequisite)}` : classes,
  }
}

/**
 * O poder de classe da Expansão de Conhecimento (p. 114): um de outra classe, com os pré-requisitos
 * dele, medidos no NEX da fonte. O guardado que não está na lista (desconhecido, da própria classe)
 * fica marcado no topo, com o motivo.
 */
export function getExpansionView(
  draft: OrdemCharacterDraft,
  key: ParanormalSourceKey,
  choice: ParanormalPowerChoice,
  problems: readonly string[],
  help: boolean,
): ExpansionView {
  const cls = draft.class ? getOrdemClass(draft.class) : undefined
  const targetId = choice.classPowerId ?? null
  const target = targetId ? getPower(targetId) : undefined
  const listed = cls ? getAvailableExpansionPowers(draft, key) : []
  const options = listed.map(o => expansionOption(o.power, o.power.id === targetId, o.available, o.reasons))
  if (targetId && !listed.some(o => o.power.id === targetId)) {
    const reason = target
      ? `É um poder ${ofClasses(target)}, a sua classe: a Expansão de Conhecimento só ensina poder de outra classe.`
      : 'O app não conhece este poder de classe: escolha outro.'
    options.unshift({
      value: targetId,
      name: target?.name ?? targetId,
      line: target?.description,
      text: target?.description ?? '',
      prerequisite: target?.prerequisite ?? null,
      checked: true,
      reason,
    })
  }

  const issues = target ? problems.flatMap(problem => targetProblem(problem, target) ?? []) : []
  const spec = target ? POWER_PARAM_SPECS[target.id] : undefined
  const params = (choice.classPowerParams ?? []).filter(Boolean)
  const element = target && spec?.kind === 'element'
    ? elementChoice('Elemento', params, help ? elementHelp(draft, target.id) : null)
    : null
  const chosen: ExpansionTargetView | null = target
    ? {
        id: target.id,
        name: target.name,
        text: target.description,
        prerequisite: target.prerequisite,
        classes: `Poder ${ofClasses(target)}`,
        issue: issues.length > 0 ? issues.join(' ') : null,
        element,
        elsewhere: elsewhereNote(target.id, params),
      }
    : null
  const elementDone = element ? params.length === spec?.count : true
  const pending: ExpansionPending | null = !target
    ? 'target'
    : !elementDone
      ? 'target-element'
      : issues.length > 0
        ? 'target-issue'
        : null
  const name = target?.name ?? targetId
  return {
    noClass: !cls,
    options,
    chosen,
    pending,
    // Dois elementos guardados (a ficha mexida) passam da conta: o contador diz "desmarque".
    parts: { chosen: (targetId ? 1 : 0) + (element ? params.length : 0), total: 1 + (element ? 1 : 0) },
    summary: name && element && params.length === 1 ? `${name} (${elementName(params[0])})` : name,
    needsChange: Boolean(targetId && (!target || issues.length > 0)),
  }
}

/** O que trocar o poder ensinado apaga: o parâmetro do de antes (o elemento do Especialista em Elemento). */
export function targetLosses(choice: ParanormalPowerChoice, next: string): string[] {
  const current = choice.classPowerId
  const params = (choice.classPowerParams ?? []).filter(Boolean)
  if (!current || current === next || params.length === 0) return []
  const name = getPower(current)?.name ?? current
  return POWER_PARAM_SPECS[current]?.kind === 'skills'
    ? [`as perícias do ${name} (${joinPt(params.map(getSkillName))})`]
    : [`o elemento do ${name} (${joinPt(params.map(elementName))})`]
}

/** O texto inteiro de um poder de outra classe, para a folha do "Ler", com a classe dona. */
export function expansionReading(powerId: string): ReadingView | null {
  const power = getPower(powerId)
  if (!power) return null
  const reading = powerReading(power.name, power.description, power.prerequisite)
  return { ...reading, lines: [{ label: 'Classe:', text: `Poder ${ofClasses(power)}.` }, ...reading.lines] }
}
