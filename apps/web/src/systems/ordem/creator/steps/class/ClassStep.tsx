import { ORDEM_CLASSES } from '@rpg/rules/systems/ordem/utils/classUtils'
import { describeChoiceChange } from '../../../../../core/ui/creator/changeQuestion'
import { Dialog } from '../../../../../core/ui/layers/Dialog'
import { useOrdemStore } from '../../../stores/characterStore'
import { useCatalogFocus } from '../origin/catalogFocus'
import type { StepBodyProps } from '../types'
import { ClassCatalog } from './ClassCatalog'
import { ClassFocus } from './ClassFocus'
import { useClassStepView } from './useClassStepView'

/**
 * A etapa Classe do Ordem (o redesenho Grimório, C5). Sem classe, a lista; escolhida, só ela, com o
 * "Trocar de classe" e o "Você ganha". As escolhas que ela abre moram nas etapas donas delas (as
 * perícias em Perícias, a trilha e os poderes em Trilha e poderes): trocar de classe as apaga (o
 * `setClass` da store), e a troca que apagaria alguma pergunta antes, com a lista do que se perde.
 * Os aumentos de atributo, da etapa Atributos, ficam.
 *
 * O foco: ao abrir, a etapa não o toma. Depois de um toque que troca a tela, ele vai ao que entrou no
 * lugar: o nome da classe escolhida ou a marcada na lista.
 */
export function ClassStep({ help, pending }: StepBodyProps) {
  const view = useClassStepView(help)
  const setClass = useOrdemStore(state => state.setClass)
  const { browsing, moved, asked, ask, showChosen, browse, confirm, cancel } = useCatalogFocus()

  function pick(classId: string) {
    const cls = ORDEM_CLASSES.find(item => item.id === classId)
    if (!cls) return
    // A mesma classe só volta a ela: o `setClass` apagaria as escolhas dela.
    if (cls.id === view.classId) return showChosen()
    const apply = () => {
      setClass(cls.id)
      showChosen()
    }
    if (view.currentName && view.losses.length > 0) ask({ question: describeChoiceChange(view.currentName, cls.name, view.losses), apply })
    else apply()
  }

  const focus = browsing ? null : view.focus
  return (
    <>
      {focus ? (
        <ClassFocus focus={focus} autoFocus={moved} onChange={browse} />
      ) : (
        <ClassCatalog
          catalog={view.catalog}
          chosen={view.classId}
          pending={pending.length > 0 && view.pendingTarget === 'catalog'}
          autoFocus={moved}
          onPick={pick}
        />
      )}
      {asked && <Dialog {...asked.question} onConfirm={confirm} onCancel={cancel} />}
    </>
  )
}
