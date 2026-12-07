import { useState } from 'react'
import type { VersatilityChoice } from '@rpg/rules/systems/ordem/types/character'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { getTrilha } from '@rpg/rules/systems/ordem/utils/trilhaUtils'
import { describeChoiceChange, type ChangeQuestion } from '../../../../../core/ui/creator/changeQuestion'
import { useOrdemStore } from '../../../stores/characterStore'
import { pickElement } from './elementChoice'
import { powerLosses, storedPowerId } from './powerView'
import type { ReadingView } from './reading'

/** A troca que espera o "sim" do diálogo. */
export interface AskedChange {
  question: ChangeQuestion
  apply: () => void
}

function powerName(powerId: string | null): string {
  return powerId ? getPower(powerId)?.name ?? powerId : ''
}

function versatilityName(choice: VersatilityChoice | null): string {
  if (!choice) return ''
  return choice.kind === 'power' ? powerName(choice.powerId) : getTrilha(choice.trilhaId)?.name ?? choice.trilhaId
}

function sameChoice(a: VersatilityChoice | null, b: VersatilityChoice): boolean {
  if (a?.kind === 'power' && b.kind === 'power') return a.powerId === b.powerId
  if (a?.kind === 'trilha' && b.kind === 'trilha') return a.trilhaId === b.trilhaId
  return false
}

/**
 * As gravações da etapa, pelos setters do store. O `setPowerChoice` e o `setVersatilityChoice` apagam
 * o elemento (ou as perícias) do poder de antes e, saindo de um Transcender, o poder paranormal dele:
 * com algo a perder, a troca pergunta antes. O `setTrilha` não apaga nada (os rituais extras da trilha
 * de antes ficam guardados), e a troca de trilha não pergunta. O elemento do poder não tem setter
 * próprio: vai pelo `updateDraft`, como o Treinamento em Perícia na etapa Perícias.
 */
export function useProgressionActions() {
  const setTrilha = useOrdemStore(state => state.setTrilha)
  const setPowerChoice = useOrdemStore(state => state.setPowerChoice)
  const setVersatilityChoice = useOrdemStore(state => state.setVersatilityChoice)
  const setParanormalPowerChoice = useOrdemStore(state => state.setParanormalPowerChoice)
  const updateDraft = useOrdemStore(state => state.updateDraft)
  const [asked, setAsked] = useState<AskedChange | null>(null)
  const [reading, setReading] = useState<ReadingView | null>(null)

  function change(from: string, to: string, losses: readonly string[], apply: () => void) {
    if (losses.length > 0) setAsked({ question: describeChoiceChange(from, to, losses), apply })
    else apply()
  }

  // Lidos na hora do toque, não no render: o que vale é a ficha de agora.
  const draftNow = () => useOrdemStore.getState().draft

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

    pickTrilha(trilhaId: string) {
      if (trilhaId !== draftNow().trilha) setTrilha(trilhaId)
    },

    pickPower(slot: number, powerId: string, then: () => void) {
      const draft = draftNow()
      const key = `slot-${slot}`
      const current = storedPowerId(draft, key)
      if (current === powerId) return then()
      change(powerName(current), powerName(powerId), powerLosses(draft, key, powerId), () => {
        setPowerChoice(slot, powerId)
        then()
      })
    },

    pickVersatility(next: VersatilityChoice, then: () => void) {
      const draft = draftNow()
      const previous = draft.versatilityChoice
      if (sameChoice(previous, next)) return then()
      const losses = powerLosses(draft, 'versatility', next.kind === 'power' ? next.powerId : null)
      change(versatilityName(previous), versatilityName(next), losses, () => {
        setVersatilityChoice(next)
        // O `setVersatilityChoice` guarda o poder paranormal do Transcender de antes: ele sai junto,
        // como no `setPowerChoice` dos espaços, para não voltar sozinho com outro Transcender.
        const leftTranscend = previous?.kind === 'power' && previous.powerId === 'transcend'
          && !(next.kind === 'power' && next.powerId === 'transcend')
        if (leftTranscend) setParanormalPowerChoice('versatility', null)
        then()
      })
    },

    /** O elemento de um poder (o Especialista e o Mestre em Elemento): um só, e a troca é tocar em outro. */
    pickParam(key: string, value: string) {
      const powerParams = draftNow().powerParams
      const next = pickElement(powerParams[key] ?? [], value)
      if (next) updateDraft({ powerParams: { ...powerParams, [key]: next } })
    },
  }
}
