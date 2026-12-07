import { useCatalogFocus } from '../../../../../core/ui/choice/catalogFocus'
import { ChangeDialog } from '../../../../../core/ui/creator/ChangeDialog'
import { describeChoiceChange, useAskedChange } from '../../../../../core/ui/creator/changeQuestion'
import { useOrdemStore } from '../../../stores/characterStore'
import type { StepBodyProps } from '../types'
import { OriginCatalog } from './OriginCatalog'
import { OriginFocus } from './OriginFocus'
import { useOriginStepView } from './useOriginStepView'

/**
 * A etapa Origem do Ordem (o redesenho Grimório, C5). Sem origem, a lista, com a busca; escolhida, só
 * ela, com o "Trocar de origem" e o "Você ganha". As 2 perícias do Amnésico se marcam na etapa Perícias,
 * e o sorteio de 2d20 fica fora daqui. Trocar de origem apaga as perícias à escolha do Mestre (o
 * `setOrigin` da store), e a troca que apagaria alguma pergunta antes.
 *
 * O foco: ao abrir, a etapa não o toma. Depois de um toque que troca a tela, ele vai ao que entrou no
 * lugar: o nome da origem escolhida ou a marcada na lista.
 */
export function OriginStep({ help, pending }: StepBodyProps) {
  const view = useOriginStepView(help)
  const setOrigin = useOrdemStore(state => state.setOrigin)
  const { browsing, moved, browse, showChosen } = useCatalogFocus()
  const asking = useAskedChange()

  function pick(originId: string) {
    // A mesma origem só volta a ela: o `setOrigin` apagaria as perícias à escolha do Mestre.
    if (originId === view.originId) return showChosen()
    const apply = () => {
      setOrigin(originId)
      showChosen()
    }
    const to = view.catalog.items.find(item => item.id === originId)?.name ?? originId
    if (view.currentName && view.losses.length > 0) asking.ask({ question: describeChoiceChange(view.currentName, to, view.losses), apply })
    else apply()
  }

  const focus = browsing ? null : view.focus
  return (
    <>
      {focus ? (
        <OriginFocus focus={focus} autoFocus={moved} onChange={browse} />
      ) : (
        <OriginCatalog
          catalog={view.catalog}
          chosen={view.originId}
          pending={pending.length > 0 && view.pendingTarget === 'catalog'}
          autoFocus={moved}
          onPick={pick}
        />
      )}
      <ChangeDialog asking={asking} />
    </>
  )
}
