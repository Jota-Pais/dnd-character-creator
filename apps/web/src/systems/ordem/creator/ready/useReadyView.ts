import { useMemo } from 'react'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { useOrdemStore } from '../../stores/characterStore'
import { ordemSystem } from '../../index'

/** O que a Ficha pronta mostra (DESIGN.md, Ficha pronta). */
export interface ReadyView {
  /** O nome, que a Revisão cobrou antes de concluir. */
  name: string
  /** "Militar · Combatente · NEX 5%", a mesma linha da galeria e da Revisão. */
  summary: string
}

export function getReadyView(draft: OrdemCharacterDraft): ReadyView {
  return { name: draft.name.trim() || 'Sem nome', summary: ordemSystem.formatSummary(draft) }
}

/** A vista da Ficha pronta para a ficha aberta. */
export function useReadyView(): ReadyView {
  const draft = useOrdemStore(state => state.draft)
  return useMemo(() => getReadyView(draft), [draft])
}
