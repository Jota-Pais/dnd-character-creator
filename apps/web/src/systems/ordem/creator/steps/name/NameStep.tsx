import { NameStepFields } from '../../../../../core/ui/creator/NameStepFields'
import { useOrdemStore } from '../../../stores/characterStore'
import type { StepBodyProps } from '../types'
import { LAST_NEX_STEP, formatNexStep, nexAtStep, useNameStepView } from './useNameStepView'

/**
 * A primeira etapa do Ordem (o protótipo, sNome): o nome e o NEX, na peça comum aos dois sistemas
 * (`NameStepFields`). O NEX anda pelos degraus da tabela, do 0% ao 99%. Mudar o NEX não apaga nada:
 * o que deixou de valer fica na ficha, e a etapa dona diz o que falta.
 */
export function NameStep({ onContinue }: StepBodyProps) {
  const view = useNameStepView()
  const setName = useOrdemStore(state => state.setName)
  const setNex = useOrdemStore(state => state.setNex)
  return (
    <NameStepFields
      title="Nome e NEX"
      name={view.name}
      onNameChange={setName}
      placeholder="Ex.: Bianca Alencar, Rafael Torres"
      onContinue={onContinue}
      rank={{
        label: 'NEX',
        hint: 'Agente novo começa no 5%, a menos que o Mestre diga outro.',
        value: view.nexStep,
        min: 0,
        max: LAST_NEX_STEP,
        onValueChange: step => setNex(nexAtStep(step)),
        decreaseLabel: 'Diminuir o NEX',
        increaseLabel: 'Aumentar o NEX',
        format: formatNexStep,
      }}
    />
  )
}
