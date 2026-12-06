import { useState } from 'react'
import { Dialog } from '../../../../../core/ui/layers/Dialog'
import { useCharacterStore } from '../../../stores/characterStore'
import type { ChangeQuestion } from '../../../../../core/ui/creator/changeQuestion'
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
  // A lista aberta pelo "Trocar de antecedente", com o antecedente da ficha marcado.
  const [browsing, setBrowsing] = useState(false)
  // Um toque já trocou a tela: o que monta depois leva o foco.
  const [moved, setMoved] = useState(false)
  const [asked, setAsked] = useState<{ question: ChangeQuestion; apply: () => void } | null>(null)

  function showChosen() {
    setBrowsing(false)
    setMoved(true)
  }

  function browse() {
    setBrowsing(true)
    setMoved(true)
  }

  function pick(backgroundId: string) {
    // O mesmo antecedente só volta a ele: o `setBackground` apagaria as escolhas dele.
    if (backgroundId === view.backgroundId) return showChosen()
    const apply = () => {
      setBackground(backgroundId)
      showChosen()
    }
    const to = view.catalog.items.find(item => item.id === backgroundId)?.name ?? backgroundId
    if (view.focus && view.losses.length > 0) setAsked({ question: describeBackgroundChange(view.focus.name, to, view.losses), apply })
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
      {asked && (
        <Dialog
          {...asked.question}
          onConfirm={() => {
            asked.apply()
            setAsked(null)
          }}
          onCancel={() => setAsked(null)}
        />
      )}
    </>
  )
}
