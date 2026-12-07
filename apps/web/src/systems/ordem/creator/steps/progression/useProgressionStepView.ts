import { useMemo } from 'react'
import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getRequiredPowerSlots } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getOrdemClass } from '@rpg/rules/systems/ordem/utils/classUtils'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { POWER_SLOT_NEX, TRILHA_FEATURE_NEX, VERSATILITY_NEX, hasTrilha, hasVersatility } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import { getTrilha } from '@rpg/rules/systems/ordem/utils/trilhaUtils'
import { useOrdemStore } from '../../../stores/characterStore'
import { powerSlotView, type PowerSlotView } from './powerView'
import { getTrilhaView, type TrilhaView } from './trilhaView'
import { getVersatilityView, type VersatilityView } from './versatilityView'

/** Falta a classe, ou a ficha guarda uma que o app não conhece: a etapa diz isso, com o botão até lá. */
export interface MissingClass {
  title: string
  button: string
}

export interface ProgressionStepView {
  missing: MissingClass | null
  /** O nome da classe, para o título de cada espaço ("Poder de Combatente"). */
  className: string
  /** Abaixo do NEX 10%, ainda não há o que escolher: a frase do quando. */
  early: string | null
  trilha: TrilhaView | null
  /** Os espaços de poder que o NEX alcança, do NEX 15% em diante. */
  slots: PowerSlotView[]
  versatility: VersatilityView | null
  /** O que fica guardado acima do NEX da ficha (o NEX baixou), para nada sumir em silêncio. */
  dormant: string | null
  /** A primeira escolha que o motor cobra, na ordem das pendências dele: o "Resolver agora" vai a ela. */
  firstPending: string | null
}

/** "a trilha Graduado (NEX 10%)": o que a ficha guarda e o NEX dela ainda não alcança, na ordem do NEX. */
function describeDormant(draft: OrdemCharacterDraft): string | null {
  const parts: { nex: number; text: string }[] = []
  const firstNex = TRILHA_FEATURE_NEX[0]
  if (!hasTrilha(draft.nex) && draft.trilha) {
    parts.push({ nex: firstNex, text: `a trilha ${getTrilha(draft.trilha)?.name ?? draft.trilha} (NEX ${firstNex}%)` })
  }
  const reached = getRequiredPowerSlots(draft.nex)
  draft.powerChoices.forEach((id, index) => {
    const nex = POWER_SLOT_NEX[index]
    if (id && index >= reached && nex !== undefined) parts.push({ nex, text: `${getPower(id)?.name ?? id} (NEX ${nex}%)` })
  })
  const versatility = draft.versatilityChoice
  if (!hasVersatility(draft.nex) && versatility) {
    const what = versatility.kind === 'power'
      ? getPower(versatility.powerId)?.name ?? versatility.powerId
      : `a trilha ${getTrilha(versatility.trilhaId)?.name ?? versatility.trilhaId}`
    parts.push({ nex: VERSATILITY_NEX, text: `a Versatilidade com ${what} (NEX ${VERSATILITY_NEX}%)` })
  }
  if (parts.length === 0) return null
  const texts = parts.sort((a, b) => a.nex - b.nex).map(part => part.text)
  return `Acima do seu NEX, fica guardado e volta quando ele chegar lá: ${joinPt(texts)}.`
}

/**
 * A primeira escolha que falta, na ordem das pendências do motor (`progressionPending`): a trilha,
 * os espaços vazios, o poder que não vale, a Versatilidade e, por último, os elementos.
 */
function findFirstPending(trilha: TrilhaView | null, slots: PowerSlotView[], versatility: VersatilityView | null): string | null {
  if (trilha?.pending) return 'trilha'
  const slotWith = (kind: PowerSlotView['pending']) => slots.find(slot => slot.pending === kind)?.key
  const picks = slotWith('pick') ?? slotWith('issue')
  if (picks) return picks
  if (versatility?.pending === 'pick' || versatility?.pending === 'issue') return 'versatility'
  return slotWith('element') ?? (versatility?.pending === 'element' ? 'versatility' : null)
}

/**
 * A etapa Trilha e poderes do criador novo: a trilha do NEX 10%, um espaço por poder de classe que o
 * NEX alcança e a Versatilidade do NEX 50%, com o elemento dos poderes que o pedem. As outras escolhas
 * que esses poderes abrem (o Transcender, as perícias do Treinamento) moram nas etapas donas delas.
 */
export function getProgressionStepView(draft: OrdemCharacterDraft, help: boolean): ProgressionStepView {
  const cls = draft.class ? getOrdemClass(draft.class) : undefined
  const dormant = describeDormant(draft)
  if (!cls) {
    const missing = draft.class
      ? { title: `Falta trocar a classe desconhecida (${draft.class}).`, button: 'Trocar a classe' }
      : { title: 'Falta escolher a classe.', button: 'Escolher a classe' }
    return { missing, className: '', early: null, trilha: null, slots: [], versatility: null, dormant, firstPending: null }
  }
  const early = hasTrilha(draft.nex)
    ? null
    : `No NEX ${draft.nex}%, ainda não há o que escolher aqui: a trilha chega no NEX ${TRILHA_FEATURE_NEX[0]}%, e o 1º poder de classe, no NEX ${POWER_SLOT_NEX[0]}%.`
  const trilha = hasTrilha(draft.nex) ? getTrilhaView(draft, cls, help) : null
  const slots = Array.from({ length: getRequiredPowerSlots(draft.nex) }, (_, index) => powerSlotView(draft, cls, index, help))
  const versatility = hasVersatility(draft.nex) ? getVersatilityView(draft, cls, help) : null
  return {
    missing: null,
    className: cls.name,
    early,
    trilha,
    slots,
    versatility,
    dormant,
    firstPending: findFirstPending(trilha, slots, versatility),
  }
}

export function useProgressionStepView(help: boolean): ProgressionStepView {
  const draft = useOrdemStore(state => state.draft)
  return useMemo(() => getProgressionStepView(draft, help), [draft, help])
}
