import type { StepListItem } from './StepList'

/** Uma pendência do criador: a etapa onde se resolve e a tarefa, no infinitivo. */
export type CreatorPendingItem<Step extends string> = { step: Step; text: string }

/**
 * O que a casca do criador precisa saber de um sistema: as etapas, os nomes, o que falta e o que
 * aparece. Cada sistema monta o seu sobre o motor dele (`systems/<sistema>/utils/creatorSteps.ts`),
 * e a casca é a mesma nos dois.
 */
export type CreatorModel<Step extends string, Draft> = {
  /** Todas as etapas, na ordem; a última é a Revisão. */
  steps: readonly Step[]
  labels: Record<Step, string>
  /** A Revisão: o botão de ouro conclui nela, e ela não conta entre as etapas feitas. */
  review: Step
  /** A etapa guardada na ficha, entre as do criador; a desconhecida volta ao começo. */
  toStep: (stored: string) => Step
  /** Tudo o que falta na ficha, etapa a etapa, na ordem do criador. */
  getPending: (draft: Draft) => readonly CreatorPendingItem<Step>[]
  /** As etapas que a ficha mostra: a que não tem o que escolher some, a com pendência nunca. */
  getSteps: (draft: Draft, pending: readonly CreatorPendingItem<Step>[]) => readonly Step[]
  /** A etapa está feita: sem pendência e com o que ela precisa já escolhido. */
  isDone: (draft: Draft, step: Step, pending: readonly CreatorPendingItem<Step>[]) => boolean
}

/**
 * O que o botão de ouro faz agora, como no protótipo: quem veio da Revisão volta a ela, mesmo com
 * pendência; com pendência na etapa, abre "Falta nesta etapa"; senão, avança. Na Revisão, a última,
 * conclui, ou diz quanto falta nas outras etapas.
 */
export type CreatorPrimary<Step extends string> =
  | { kind: 'step'; step: Step }
  | { kind: 'pending' }
  | { kind: 'blocked'; missing: number }
  | { kind: 'conclude' }

/** O que a casca do criador mostra (DESIGN.md, Etapa do criador), tirado da ficha e da etapa aberta. */
export type CreatorView<Step extends string> = {
  /** As etapas que a ficha mostra, na ordem. */
  steps: readonly Step[]
  /** A etapa aberta, entre as que aparecem. */
  step: Step
  stepName: string
  /** "3 de 9", contando só as que aparecem. */
  stepNumber: number
  stepCount: number
  /** As etapas feitas, sem a Revisão, e de quantas: a barra do topo, que começa vazia. */
  done: number
  total: number
  /** A lista de etapas: a aberta, a feita, a que tem pendência (com quantas) e a que falta fazer. */
  items: StepListItem<Step>[]
  /** O que falta na etapa aberta, item a item: a folha "Falta nesta etapa". */
  pending: string[]
  /** A primeira pendência, para o "Falta: …" do rodapé. Na Revisão, nada: ela lista tudo no topo. */
  footerPending?: string
  /** Quantas coisas faltam na ficha toda: a Revisão só conclui sem nenhuma. */
  missingCount: number
  /** A Revisão: o "Ajustar" da Ficha pronta volta a ela. */
  review: Step
  /** A Revisão, a última: o botão de ouro conclui. */
  isLast: boolean
  /** "Continuar", "Concluir ficha" ou, para quem veio pelo "Alterar", "Voltar à Revisão". */
  primaryLabel: string
  /** A etapa aberta veio do "Alterar" da Revisão, e o botão de ouro volta a ela. */
  returnToReview: boolean
  /** As vizinhas, entre as que aparecem: o "Voltar" do rodapé e o "Continuar". */
  previous: Step | null
  next: Step | null
  primary: CreatorPrimary<Step>
  /**
   * O "Voltar" do rodapé: a Revisão, para quem veio dela; senão, a etapa anterior do fluxo. Na
   * primeira, nenhuma: volta aos personagens. (O "←" do topo, o Esc e o voltar do Android refazem o
   * caminho desta visita, `useStepPath`.)
   */
  footerBack: Step | null
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

/**
 * A etapa guardada, entre as que aparecem. A de antes de uma troca de etapas chega pelo `toStep`; a
 * que deixou de aparecer (as Magias de quem trocou para uma classe que não conjura) dá lugar à
 * seguinte.
 */
function openStep<Step extends string, Draft>(model: CreatorModel<Step, Draft>, stored: string, steps: readonly Step[]): Step {
  const wanted = model.toStep(stored)
  if (steps.includes(wanted)) return wanted
  const after = model.steps.slice(model.steps.indexOf(wanted))
  return after.find(step => steps.includes(step)) ?? steps[steps.length - 1]
}

function getPrimary<Step extends string>(review: Step, returning: boolean, pending: number, next: Step | null, missing: number): CreatorPrimary<Step> {
  if (returning) return { kind: 'step', step: review }
  if (pending > 0) return { kind: 'pending' }
  if (next) return { kind: 'step', step: next }
  return missing > 0 ? { kind: 'blocked', missing } : { kind: 'conclude' }
}

/** A frase do botão de ouro na Revisão, quando falta algo em outra etapa. */
export function describeMissing(missing: number): string {
  return `Falta resolver ${missing === 1 ? '1 coisa' : `${missing} coisas`} antes de concluir.`
}

/** A vista da casca, sem React: o modelo do sistema, a ficha, a etapa guardada e se ela veio do "Alterar". */
export function getCreatorView<Step extends string, Draft>(
  model: CreatorModel<Step, Draft>,
  draft: Draft,
  storedStep: string,
  returnToReview: boolean,
): CreatorView<Step> {
  const { review, labels } = model
  const all = model.getPending(draft)
  const steps = model.getSteps(draft, all)
  const step = openStep(model, storedStep, steps)
  const index = steps.indexOf(step)
  const isLast = index === steps.length - 1
  const pending = all.filter(p => p.step === step).map(p => p.text)
  const returning = returnToReview && step !== review
  const previous = steps[index - 1] ?? null
  const next = steps[index + 1] ?? null

  const items = steps.map((id): StepListItem<Step> => {
    const item = { id, name: labels[id] }
    if (id === step) return { ...item, state: 'current' }
    if (id === review) return item
    const missing = all.filter(p => p.step === id).length
    if (missing > 0) return { ...item, state: 'pending', missing }
    return { ...item, state: model.isDone(draft, id, all) ? 'done' : 'todo' }
  })

  return {
    steps,
    step,
    stepName: labels[step],
    stepNumber: index + 1,
    stepCount: steps.length,
    done: steps.filter(id => id !== review && model.isDone(draft, id, all)).length,
    total: steps.length - 1,
    items,
    pending,
    footerPending: step !== review && pending.length > 0 ? lowerFirst(pending[0]) : undefined,
    missingCount: all.length,
    review,
    isLast,
    primaryLabel: returning ? 'Voltar à Revisão' : isLast ? 'Concluir ficha' : 'Continuar',
    returnToReview: returning,
    previous,
    next,
    primary: getPrimary(review, returning, pending.length, next, all.length),
    footerBack: returning ? review : previous,
  }
}
