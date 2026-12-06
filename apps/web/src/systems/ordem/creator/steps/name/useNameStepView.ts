import { useMemo } from 'react'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { NEX_STEPS } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import { useOrdemStore } from '../../../stores/characterStore'

export interface NameStepView {
  name: string
  /** O degrau do NEX na tabela (`NEX_STEPS`): o "−" e o "+" andam de degrau em degrau, do 0% ao 99%. */
  nexStep: number
}

/** O degrau do NEX: o dele na tabela ou, fora dela (uma ficha de fora), o de baixo mais perto. */
export function getNexStep(nex: number): number {
  const index = NEX_STEPS.findLastIndex(step => step <= nex)
  return Math.max(0, index)
}

/** O NEX de um degrau. */
export function nexAtStep(step: number): number {
  return NEX_STEPS[step]
}

/** O degrau como a tela o mostra e diz: "35%". */
export function formatNexStep(step: number): string {
  return `${nexAtStep(step)}%`
}

/** O último degrau, o NEX 99%. */
export const LAST_NEX_STEP = NEX_STEPS.length - 1

export function getNameStepView(draft: OrdemCharacterDraft): NameStepView {
  return { name: draft.name, nexStep: getNexStep(draft.nex) }
}

/** A vista da etapa Nome e NEX, sobre o draft aberto. */
export function useNameStepView(): NameStepView {
  const draft = useOrdemStore(state => state.draft)
  return useMemo(() => getNameStepView(draft), [draft])
}
