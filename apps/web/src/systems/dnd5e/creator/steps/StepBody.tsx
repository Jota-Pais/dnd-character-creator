import type { ComponentType } from 'react'
import type { CreatorStep } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { AbilitiesStep } from './abilities/AbilitiesStep'
import { BackgroundStep } from './background/BackgroundStep'
import { ClassStep } from './class/ClassStep'
import { EquipmentStep } from './equipment/EquipmentStep'
import { NameStep } from './name/NameStep'
import { ProficienciesStep } from './proficiencies/ProficienciesStep'
import { RaceStep } from './race/RaceStep'
import { ReviewStep } from './review/ReviewStep'
import { SpellsStep } from './spells/SpellsStep'
import type { StepBodyProps } from './types'

/** A tela de cada etapa: o tipo cobra uma para cada etapa do criador. */
const BODIES: Record<CreatorStep, ComponentType<StepBodyProps>> = {
  name: NameStep,
  class: ClassStep,
  race: RaceStep,
  background: BackgroundStep,
  abilities: AbilitiesStep,
  proficiencies: ProficienciesStep,
  spells: SpellsStep,
  equipment: EquipmentStep,
  review: ReviewStep,
}

/** O corpo da etapa aberta, entre o topo e o rodapé da casca. */
export function StepBody({ step, ...props }: StepBodyProps & { step: CreatorStep }) {
  const Body = BODIES[step]
  return <Body {...props} />
}
