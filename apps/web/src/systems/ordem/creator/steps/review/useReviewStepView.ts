import { useMemo } from 'react'
import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getEffectivePeLimit } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getOrdemClass } from '@rpg/rules/systems/ordem/utils/classUtils'
import {
  CREATOR_STEP_LABELS,
  getCreatorPending,
  getCreatorSteps,
  type CreatorPending,
  type CreatorStep,
} from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { getCursedDerivedStats, getRitualPeLimit } from '@rpg/rules/systems/ordem/utils/curseUtils'
import { getModifiedDefenseBonus } from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { getOrigin } from '@rpg/rules/systems/ordem/utils/originUtils'
import { getSanityBreakdown } from '@rpg/rules/systems/ordem/utils/paranormalPowerUtils'
import { getDefenseReactions, type DefenseReaction } from '@rpg/rules/systems/ordem/utils/sheetEffects'
import type { PendingSummaryItem } from '../../../../../core/ui/creator/PendingSummary'
import { useOrdemStore } from '../../../stores/characterStore'
import { ordemSystem } from '../../../index'
import { STEP_ANSWERS } from './reviewSections'

/** Uma seção da Revisão: a etapa, o resumo e o que falta nela, com "Alterar". */
export interface ReviewSectionView {
  step: CreatorStep
  title: string
  /** O que vai no resumo: as linhas do escolhido, ou a linha curta da seção longa. */
  summary: string[]
  /** O resto da seção longa, no "ver mais", fechado; vazio na seção curta. */
  more: string[]
  moreLabel: string
  /** "Falta: escolher a classe."; null sem pendência. */
  missing: string | null
  /** O que não trava (a sobrecarga, a proteção sem proficiência), embaixo do resumo. */
  notes: string[]
}

/** Um número do topo; null enquanto falta o que ele precisa ("—"). */
export interface ReviewStat {
  label: string
  value: string | null
}

export interface ReviewNumbersView {
  name: string
  /** Sem nome: o lugar dele fica marcado ("Sem nome ainda"). */
  unnamed: boolean
  /** "Acadêmico · Combatente · NEX 5%", a mesma linha da galeria. */
  line: string
  stats: ReviewStat[]
  /** Algum número com "—": a nota embaixo da grade diz por quê. */
  incomplete: boolean
}

export interface ReviewStepView {
  /** Tudo o que falta na ficha, na ordem das etapas. */
  pending: PendingSummaryItem<CreatorStep>[]
  numbers: ReviewNumbersView
  sections: ReviewSectionView[]
  /** A Ajuda ligada: as contas que o motor dá para os números; null desligada. */
  help: string[] | null
}

/** A seção longa vem fechada: mais de 3 linhas, ou mais de 160 letras. */
const LONG_LINES = 3
const LONG_CHARS = 160

/**
 * As etapas cujas escolhas entram na conta dos números no motor (`getCursedDerivedStats`): com
 * pendência numa delas, o número fica em "—", porque sairia de um valor que ninguém escolheu (os
 * atributos em 1, a ficha sem origem) ou mudaria com a escolha que falta. O PV, o PE e a Defesa somam
 * os atributos, a origem, a trilha e os poderes (a Casca Grossa, o Transcender e o poder paranormal
 * dele) e o equipamento (a proteção, a sobrecarga, as maldições); a Sanidade, só a classe, a origem
 * (o Cultista Arrependido) e os Transcender.
 */
const BODY_STEPS: readonly CreatorStep[] = ['class', 'attributes', 'origin', 'progression', 'paranormal', 'equipment']
const SANITY_STEPS: readonly CreatorStep[] = ['class', 'origin', 'progression']

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

function getPendingItems(all: readonly CreatorPending[]): PendingSummaryItem<CreatorStep>[] {
  return all.map(item => ({ step: item.step, stepName: CREATOR_STEP_LABELS[item.step], text: lowerFirst(item.text) }))
}

function getSections(draft: OrdemCharacterDraft, all: readonly CreatorPending[]): ReviewSectionView[] {
  return getCreatorSteps(draft, all)
    .filter((step): step is Exclude<CreatorStep, 'review'> => step !== 'review')
    .map(step => {
      const { lines, brief, moreLabel = '', notes } = STEP_ANSWERS[step](draft)
      const long = lines.length > LONG_LINES || lines.join('').length > LONG_CHARS
      const missing = all.filter(item => item.step === step).map(item => lowerFirst(item.text))
      const shown = !long ? lines : brief ? [brief] : lines.slice(0, 1)
      return {
        step,
        title: CREATOR_STEP_LABELS[step],
        summary: shown.length === 0 && missing.length === 0 ? ['Nada escolhido ainda.'] : shown,
        more: !long ? [] : brief ? lines : lines.slice(1),
        moreLabel,
        missing: missing.length > 0 ? `Falta: ${missing.join('; ')}.` : null,
        notes,
      }
    })
}

/** Os números que já saem: cada um só com as etapas dele completas (e com a classe, que dá a conta). */
interface Shown {
  hp: number | null
  pe: number | null
  sanity: number | null
  defense: number | null
}

