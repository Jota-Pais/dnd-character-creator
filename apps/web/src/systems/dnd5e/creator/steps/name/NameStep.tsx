import { ChangeDialog } from '../../../../../core/ui/creator/ChangeDialog'
import { useAskedChange } from '../../../../../core/ui/creator/changeQuestion'
import { NameStepFields } from '../../../../../core/ui/creator/NameStepFields'
import { useCharacterStore } from '../../../stores/characterStore'
import type { StepBodyProps } from '../types'
import { describeLevelChange, useNameStepView } from './useNameStepView'

/**
 * A primeira etapa (o protótipo, sNome): o nome e o nível, na peça comum aos dois sistemas
 * (`NameStepFields`). Mudar o nível apaga o que depende dele (o `setLevel` da store), então, quando
 * há o que perder, a troca pergunta antes.
 */
export function NameStep({ onContinue }: StepBodyProps) {
  const view = useNameStepView()
  const setName = useCharacterStore(state => state.setName)
  const setLevel = useCharacterStore(state => state.setLevel)
  const asking = useAskedChange()

  function requestLevel(level: number) {
    const apply = () => setLevel(level)
    if (view.levelLosses.length > 0) asking.ask({ question: describeLevelChange(view.level, level, view.levelLosses), apply })
    else apply()
  }

  return (
    <>
      <NameStepFields
        title="Nome e nível"
        name={view.name}
        onNameChange={setName}
        placeholder="Ex.: Borin, Thalindra, Grom"
        onContinue={onContinue}
        rank={{
          label: 'Nível',
          hint: 'Personagem novo começa no 1º, a menos que o Mestre diga outro.',
          value: view.level,
          min: 1,
          max: 20,
          onValueChange: requestLevel,
          decreaseLabel: 'Diminuir o nível',
          increaseLabel: 'Aumentar o nível',
        }}
      />
      <ChangeDialog asking={asking} />
    </>
  )
}
