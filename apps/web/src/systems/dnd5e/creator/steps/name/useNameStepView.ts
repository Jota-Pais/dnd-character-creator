import { useMemo } from 'react'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import { useCharacterStore } from '../../../stores/characterStore'

/** O nome mais longo que a etapa aceita (o mesmo do criador de hoje). */
export const NAME_MAX_LENGTH = 60

export interface NameStepView {
  name: string
  level: number
  /** O que mudar o nível apaga, por extenso ("as magias escolhidas"). Vazio, a troca não pergunta. */
  levelLosses: string[]
}

/** O diálogo de quem muda o nível com escolhas que dependem dele. */
export interface LevelChangeQuestion {
  title: string
  text: string
  confirmLabel: string
  cancelLabel: string
}

/**
 * O que o `setLevel` da store apaga e a pessoa veria sumir: as magias escolhidas, os aprimoramentos,
 * os pontos de vida rolados (no método de rolagem; no da média, eles não aparecem) e as classes
 * adicionadas, com as escolhas delas. O resto do que depende do nível (a subclasse, as escolhas por
 * nível) fica na ficha, e a etapa dona diz o que deixou de valer.
 */
export function getLevelLosses(draft: CharacterDraft): string[] {
  const out: string[] = []
  const { cantrips, spells } = draft.spellChoices
  if (cantrips.length + spells.length > 0) out.push('as magias escolhidas')
  if (draft.asiChoices.some(Boolean)) out.push('os aprimoramentos')
  if (draft.hpMethod === 'roll' && draft.hpRolls.length > 0) out.push('os pontos de vida rolados')
  const added = draft.additionalClasses.map(entry => getClass(entry.classId)?.name ?? entry.classId)
  if (added.length > 0) out.push(`${added.length === 1 ? 'a classe adicionada' : 'as classes adicionadas'} (${joinPt(added)})`)
  return out
}

export function getNameStepView(draft: CharacterDraft): NameStepView {
  return { name: draft.name, level: draft.level, levelLosses: getLevelLosses(draft) }
}

/** A pergunta antes de mudar o nível de `from` para `to`, com o que se perde. */
export function describeLevelChange(from: number, to: number, losses: readonly string[]): LevelChangeQuestion {
  return {
    title: `Mudar para o ${to}º nível?`,
    text: `Mudar o nível apaga o que depende dele: ${joinPt(losses)}.`,
    confirmLabel: 'Mudar o nível',
    cancelLabel: `Manter o ${from}º`,
  }
}

/** A vista da etapa Nome e nível, sobre o draft aberto. */
export function useNameStepView(): NameStepView {
  const draft = useCharacterStore(state => state.draft)
  return useMemo(() => getNameStepView(draft), [draft])
}