function getShown(draft: OrdemCharacterDraft, all: readonly CreatorPending[]): Shown {
  const cls = draft.class ? getOrdemClass(draft.class) : undefined
  if (!cls) return { hp: null, pe: null, sanity: null, defense: null }
  const complete = (steps: readonly CreatorStep[]) => steps.every(step => !all.some(item => item.step === step))
  const stats = getCursedDerivedStats(draft, cls, getModifiedDefenseBonus(draft))
  const body = complete(BODY_STEPS)
  return {
    hp: body ? stats.hp : null,
    pe: body ? stats.pe : null,
    sanity: complete(SANITY_STEPS) ? stats.sanity : null,
    defense: body ? stats.defense : null,
  }
}

function getNumbers(draft: OrdemCharacterDraft, shown: Shown): ReviewNumbersView {
  const value = (n: number | null) => (n === null ? null : String(n))
  const stats: ReviewStat[] = [
    { label: 'PV', value: value(shown.hp) },
    { label: 'PE', value: value(shown.pe) },
    { label: 'Sanidade', value: value(shown.sanity) },
    { label: 'Defesa', value: value(shown.defense) },
  ]
  const name = draft.name.trim()
  return {
    name: name || 'Sem nome ainda',
    unnamed: !name,
    line: ordemSystem.formatSummary(draft),
    stats,
    incomplete: stats.some(stat => stat.value === null),
  }
}

const includedIn = (reaction: DefenseReaction) =>
  reaction.included.length > 0 ? `, já com ${joinPt(reaction.included.map(item => `+${item.value} de ${item.source}`))}` : ''

/**
 * A Ajuda da Revisão não tem o que sugerir: ela traz as contas que o motor dá para os números, cada
 * uma com o número dela já à vista. O limite de PE por turno (com o dos rituais, quando a Presença
 * Poderosa o muda), o que a Sanidade perde (os Transcender e o Cultista Arrependido) e as reações de
 * defesa (p. 88). O motor não abre a conta do PV, do PE nem da Defesa: a Ajuda não a refaz.
 */
function getHelp(draft: OrdemCharacterDraft, shown: Shown): string[] {
  const cls = draft.class ? getOrdemClass(draft.class) : undefined
  const lines: string[] = []
  if (shown.pe !== null) {
    const limit = getEffectivePeLimit(draft)
    const ritual = getRitualPeLimit(draft)
    lines.push(`Limite de PE por turno: ${limit}${ritual !== limit ? `; ao conjurar rituais, ${ritual} (Presença Poderosa)` : ''}.`)
  }
  if (cls && shown.sanity !== null) {
    const breakdown = getSanityBreakdown(draft, cls)
    const parts: string[] = []
    if (breakdown.transcendPenalty > 0) {
      const which = breakdown.transcendCount === 1 ? 'desse NEX' : 'desses NEX'
      parts.push(`Transcender ×${breakdown.transcendCount}, −${breakdown.transcendPenalty} (sem o ganho de Sanidade ${which})`)
    }
    if (breakdown.cultistPenalty > 0) {
      const power = draft.origin ? getOrigin(draft.origin)?.power.name : undefined
      parts.push(`${power ?? 'a origem'}, −${breakdown.cultistPenalty} (metade da Sanidade inicial da classe)`)
    }
    if (parts.length > 0) lines.push(`A Sanidade já vem com −${breakdown.total}: ${joinPt(parts)}.`)
  }
  if (shown.defense !== null) {
    const { dodge, block } = getDefenseReactions(draft, shown.defense)
    const parts = [
      dodge && `esquivando, Defesa ${dodge.total} (Reflexos${includedIn(dodge)})`,
      block && `bloqueando, RD ${block.total} contra um ataque corpo a corpo (Fortitude${includedIn(block)})`,
    ].filter((part): part is string => Boolean(part))
    if (parts.length > 0) {
      lines.push(`Reações de defesa (p. 88), uma por rodada, declarada antes da rolagem do atacante: ${joinPt(parts)}.`)
    }
  }
  if (lines.length > 0) return lines
  return [
    cls
      ? 'Com os números completos, a Ajuda mostra aqui o limite de PE por turno, o que a Sanidade perde e as reações de defesa.'
      : 'Com a classe escolhida, a Ajuda mostra aqui o limite de PE por turno, o que a Sanidade perde e as reações de defesa.',
  ]
}

/** A vista da Revisão, sem React: o que falta, os números, as respostas de cada etapa e a Ajuda. */
export function getReviewStepView(draft: OrdemCharacterDraft, help: boolean): ReviewStepView {
  const all = getCreatorPending(draft)
  const shown = getShown(draft, all)
  return {
    pending: getPendingItems(all),
    numbers: getNumbers(draft, shown),
    sections: getSections(draft, all),
    help: help ? getHelp(draft, shown) : null,
  }
}

/** A vista da Revisão para a ficha aberta, refeita só quando a ficha ou a Ajuda muda. */
export function useReviewStepView(help: boolean): ReviewStepView {
  const draft = useOrdemStore(state => state.draft)
  return useMemo(() => getReviewStepView(draft, help), [draft, help])
}
