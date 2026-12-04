import type { ChoiceItem } from '../../../../../core/ui/choice/ChoiceGroup'
import type { StepOption } from './stepOption'

/** As opções da etapa para o `ChoiceGroup`: a nota (o que a subclasse dá, o pré-requisito) embaixo da linha. */
export function toChoiceItems(options: readonly StepOption[]): ChoiceItem<string>[] {
  return options.map(option => ({
    value: option.value,
    name: option.name,
    line: option.line,
    extra: option.note ? <span className="text-meta text-ink-faint">{option.note}</span> : undefined,
    checked: option.checked,
    disabled: option.disabled,
    reason: option.reason,
  }))
}
