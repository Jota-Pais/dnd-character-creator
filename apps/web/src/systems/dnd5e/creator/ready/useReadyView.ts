import { useMemo } from 'react'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { canPlayDraft } from '@rpg/rules/systems/dnd5e/utils/draftValidation'
import { useCharacterStore } from '../../stores/characterStore'
import { dnd5eSystem } from '../../index'

/** O que a Ficha pronta mostra (DESIGN.md, Ficha pronta). */
export interface ReadyView {
  /** O nome, que a Revisão cobrou antes de concluir. */
  name: string
  /** "Meio-Orc · Bárbaro · nível 1", a mesma linha da galeria e da Revisão. */
  summary: string
  /** O "Jogar": a mesma regra do botão da galeria (`canPlayDraft`). */
  canPlay: boolean
}

export function getReadyView(draft: CharacterDraft): ReadyView {
  return {
    name: draft.name.trim() || 'Sem nome',
    summary: dnd5eSystem.formatSummary(draft),
    canPlay: canPlayDraft(draft),
  }
}

/** A vista da Ficha pronta para a ficha aberta. */
export function useReadyView(): ReadyView {
  const draft = useCharacterStore(state => state.draft)
  return useMemo(() => getReadyView(draft), [draft])
}
