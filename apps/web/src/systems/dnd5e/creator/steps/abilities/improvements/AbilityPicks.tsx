import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import { ChoiceGroup } from '../../../../../../core/ui/choice/ChoiceGroup'
import type { AbilityPicksView } from './featView'

export interface AbilityPicksProps {
  picks: AbilityPicksView
  /** O título à vista, com o contador (o +1 do talento); sem ele, o grupo leva só o nome do `label`. */
  title?: string
  /** O item que falta, para o "Resolver agora" da folha "Falta nesta etapa". */
  pendingTarget: boolean
  onToggle: (ability: AbilityScore) => void
}

/**
 * Os atributos de um incremento ou do +1 de um talento, em pílulas, com o teto de 20 escrito embaixo
 * delas. As setas só levam o foco: marcar pode completar o espaço, que fecha a seção (`activation`).
 */
export function AbilityPicks({ picks, title, pendingTarget, onToggle }: AbilityPicksProps) {
  const name = title ? { title, headingLevel: 5 as const } : { label: picks.label }
  return (
    <div data-pending-target={pendingTarget ? '' : undefined}>
      <ChoiceGroup
        {...name}
        counter={picks.counter}
        description={picks.description}
        kind={picks.kind}
        layout="picks"
        activation="manual"
        limitReason={picks.limitReason}
        items={picks.items}
        onToggle={onToggle}
      />
    </div>
  )
}
