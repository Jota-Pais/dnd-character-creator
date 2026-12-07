import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import { ElementLabel } from '../../common/ElementLabel'
import type { PowerKey } from './equipmentPatches'
import type { UnitChoiceView } from './unitChoiceViews'
import type { UnitPowerView } from './unitPowers'

export interface UnitChoicesProps {
  label: string
  choices: readonly UnitChoiceView[]
  powers: readonly UnitPowerView[]
  /** O item que falta (`firstPending`), quando é uma escolha desta unidade. */
  target: string | null
  onChoice: (choice: UnitChoiceView, value: string) => void
  onPower: (power: PowerKey) => void
}

/**
 * As escolhas da unidade, no cartão dela: cada uma numa seção que abre e fecha, aberta enquanto
 * falta, fechada com o escolhido embaixo do título. Cada uma é de uma opção, um rádio: a outra troca
 * a marcada, e tocar na marcada não a desmarca, como em todo rádio das duas fichas (o ritual guardado,
 * que é opcional, tem o "Nenhum"). A escolha que não vale fica marcada, com o motivo, e o estado diz
 * "trocar". Os poderes que marcam o item vêm por último, como caixas.
 */
export function UnitChoices({ label, choices, powers, target, onChoice, onPower }: UnitChoicesProps) {
  function toggle(choice: UnitChoiceView, value: string) {
    if (choice.options.find(option => option.value === value)?.checked) return
    onChoice(choice, value)
  }

  return (
    <>
      {choices.map(choice => (
        <CollapsibleChoice
          key={choice.key}
          title={choice.title}
          summary={choice.summary}
          counter={choice.counter}
          needsChange={choice.needsChange}
          headingLevel={4}
          pendingTarget={target === choice.key}
        >
          <ChoiceGroup
            label={`${choice.title}: ${label}`}
            kind="radio"
            layout={choice.layout}
            activation="manual"
            counter={choice.counter}
            description={choice.description}
            items={choice.options.map(option => ({
              value: option.value,
              name: option.element ? <ElementLabel element={option.element} /> : option.name,
              line: option.line,
              checked: option.checked,
              disabled: option.disabled,
              reason: option.reason,
            }))}
            onToggle={value => toggle(choice, value)}
          />
        </CollapsibleChoice>
      ))}
      {powers.length > 0 && (
        <ChoiceGroup
          title="Poderes"
          headingLevel={5}
          kind="checkbox"
          className="border-t border-line pt-3"
          items={powers.map(power => ({ value: power.value, name: power.name, line: power.line, checked: power.checked, reason: power.reason }))}
          onToggle={onPower}
        />
      )}
    </>
  )
}
