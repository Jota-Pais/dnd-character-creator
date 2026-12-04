import { useState } from 'react'
import { Dialog } from '../../../../../core/ui/layers/Dialog'
import { useCharacterStore } from '../../../stores/characterStore'
import type { StepBodyProps } from '../types'
import { ClassCatalog } from './ClassCatalog'
import { ClassChoices } from './ClassChoices'
import { ClassFocus } from './ClassFocus'
import type { ClassChoiceBlock } from './classChoiceBlocks'
import { describeChoiceChange, describeClassChange, useClassStepView, type ChangeQuestion } from './useClassStepView'

/** A troca que espera o "sim" do diálogo. */
interface AskedChange {
  question: ChangeQuestion
  apply: () => void
}

/**
 * A etapa Classe (o protótipo, sClasse; fluxos F2, passo 3, e F3). Sem classe, a lista; escolhida,
 * só ela, com o "Trocar de classe", e embaixo as escolhas que ela abre. Trocar de classe apaga o que
 * dependia dela (o `setClass` da store), e trocar a subclasse apaga as escolhas que ela abriu: quando
 * há o que perder, a troca pergunta antes, com o que se perde por extenso. Nada some sem aviso.
 *
 * O foco: ao abrir, a etapa não o toma (a casca o deixa no "Continuar"). Depois de um toque que troca
 * a tela, ele vai ao que entrou no lugar: o nome da classe escolhida, ou a classe marcada na lista.
 */
export function ClassStep({ help, pending }: StepBodyProps) {
  const view = useClassStepView(help)
  const setClass = useCharacterStore(state => state.setClass)
  const updateClassChoices = useCharacterStore(state => state.updateClassChoices)
  // A lista aberta pelo "Trocar de classe", com a classe da ficha marcada.
  const [browsing, setBrowsing] = useState(false)
  // Um toque já trocou a tela: o que monta depois leva o foco.
  const [moved, setMoved] = useState(false)
  const [asked, setAsked] = useState<AskedChange | null>(null)

  function showChosen() {
    setBrowsing(false)
    setMoved(true)
  }

  function browse() {
    setBrowsing(true)
    setMoved(true)
  }

  function pickClass(classId: string) {
    if (classId === view.classId) return showChosen()
    const apply = () => {
      setClass(classId)
      showChosen()
    }
    const to = view.catalog.find(item => item.id === classId)?.name ?? classId
    if (view.focus && view.classLosses.length > 0) setAsked({ question: describeClassChange(view.focus.name, to, view.classLosses), apply })
    else apply()
  }

  function pickChoice(block: ClassChoiceBlock, value: string) {
    const patch = block.patch(value)
    if (!patch) return
    const apply = () => updateClassChoices(patch)
    const losses = block.losses(value)
    const to = block.options.find(option => option.value === value)?.name ?? value
    if (block.summary && losses.length > 0) setAsked({ question: describeChoiceChange(block.summary, to, losses), apply })
    else apply()
  }

  const focus = browsing ? null : view.focus
  return (
    <>
      {focus ? (
        <>
          <ClassFocus focus={focus} autoFocus={moved} onChange={browse} />
          <ClassChoices layout={view.choices.layout} blocks={view.choices.blocks} onPick={pickChoice} />
        </>
      ) : (
        <ClassCatalog
          items={view.catalog}
          chosen={view.classId}
          help={help}
          pending={pending.length > 0}
          autoFocus={moved}
          onPick={pickClass}
        />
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
