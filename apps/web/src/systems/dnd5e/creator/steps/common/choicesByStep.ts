import { CREATOR_STEPS, CREATOR_STEP_LABELS, type CreatorStep } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'

/** O que uma opção deixa escolher numa etapa: "a ferramenta", "os idiomas". */
export interface ChoicesInStep {
  step: CreatorStep
  words: readonly string[]
}

/**
 * Onde ficam as escolhas que uma opção abre, pelas etapas donas delas, na ordem do criador: "Na etapa
 * Atributos, você escolhe os atributos do bônus e o talento. Na etapa Perícias e idiomas, a perícia e
 * o idioma." A raça e o antecedente só se escolhem na etapa deles; o que eles deixam escolher mora na
 * etapa dona (`docs/ux/arquitetura.md`).
 */
export function describeChoicesByStep(entries: readonly ChoicesInStep[]): string | null {
  const steps = CREATOR_STEPS.map(step => ({ step, words: entries.filter(entry => entry.step === step).flatMap(entry => entry.words) })).filter(
    entry => entry.words.length > 0,
  )
  if (steps.length === 0) return null
  return steps
    .map(({ step, words }, index) => `Na etapa ${CREATOR_STEP_LABELS[step]}, ${index === 0 ? 'você escolhe ' : ''}${joinPt(words)}.`)
    .join(' ')
}
