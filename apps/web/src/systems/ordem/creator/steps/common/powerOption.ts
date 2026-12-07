import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { ClassPower } from '@rpg/rules/systems/ordem/types/power'
import { POWER_PARAM_SPECS, getChosenElementForPower } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getOrdemClass } from '@rpg/rules/systems/ordem/utils/classUtils'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { ELEMENT_NAMES } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'
import type { StepOption } from '../../../../../core/ui/creator/stepOption'
import { describeKnownRituals, isOrdemElement } from './elementChoice'
import type { ReadingLine, ReadingView } from './reading'

/**
 * Um poder da lista de uma escolha (o espaço de poder de classe, a Versatilidade, a fonte paranormal,
 * a Expansão de Conhecimento): a `line` (o texto) é o que a busca procura.
 */
export interface PowerOptionView extends StepOption {
  text: string
  prerequisite: string | null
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

/** O texto inteiro de um poder, para a folha do "Ler". */
export function powerReading(name: string, text: string, prerequisite: string | null, more: ReadingLine[] = []): ReadingView {
  return {
    title: name,
    lines: [...(prerequisite ? [{ label: 'Pré-requisito:', text: withPeriod(prerequisite) }] : []), { text }, ...more],
  }
}
