import type { ComponentType } from 'react'
import type { CreatorStep } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { ClassStep } from './class/ClassStep'
import { NameStep } from './name/NameStep'
import { StepPlaceholder } from './StepPlaceholder'
import type { StepBodyProps } from './types'

/** A tela de cada etapa. A que ainda não tem a dela mostra o `StepPlaceholder`. */
const BODIES: Partial<Record<CreatorStep, ComponentType<StepBodyProps>>> = {
  name: NameStep,
  class: ClassStep,
}

/** O corpo da etapa aberta, entre o topo e o rodapé da casca. */
export function StepBody({ step, ...props }: StepBodyProps & { step: CreatorStep }) {
  const Body = BODIES[step]
  return Body ? <Body {...props} /> : <StepPlaceholder step={step} {...props} />
}
