import { useMemo } from 'react'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemRitualCircle } from '@rpg/rules/systems/ordem/types/ritual'
import { getRitualDtBonusFromTrilha } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getOrdemClass } from '@rpg/rules/systems/ordem/utils/classUtils'
import { getSheetAttributes } from '@rpg/rules/systems/ordem/utils/curseUtils'
import { getParanormalInstances, getParanormalPower, getSourceLabel } from '@rpg/rules/systems/ordem/utils/paranormalPowerUtils'
import { getPeLimit } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import { RITUAL_COST } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { firstSentence } from '../../../../../core/utils/firstSentence'
import { useOrdemStore } from '../../../stores/characterStore'
import { getFavoriteView, getGrantsView, type FavoriteView, type GrantsView } from './ritualExtras'
import { getRitualHolders } from './ritualHolders'
import { getBonusSections, getLearnSlots, getOccultistSlots, type RitualSlotView, type SlotContext } from './ritualSlots'
import { makeRitualNumbers } from './ritualText'

export interface RitualsStepView {
  title: string
  lead: string
  /** Com a Ajuda ligada: o custo por círculo e a DT, com os números do livro. */
  help: string[] | null
  occultist: { title: string; text: string; slots: RitualSlotView[] } | null
  grants: GrantsView | null
  learn: { text: string; slots: RitualSlotView[]; notes: string[] } | null
  bonus: { title: string; slots: RitualSlotView[] }[]
  favorite: FavoriteView | null
  /** O espaço que o "Resolver agora" procura: o primeiro do que o motor cobra, na ordem dele. */
  firstPending: string | null
}

const CIRCLES: OrdemRitualCircle[] = [1, 2, 3, 4]

/** O custo pela Tabela 5.2, com os números do motor: "1º círculo, 1 PE; 2º, 3 PE; …". */
export function describeCostTable(): string {
  return `Custo pela Tabela 5.2: ${CIRCLES.map((circle, index) => (index === 0 ? `${circle}º círculo, ${RITUAL_COST[circle]} PE` : `${circle}º, ${RITUAL_COST[circle]} PE`)).join('; ')}.`
}

/** A DT dos rituais da ficha, parcela a parcela (p. 121): a mesma conta do `getRitualDt`, sem o elemento. */
export function describeRitualDt(draft: OrdemCharacterDraft): { text: string; total: number } {
  const limit = getPeLimit(draft.nex)
  const presence = getSheetAttributes(draft).presence
  const trilha = getRitualDtBonusFromTrilha(draft)
  const total = 10 + limit + presence + trilha
  const extra = trilha > 0 ? ` + Rituais Eficientes (${trilha})` : ''
  return {
    text: `DT para resistir aos seus rituais (p. 121): 10 + limite de PE do NEX ${draft.nex}% (${limit}) + Presença (${presence})${extra} = ${total}. O ritual com teste mostra a DT dele, com o que muda por elemento.`,
    total,
  }
}

/** O que falta no Aprender Ritual e não é do ritual (o limite do Intelecto): se resolve em Poderes paranormais. */
function learnNotes(draft: OrdemCharacterDraft): string[] {
  return getParanormalInstances(draft)
    .filter(instance => instance.power?.id === 'learn-ritual')
    .flatMap(instance =>
      instance.problems
        .filter(problem => !instance.ritualProblems.includes(problem))
        .map(problem => `${getSourceLabel(instance.key)}: ${problem}. Isso se resolve em Poderes paranormais.`),
    )
}

/** A etapa Rituais, pronta para a tela: as seções por fonte, cada espaço com a lista e o estado. */
export function getRitualsStepView(draft: OrdemCharacterDraft, help: boolean): RitualsStepView {
  const ctx: SlotContext = { draft, numbers: makeRitualNumbers(draft), holders: getRitualHolders(draft), help }
  const occultistSlots = getOccultistSlots(ctx)
  const learnSlots = getLearnSlots(ctx)
  const bonus = getBonusSections(ctx)
  const ability = draft.class === 'occultist' ? getOrdemClass('occultist')?.classAbility : undefined
  const learnPower = getParanormalPower('learn-ritual')
  const slots = [...occultistSlots, ...learnSlots, ...bonus.flatMap(section => section.slots)]
  const grants = getGrantsView(ctx)
  const favorite = getFavoriteView(ctx)
  // Na ordem em que o motor diz o que falta: o Aprender Ritual sem ritual (0), os espaços bônus (1),
  // os do Ocultista (2), o elemento do ritual da trilha (3), o Ritual Predileto (4) e o que o motor
  // cobra da instância do Aprender Ritual em Poderes paranormais (5).
  const candidates = [
    ...slots.map(slot => ({ key: slot.key, pending: slot.pending, order: slot.pendingOrder })),
    ...(grants?.items ?? []).map(grant => ({ key: grant.key, pending: grant.pending, order: 3 })),
    ...(favorite ? [{ key: favorite.key, pending: favorite.pending, order: 4 }] : []),
  ]
  const first = candidates
    .map((candidate, index) => ({ candidate, index }))
    .filter(({ candidate }) => candidate.pending)
    .sort((a, b) => a.candidate.order - b.candidate.order || a.index - b.index)[0]
  return {
    title: slots.length > 0 ? 'Escolha os rituais' : 'Seus rituais',
    lead: 'Cada ritual mostra o círculo, o elemento e o custo em PE. “Ler” abre o texto inteiro, sem marcar nada.',
    help: help ? [describeCostTable(), describeRitualDt(draft).text] : null,
    occultist: ability && occultistSlots.length > 0
      ? { title: ability.name, text: firstSentence(ability.description), slots: occultistSlots }
      : null,
    grants,
    learn: learnSlots.length > 0
      ? { text: learnPower ? firstSentence(learnPower.description) : '', slots: learnSlots, notes: learnNotes(draft) }
      : null,
    bonus,
    favorite,
    firstPending: first?.candidate.key ?? null,
  }
}

export function useRitualsStepView(help: boolean): RitualsStepView {
  const draft = useOrdemStore(state => state.draft)
  // A folha do "Ler" e a pergunta da troca não mudam a ficha: a conta só se refaz com ela.
  return useMemo(() => getRitualsStepView(draft, help), [draft, help])
}
