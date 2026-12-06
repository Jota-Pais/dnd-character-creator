import type { ComponentType } from 'react'
import type { CreatorStep } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { AttributesStep } from './attributes/AttributesStep'
import { ClassStep } from './class/ClassStep'
import { EquipmentStep } from './equipment/EquipmentStep'
import { NameStep } from './name/NameStep'
import { OriginStep } from './origin/OriginStep'
import { ParanormalStep } from './paranormal/ParanormalStep'
import { ProgressionStep } from './progression/ProgressionStep'
import { ReviewStep } from './review/ReviewStep'
import { RitualsStep } from './rituals/RitualsStep'
import { SkillsStep } from './skills/SkillsStep'
import type { StepBodyProps } from './types'

/** A tela de cada etapa: o tipo cobra uma para cada etapa do criador. */
const BODIES: Record<CreatorStep, ComponentType<StepBodyProps>> = {
  name: NameStep,
  attributes: AttributesStep,
  origin: OriginStep,
  class: ClassStep,
  skills: SkillsStep,
  progression: ProgressionStep,
  paranormal: ParanormalStep,
  rituals: RitualsStep,
  equipment: EquipmentStep,
  review: ReviewStep,
}

/** O corpo da etapa aberta, entre o topo e o rodapé da casca. */
export function StepBody({ step, ...props }: StepBodyProps & { step: CreatorStep }) {
  const Body = BODIES[step]
  return <Body {...props} />
}
