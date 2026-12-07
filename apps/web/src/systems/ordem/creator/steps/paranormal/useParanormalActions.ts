import { useState } from 'react'
import type { ParanormalSourceKey } from '@rpg/rules/systems/ordem/types/character'
import { getParanormalPower, isParanormalElement } from '@rpg/rules/systems/ordem/utils/paranormalPowerUtils'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { describeChoiceChange } from '../../../../../core/ui/creator/changeQuestion'
import { useOrdemStore } from '../../../stores/characterStore'
import { pickElement } from '../progression/elementChoice'
import type { ReadingView } from '../progression/reading'
import type { AskedChange } from '../progression/useProgressionActions'
import { targetLosses } from './expansionView'
import { sourceLosses } from './sourceView'

const paranormalName = (powerId: string | undefined) => (powerId ? getParanormalPower(powerId)?.name ?? powerId : '')
const classPowerName = (powerId: string | undefined) => (powerId ? getPower(powerId)?.name ?? powerId : '')

/**
 * As gravações da etapa, pelos setters do store. O `setParanormalPowerChoice` grava só o poder novo
 * e apaga o que se escolheu dentro do de antes (o elemento, o ritual, o poder de outra classe): com
 * algo a perder, a troca pergunta antes. O poder de outra classe vai pelo `setParanormalSubChoice`,
 * que junta à escolha, e a troca dele apaga o elemento do de antes (pergunta também).
 */
export function useParanormalActions() {
  const setParanormalPowerChoice = useOrdemStore(state => state.setParanormalPowerChoice)
  const setParanormalSubChoice = useOrdemStore(state => state.setParanormalSubChoice)
  const setAffinityElement = useOrdemStore(state => state.setAffinityElement)
  const [asked, setAsked] = useState<AskedChange | null>(null)
  const [reading, setReading] = useState<ReadingView | null>(null)

  function change(from: string, to: string, losses: readonly string[], apply: () => void) {
    if (losses.length > 0) setAsked({ question: describeChoiceChange(from, to, losses), apply })
    else apply()
  }

  // Lida na hora do toque, não no render: o que vale é a ficha de agora.
  const choiceNow = (key: ParanormalSourceKey) => useOrdemStore.getState().draft.paranormalPowerChoices[key]

  return {
    asked,
    reading,
    read: (view: ReadingView | null) => setReading(view),
    closeReading: () => setReading(null),
    confirm: () => {
      asked?.apply()
      setAsked(null)
    },
    cancel: () => setAsked(null),

    pickPower(key: ParanormalSourceKey, powerId: string, then: () => void) {
      const choice = choiceNow(key)
      if (choice?.powerId === powerId) return then()
      change(paranormalName(choice?.powerId), paranormalName(powerId), sourceLosses(choice, powerId), () => {
        setParanormalPowerChoice(key, powerId)
        then()
      })
    },

    /** O elemento do Resistir a Elemento: um só, e a troca é tocar em outro. */
    pickResist(key: ParanormalSourceKey, value: string) {
      const current = choiceNow(key)?.element
      const next = pickElement(current ? [current] : [], value)
      if (next && isParanormalElement(next[0])) setParanormalSubChoice(key, { element: next[0] })
    },

    pickTarget(key: ParanormalSourceKey, powerId: string, then: () => void) {
      const choice = choiceNow(key)
      if (!choice) return
      if (choice.classPowerId === powerId) return then()
      change(classPowerName(choice.classPowerId), classPowerName(powerId), targetLosses(choice, powerId), () => {
        setParanormalSubChoice(key, { classPowerId: powerId, classPowerParams: undefined })
        then()
      })
    },

    /** O elemento do poder de outra classe (o Especialista em Elemento): um só, e a troca é tocar em outro. */
    pickTargetParam(key: ParanormalSourceKey, value: string) {
      const next = pickElement(choiceNow(key)?.classPowerParams ?? [], value)
      if (next) setParanormalSubChoice(key, { classPowerParams: next })
    },

    pickAffinity(value: string) {
      if (isParanormalElement(value) && value !== useOrdemStore.getState().draft.affinityElement) setAffinityElement(value)
    },
  }
}
