import { Sheet } from '../../../../core/ui/layers/Sheet'
import { ConditionsList, type ConditionsListProps } from './ConditionsList'

/**
 * As condições numa folha, para ligá-las de fora da aba Estado (o chip de condição do topo): a mesma
 * lista da seção Condições, numa coluna só. A folha fecha no "Fechar", no Esc e no voltar do Android,
 * e o foco volta a quem a abriu.
 */
export function ConditionsSheet({ view, onClose }: { view: ConditionsListProps; onClose: () => void }) {
  return (
    <Sheet title="Condições" onClose={onClose}>
      <ConditionsList state={view.state} sheet={view.sheet} run={view.run} />
    </Sheet>
  )
}
