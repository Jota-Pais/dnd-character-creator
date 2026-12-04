import { useRef, useState } from 'react'
import type { AsiChoice, FeatSelections } from '@rpg/rules/systems/dnd5e/types/character'
import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import { toggleChoice } from '@rpg/rules/systems/dnd5e/utils/choiceToggle'
import { getFeat } from '@rpg/rules/systems/dnd5e/utils/featUtils'
import { CollapsibleChoice } from '../../../../../../core/ui/choice/CollapsibleChoice'
import { SegmentedControl } from '../../../../../../core/ui/fields/SegmentedControl'
import { AbilityPicks } from './AbilityPicks'
import { FeatChoice } from './FeatChoice'
import type { FeatSubChoiceView } from './featView'
import { getModePart, isPartPending, type AsiMode, type ImprovementSlotView, type SlotOwner } from './improvementsView'

/** O que o espaço grava na ficha. */
export interface SlotActions {
  /** O incremento de uma classe. */
  setChoice: (owner: Extract<SlotOwner, { kind: 'class' }>, choice: AsiChoice) => void
  /** O talento da raça, com o +1 que ele já traz (o de um atributo só). */
  setRaceFeat: (featId: string, increase: AbilityScore | undefined) => void
  setRaceFeatIncrease: (ability: AbilityScore) => void
  patchFeat: (featId: string, patch: Partial<FeatSelections>) => void
}

const MODES: readonly { value: AsiMode; label: string }[] = [
  { value: 'plus2', label: '+2 em um' },
  { value: 'split', label: '+1 em dois' },
  { value: 'feat', label: 'Talento' },
]

export interface ImprovementSlotProps {
  slot: ImprovementSlotView
  /** O espaço é o primeiro item que falta na etapa. */
  pendingTarget: boolean
  actions: SlotActions
}

/**
 * Um espaço de Aprimoramento numa seção que abre e fecha (DESIGN.md, Escolha), com o nível, o estado e
 * o escolhido no botão. O incremento começa pelo que ele dá: "+2 em um", "+1 em dois" ou "Talento";
 * o talento da raça vai direto à lista. A seção fecha sozinha quando o espaço se completa. Trocar de
 * modo guarda o escolhido no de antes, e voltar a ele o devolve.
 *
 * O foco: o seletor e as pílulas ficam no lugar. A lista de talentos e o escolhido trocam de lugar:
 * escolher leva o foco ao nome do talento (ou ao botão da seção, que se fecha com o espaço completo),
 * e o "Trocar de talento" o leva ao marcado na lista.
 */
export function ImprovementSlot({ slot, pendingTarget, actions }: ImprovementSlotProps) {
  // Sem atributo marcado, o incremento guarda só "atributos": se é o +2 ou o +1 em dois, diz a tela.
  const [shownMode, setShownMode] = useState<AsiMode | null>(null)
  const [browsing, setBrowsing] = useState(false)
  const [moved, setMoved] = useState(false)
  // O que ficou em cada modo ao trocar de modo: voltar a ele devolve o escolhido. As setas do seletor
  // marcam o vizinho (WAI-ARIA), e passar por um modo não apaga o que estava no outro.
  const left = useRef<Partial<Record<AsiMode, AsiChoice>>>({})
  const mode = slot.savedMode ?? (slot.defaultMode === null ? null : shownMode === 'split' ? 'split' : slot.defaultMode)
  const part = getModePart(slot, mode)
  const owner = slot.owner
  const target = pendingTarget && isPartPending(part)
  const chosenFeat = slot.feat.chosen

  function pickMode(value: string) {
    const next = MODES.find(item => item.value === value)?.value
    if (!next || owner.kind !== 'class') return
    setShownMode(next)
    if (next === mode) return
    if (slot.choice && slot.savedMode && getModePart(slot, slot.savedMode).counter.chosen > 0) left.current[slot.savedMode] = slot.choice
    const back = left.current[next]
    delete left.current[next]
    if (back) actions.setChoice(owner, back)
    else if (next === 'feat') actions.setChoice(owner, { kind: 'feat', featId: '' })
    // O incremento sem atributo continua o mesmo na ficha: só a tela muda de "+2" para "+1 em dois".
    else if (!(slot.savedMode === null && slot.defaultMode !== null)) actions.setChoice(owner, { kind: 'asi', abilities: [] })
  }

  function pickAbility(picked: 'plus2' | 'split', ability: AbilityScore) {
    if (owner.kind !== 'class' || !slot.asi) return
    const items = slot.asi[picked].picks.items
    if (picked === 'plus2') {
      if (!items.find(item => item.value === ability)?.checked) actions.setChoice(owner, { kind: 'asi', abilities: [ability, ability] })
      return
    }
    const next = toggleChoice(items.filter(item => item.checked).map(item => item.value), ability, 2)
    if (next) actions.setChoice(owner, { kind: 'asi', abilities: next })
  }

  function pickFeat(featId: string) {
    setBrowsing(false)
    setMoved(true)
    if (featId === chosenFeat?.id) return
    const options = getFeat(featId)?.abilityIncrease ?? []
    // O +1 de um atributo só não é escolha: vem com o talento.
    const single = options.length === 1 ? options[0] : undefined
    if (owner.kind === 'race') actions.setRaceFeat(featId, single)
    else actions.setChoice(owner, single ? { kind: 'feat', featId, abilities: [single] } : { kind: 'feat', featId })
  }

  function pickIncrease(ability: AbilityScore) {
    if (!chosenFeat || chosenFeat.increase?.items.find(item => item.value === ability)?.checked) return
    if (owner.kind === 'race') actions.setRaceFeatIncrease(ability)
    else actions.setChoice(owner, { kind: 'feat', featId: chosenFeat.id, abilities: [ability] })
  }

  function pickChoice(choice: FeatSubChoiceView, value: string) {
    const patch = choice.patch(value)
    if (patch && chosenFeat) actions.patchFeat(chosenFeat.id, patch)
  }

  return (
    <CollapsibleChoice
      title={slot.title}
      meta={slot.meta}
      headingLevel={4}
      counter={part.counter}
      needsChange={part.needsChange}
      summary={part.summary}
      pendingTarget={target}
      pendingInside
    >
      <div className="grid gap-4">
        {slot.asi && (
          <div data-pending-target={target && mode === null ? '' : undefined}>
            <SegmentedControl<string> label="O que o incremento dá" options={MODES} value={mode ?? ''} onValueChange={pickMode} />
          </div>
        )}
        {slot.asi && (mode === 'plus2' || mode === 'split') && (
          <AbilityPicks picks={slot.asi[mode].picks} pendingTarget={target} onToggle={ability => pickAbility(mode, ability)} />
        )}
        {mode === 'feat' && (
          <FeatChoice
            part={slot.feat}
            browsing={browsing}
            moved={moved}
            pendingTarget={target}
            onBrowse={() => {
              setBrowsing(true)
              setMoved(true)
            }}
            onPick={pickFeat}
            onIncrease={pickIncrease}
            onChoice={pickChoice}
          />
        )}
      </div>
    </CollapsibleChoice>
  )
}
