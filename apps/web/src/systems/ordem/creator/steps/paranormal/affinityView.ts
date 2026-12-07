import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { PARANORMAL_ELEMENTS, type OrdemElement } from '@rpg/rules/systems/ordem/types/ritual'
import {
  OPPRESSOR_OF,
  getAffinityState,
  getSourceAcquisitionNex,
  isParanormalElement,
  type ParanormalInstance,
} from '@rpg/rules/systems/ordem/utils/paranormalPowerUtils'
import { VERSATILITY_NEX } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import { ELEMENT_NAMES } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import type { ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import { describeElementCounts, describeKnownRituals, elementChoice, type ElementChoiceView } from '../progression/elementChoice'
import { elementName } from '../progression/powerView'
import { sourcePhrase } from './sourceView'

/** A afinidade do NEX 50%: o elemento, o estado (conexão ou afinidade) e a Ajuda. */
export interface AffinityView {
  nex: number
  choice: ElementChoiceView
  counter: ChoiceCounter
  needsChange: boolean
  summary?: string
  /** Falta o elemento: a pendência do motor. */
  pending: boolean
  /** A conexão já é afinidade, e com que Transcender ela veio; ou quando ela vem. */
  state: string
  help: string | null
}

/** O que a afinidade dá (p. 114), com o opressor de cada elemento (p. 118): a página impressa, a do extrato menos 2. */
const BENEFITS =
  'A afinidade (p. 114) dispensa os componentes ritualísticos dos rituais do elemento e deixa aprender os rituais '
  + 'que exigem afinidade com ele; dá +2d20 nos testes contra efeitos do elemento e −2d20 nos testes contra efeitos '
  + 'do opressor dele; e deixa escolher uma 2ª vez os poderes paranormais do elemento, pela linha Afinidade.'

const OPPRESSORS = `O opressor de cada elemento: ${joinPt(PARANORMAL_ELEMENTS.map(element =>
  `o de ${ELEMENT_NAMES[element]} é ${ELEMENT_NAMES[OPPRESSOR_OF[element]]}`))}.`

/** Os poderes paranormais que valem, por elemento: os de antes contam no pré-requisito, e a 2ª escolha pede afinidade. */
function describePowers(instances: readonly ParanormalInstance[]): string {
  const counts: Partial<Record<OrdemElement, number>> = {}
  for (const instance of instances) {
    if (instance.valid && isParanormalElement(instance.element)) {
      counts[instance.element] = (counts[instance.element] ?? 0) + 1
    }
  }
  const described = describeElementCounts(counts)
  return described ? `Os seus poderes paranormais, por elemento: ${described}.` : 'Você ainda não tem poder paranormal de elemento nenhum.'
}

/**
 * A afinidade (p. 110 e 114): no NEX 50%, o agente se conecta com um elemento, e a conexão vira
 * afinidade na primeira vez que ele transcende a partir dali (`getAffinityState`).
 */
export function affinityView(draft: OrdemCharacterDraft, instances: readonly ParanormalInstance[], help: boolean): AffinityView {
  const stored = draft.affinityElement
  const affinity = getAffinityState(draft)
  const trigger = affinity.triggerKey
  const state = !stored
    ? 'Na primeira vez que você transcender a partir do NEX 50%, a conexão com o elemento vira afinidade.'
    : affinity.active && trigger
      ? `A afinidade está ativa: veio com ${sourcePhrase(trigger, getSourceAcquisitionNex(trigger))}.`
      : 'A conexão ainda não é afinidade: ela vira afinidade na primeira vez que você transcender a partir do NEX 50%.'
  return {
    nex: VERSATILITY_NEX,
    choice: elementChoice('Elemento de afinidade', stored ? [stored] : [], null),
    counter: { chosen: stored ? 1 : 0, total: 1 },
    needsChange: Boolean(stored && !isParanormalElement(stored)),
    summary: stored ? elementName(stored) : undefined,
    pending: !stored,
    state,
    help: help
      ? [BENEFITS, OPPRESSORS, describePowers(instances), describeKnownRituals(draft), 'O livro não sugere elemento: a conta acima é o que a ficha já tem de cada um.'].join(' ')
      : null,
  }
}
