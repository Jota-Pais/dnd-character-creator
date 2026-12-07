import { useCatalogFocus } from '../../../../../core/ui/choice/catalogFocus'
import { ChangeDialog } from '../../../../../core/ui/creator/ChangeDialog'
import { useAskedChange } from '../../../../../core/ui/creator/changeQuestion'
import { useCharacterStore } from '../../../stores/characterStore'
import type { StepBodyProps } from '../types'
import { BackgroundCatalog } from './BackgroundCatalog'
import { BackgroundFocus } from './BackgroundFocus'
import { describeBackgroundChange, useBackgroundStepView } from './useBackgroundStepView'

/**
 * A etapa Antecedente (o protótipo, sAntecedente; fluxos F2, passo 5). Sem antecedente, a lista;
 * escolhido, só ele, com o "Trocar de antecedente" e o "Você ganha". As escolhas que ele abre (a
 * ferramenta, os idiomas, os itens) moram nas etapas donas delas: trocar de antecedente apaga essas
 * escolhas (o `setBackground` da store), e a troca pergunta antes, com o que se perde.
 *
 * O foco: ao abrir, a etapa não o toma (a casca o deixa no "Continuar"). Depois de um toque que troca
 * a tela, ele vai ao que entrou no lugar: o nome do antecedente escolhido ou o marcado na lista.
 */
export function BackgroundStep({ help, pending }: StepBodyProps) {
  const view = useBackgroundStepView(help)
  const setBackground = useCharacterStore(state => state.setBackground)
  const goToStep = useCharacterStore(state => state.goToStep)
  const { browsing, moved, browse, showChosen } = useCatalogFocus()
  const asking = useAskedChange()

  function pick(backgroundId: string) {
    // O mesmo antecedente só volta a ele: o `setBackground` apagaria as escolhas dele.
    if (backgroundId === view.backgroundId) return showChosen()
    const apply = () => {
      setBackground(backgroundId)
      showChosen()
    }
    const to = view.catalog.items.find(item => item.id === backgroundId)?.name ?? backgroundId
    if (view.focus && view.losses.length > 0) asking.ask({ question: describeBackgroundChange(view.focus.name, to, view.losses), apply })
    else apply()
  }

  const focus = browsing ? null : view.focus
  return (
    <>
      {focus ? (
        <BackgroundFocus
          focus={focus}
          autoFocus={moved}
          onChange={browse}
          caused={view.caused}
          onResolveCaused={() => goToStep('proficiencies')}
        />
      ) : (
        <BackgroundCatalog catalog={view.catalog} chosen={view.backgroundId} pending={pending.length > 0} autoFocus={moved} onPick={pick} />
      )}
      <ChangeDialog asking={asking} />
    </>
  )
}
