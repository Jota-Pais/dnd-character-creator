import { useMemo } from 'react'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import {
  CREATOR_STEPS,
  CREATOR_STEP_LABELS,
  getCreatorPending,
  getCreatorSteps,
  isCreatorStepDone,
  toCreatorStep,
  type CreatorStep,
} from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import type { StepListItem } from '../../../core/ui/creator/StepList'
import { useCharacterStore } from '../stores/characterStore'

/**
 * O que o botão de ouro faz agora, como no protótipo: quem veio da Revisão volta a ela, mesmo com
 * pendência; com pendência na etapa, abre "Falta nesta etapa"; senão, avança. Na Revisão, a última,
 * conclui, ou diz quanto falta nas outras etapas.
 */
export type CreatorPrimary =
  | { kind: 'step'; step: CreatorStep }
  | { kind: 'pending' }
  | { kind: 'blocked'; missing: number }
  | { kind: 'conclude' }

/** O que a casca do criador mostra (DESIGN.md, Etapa do criador), tirado da ficha e da etapa aberta. */
export type CreatorView = {
  /** As etapas que a ficha mostra, na ordem: Magias só com algo a escolher. */
  steps: readonly CreatorStep[]
  /** A etapa aberta, entre as que aparecem. */
  step: CreatorStep
  stepName: string
  /** "3 de 9", contando só as que aparecem. */
  stepNumber: number
  stepCount: number
  /** As etapas feitas, sem a Revisão, e de quantas: a barra do topo, que começa vazia. */
  done: number
  total: number
  /** A lista de etapas: a aberta, a feita, a que tem pendência (com quantas) e a que falta fazer. */
  items: StepListItem<CreatorStep>[]
  /** O que falta na etapa aberta, item a item: a folha "Falta nesta etapa". */
  pending: string[]
  /** A primeira pendência, para o "Falta: …" do rodapé. Na Revisão, nada: ela lista tudo no topo. */
  footerPending?: string
  /** Quantas coisas faltam na ficha toda: a Revisão só conclui sem nenhuma. */
  missingCount: number
  /** A Revisão, a última: o botão de ouro conclui. */
  isLast: boolean
  /** "Continuar", "Concluir ficha" ou, para quem veio pelo "Alterar", "Voltar à Revisão". */
  primaryLabel: string
  /** A etapa aberta veio do "Alterar" da Revisão, e o botão de ouro volta a ela. */
  returnToReview: boolean
  /** As vizinhas, entre as que aparecem: o "Voltar" do rodapé e o "Continuar". */
  previous: CreatorStep | null
  next: CreatorStep | null
  primary: CreatorPrimary
  /**
   * O "Voltar" do rodapé: a Revisão, para quem veio dela; senão, a etapa anterior do fluxo. Na
   * primeira, nenhuma: volta aos personagens. (O "←" do topo, o Esc e o voltar do Android refazem o
   * caminho desta visita, `useStepPath`.)
   */
  footerBack: CreatorStep | null
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

/**
 * A etapa guardada, entre as que aparecem. A de antes da troca chega pelo `toCreatorStep` (os
 * Aprimoramentos abrem em Atributos); a que deixou de aparecer (Magias, de quem trocou para uma classe
 * que não conjura) dá lugar à seguinte.
 */
function openStep(stored: string, steps: readonly CreatorStep[]): CreatorStep {
  const wanted = toCreatorStep(stored)
  if (steps.includes(wanted)) return wanted
  const after = CREATOR_STEPS.slice(CREATOR_STEPS.indexOf(wanted))
  return after.find(step => steps.includes(step)) ?? steps[steps.length - 1]
}

function getPrimary(returning: boolean, pending: number, next: CreatorStep | null, missing: number): CreatorPrimary {
  if (returning) return { kind: 'step', step: 'review' }
  if (pending > 0) return { kind: 'pending' }
  if (next) return { kind: 'step', step: next }
  return missing > 0 ? { kind: 'blocked', missing } : { kind: 'conclude' }
}

/** A frase do botão de ouro na Revisão, quando falta algo em outra etapa. */
export function describeMissing(missing: number): string {
  return `Falta resolver ${missing === 1 ? '1 coisa' : `${missing} coisas`} antes de concluir.`
}

/** A vista da casca, sem React: a ficha, a etapa guardada e se ela veio do "Alterar" da Revisão. */
export function getCreatorView(draft: CharacterDraft, storedStep: string, returnToReview: boolean): CreatorView {
  const all = getCreatorPending(draft)
  const steps = getCreatorSteps(draft, all)
  const step = openStep(storedStep, steps)
  const index = steps.indexOf(step)
  const isLast = index === steps.length - 1
  const pending = all.filter(p => p.step === step).map(p => p.text)
  const returning = returnToReview && step !== 'review'
  const previous = steps[index - 1] ?? null
  const next = steps[index + 1] ?? null

  const items = steps.map((id): StepListItem<CreatorStep> => {
    const item = { id, name: CREATOR_STEP_LABELS[id] }
    if (id === step) return { ...item, state: 'current' }
    if (id === 'review') return item
    const missing = all.filter(p => p.step === id).length
    if (missing > 0) return { ...item, state: 'pending', missing }
    return { ...item, state: isCreatorStepDone(draft, id, all) ? 'done' : 'todo' }
  })

  return {
    steps,
    step,
    stepName: CREATOR_STEP_LABELS[step],
    stepNumber: index + 1,
    stepCount: steps.length,
    done: steps.filter(id => id !== 'review' && isCreatorStepDone(draft, id, all)).length,
    total: steps.length - 1,
    items,
    pending,
    footerPending: step !== 'review' && pending.length > 0 ? lowerFirst(pending[0]) : undefined,
    missingCount: all.length,
    isLast,
    primaryLabel: returning ? 'Voltar à Revisão' : isLast ? 'Concluir ficha' : 'Continuar',
    returnToReview: returning,
    previous,
    next,
    primary: getPrimary(returning, pending.length, next, all.length),
    footerBack: returning ? 'review' : previous,
  }
}

/** A vista da casca para a ficha aberta, refeita só quando a ficha ou a etapa muda. */
export function useCreatorView(): CreatorView {
  const draft = useCharacterStore(state => state.draft)
  const storedStep = useCharacterStore(state => state.currentStep)
  const returnToReview = useCharacterStore(state => state.returnToReview)
  return useMemo(() => getCreatorView(draft, storedStep, returnToReview), [draft, storedStep, returnToReview])
}
