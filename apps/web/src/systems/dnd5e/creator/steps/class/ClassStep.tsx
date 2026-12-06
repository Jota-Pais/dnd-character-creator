import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Dialog } from '../../../../../core/ui/layers/Dialog'
import { useCharacterStore } from '../../../stores/characterStore'
import { describeChoiceChange, type ChangeQuestion } from '../../../../../core/ui/creator/changeQuestion'
import type { StepBodyProps } from '../types'
import { AddClassSheet } from './AddClassSheet'
import { ClassCatalog } from './ClassCatalog'
import { ClassChoices } from './ClassChoices'
import { ClassFocus } from './ClassFocus'
import type { ClassChoiceBlock } from './classChoiceBlocks'
import { MulticlassSection } from './MulticlassSection'
import { describeAddedLevelChange, describeRemoveClass, type AddedClassView } from './multiclassView'
import { describeClassChange, useClassStepView } from './useClassStepView'

/** A troca que espera o "sim" do diálogo. */
interface AskedChange {
  question: ChangeQuestion
  apply: () => void
  /** Para onde vai o foco quando a confirmação leva quem abriu o diálogo (o "Remover" da classe removida). */
  focusAway?: () => void
}

/**
 * A etapa Classe (o protótipo, sClasse; fluxos F2, passo 3, e F3). Sem classe, a lista; escolhida,
 * só ela, com o "Trocar de classe", a multiclasse do 2º nível em diante e, embaixo, as escolhas que
 * cada classe abre. Trocar de classe apaga o que dependia dela (o `setClass` da store), trocar a
 * subclasse apaga as escolhas que ela abriu, e remover uma classe adicionada, ou mudar os níveis
 * nela, apaga o que dependia dela: quando há o que perder, a troca pergunta antes, com o que se perde
 * por extenso. Nada some sem aviso.
 *
 * O foco: ao abrir, a etapa não o toma (a casca o deixa no "Continuar"). Depois de um toque que troca
 * a tela, ele vai ao que entrou no lugar: o nome da classe escolhida, a classe marcada na lista, o
 * nome da classe adicionada ou, removida uma, o "Adicionar classe".
 */
export function ClassStep({ help, pending }: StepBodyProps) {
  const view = useClassStepView(help)
  const setClass = useCharacterStore(state => state.setClass)
  const updateClassChoices = useCharacterStore(state => state.updateClassChoices)
  const addClass = useCharacterStore(state => state.addClass)
  const removeClass = useCharacterStore(state => state.removeClass)
  const setAdditionalClassLevel = useCharacterStore(state => state.setAdditionalClassLevel)
  const updateAdditionalClassChoices = useCharacterStore(state => state.updateAdditionalClassChoices)
  // A lista aberta pelo "Trocar de classe", com a classe da ficha marcada.
  const [browsing, setBrowsing] = useState(false)
  // Um toque já trocou a tela: o que monta depois leva o foco.
  const [moved, setMoved] = useState(false)
  const [asked, setAsked] = useState<AskedChange | null>(null)
  // A folha "Adicionar classe" aberta, e a classe que chegou por ela: o nome dela leva o foco.
  const [adding, setAdding] = useState(false)
  const [arrived, setArrived] = useState<string | null>(null)
  const addButton = useRef<HTMLButtonElement>(null)

  function showChosen() {
    setBrowsing(false)
    setMoved(true)
  }

  function browse() {
    setBrowsing(true)
    setMoved(true)
    // A volta da lista remonta as classes adicionadas: a que chegou pela folha não toma o foco de novo.
    setArrived(null)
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

  /** A escolha de uma classe da ficha: a primeira (`null`) ou uma adicionada. */
  function pickChoice(classId: string | null, block: ClassChoiceBlock, value: string) {
    const patch = block.patch(value)
    if (!patch) return
    const apply = () => (classId ? updateAdditionalClassChoices(classId, patch) : updateClassChoices(patch))
    const losses = block.losses(value)
    const to = block.options.find(option => option.value === value)?.name ?? value
    if (block.summary && losses.length > 0) setAsked({ question: describeChoiceChange(block.summary, to, losses), apply })
    else apply()
  }

  function addPicked(classId: string) {
    addClass(classId)
    setArrived(classId)
    setAdding(false)
  }

  function changeLevel(added: AddedClassView, level: number) {
    const apply = () => setAdditionalClassLevel(added.classId, level)
    if (added.levelLosses.length > 0) {
      setAsked({ question: describeAddedLevelChange(added.name, added.level, level, added.levelLosses), apply })
    } else apply()
  }

  // A classe removida leva o cartão dela, com o "Remover": o foco vai ao "Adicionar classe", que fica.
  const focusAdd = () => addButton.current?.focus()

  function remove(added: AddedClassView) {
    const primaryName = view.multiclass?.primaryName ?? ''
    if (added.removeLosses.length > 0) {
      const question = describeRemoveClass(added.name, primaryName, added.removeLosses)
      setAsked({ question, apply: () => removeClass(added.classId), focusAway: focusAdd })
      return
    }
    flushSync(() => removeClass(added.classId))
    focusAdd()
  }

  const focus = browsing ? null : view.focus
  const multiclass = view.multiclass
  return (
    <>
      {focus ? (
        <>
          <ClassFocus focus={focus} autoFocus={moved} onChange={browse} />
          {multiclass && (
            <MulticlassSection
              view={multiclass}
              arrived={arrived}
              addRef={addButton}
              onAdd={() => setAdding(true)}
              onLevel={changeLevel}
              onRemove={remove}
            />
          )}
          <ClassChoices
            layout={view.choices.layout}
            title={view.choices.title}
            blocks={view.choices.blocks}
            onPick={(block, value) => pickChoice(null, block, value)}
          />
          {multiclass?.added.map(added => (
            <ClassChoices
              key={added.classId}
              layout="levels"
              title={added.choices.title}
              blocks={added.choices.blocks}
              onPick={(block, value) => pickChoice(added.classId, block, value)}
            />
          ))}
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
      {adding && multiclass && (
        <AddClassSheet intro={multiclass.addIntro} classes={multiclass.addable} onPick={addPicked} onClose={() => setAdding(false)} />
      )}
      {asked && (
        <Dialog
          {...asked.question}
          onConfirm={() => {
            asked.apply()
            setAsked(null)
          }}
          onCancel={() => setAsked(null)}
          onFocusAway={asked.focusAway}
        />
      )}
    </>
  )
}
