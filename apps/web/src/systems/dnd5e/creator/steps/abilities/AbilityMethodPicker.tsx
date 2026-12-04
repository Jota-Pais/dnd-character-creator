import type { AbilityMethod } from '@rpg/rules/systems/dnd5e/types/character'
import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import type { AbilitiesStepView } from './useAbilitiesStepView'

/**
 * O método dos valores, em pílulas, com o que o marcado é embaixo (PHB p. 13). A seta só leva o foco:
 * trocar de método troca a tabela e pode apagar o que foi feito, então quem troca é o toque.
 */
export function AbilityMethodPicker({ view, onPick }: { view: Pick<AbilitiesStepView, 'methods' | 'methodLine'>; onPick: (method: AbilityMethod) => void }) {
  return (
    <ChoiceGroup
      label="Método"
      kind="radio"
      layout="picks"
      activation="manual"
      items={view.methods.map(method => ({ value: method.value, name: method.name, checked: method.checked }))}
      onToggle={onPick}
    >
      <p className="text-small text-ink-muted">{view.methodLine}</p>
    </ChoiceGroup>
  )
}
