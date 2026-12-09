import { Sheet } from '../../../../core/ui/layers/Sheet'
import { RuleSheetBody, type RuleSheetContext } from './RuleSheetBody'
import type { RuleEntry } from './ruleTypes'

/**
 * A folha de uma linha da aba Regras: o nome no título e a regra inteira (`RuleSheetBody`). Fecha no
 * "Fechar", no Esc e no voltar, com o foco de volta na linha que a abriu; a receita que ela abre é um
 * passo dela, com o "←" de volta à magia (`useSheetSteps`).
 */
export function RuleSheet({ entry, context, onClose }: { entry: RuleEntry; context: RuleSheetContext; onClose: () => void }) {
  return (
    <Sheet title={entry.name} onClose={onClose}>
      <RuleSheetBody entry={entry} context={context} />
    </Sheet>
  )
}
