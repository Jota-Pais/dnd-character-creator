import { useMemo } from 'react'
import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft, ParanormalSourceKey } from '@rpg/rules/systems/ordem/types/character'
import { getRequiredPowerSlots } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { ORIGINS } from '@rpg/rules/systems/ordem/utils/originUtils'
import {
  PARANORMAL_SOURCE_ORDER,
  getActiveParanormalSources,
  getParanormalInstances,
  getParanormalPower,
  getSourceAcquisitionNex,
} from '@rpg/rules/systems/ordem/utils/paranormalPowerUtils'
import { VERSATILITY_NEX } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import { useOrdemStore } from '../../../stores/characterStore'
import { affinityView, type AffinityView } from './affinityView'
import { sourceView, type SourceView } from './sourceView'

/** Uma seção da etapa, na ordem do NEX: uma fonte de poder ou a afinidade, que chega no NEX 50%. */
export type ParanormalSection = { kind: 'source'; view: SourceView } | { kind: 'affinity'; view: AffinityView }

export interface ParanormalStepView {
  title: string
  lead: string
  sections: ParanormalSection[]
  /** Sem fonte nem afinidade: a etapa só aparece assim com a ficha mexida, e a nota diz de onde vem um poder. */
  empty: string | null
  /** O que fica guardado sem valer agora (acima do NEX, sem o Transcender, de outra origem). */
  dormant: string | null
  /** O primeiro item que falta, na ordem das pendências do motor: a afinidade vem primeiro. */
  firstPending: ParanormalSourceKey | 'affinity' | null
}

function describeLead(draft: OrdemCharacterDraft, sources: readonly SourceView[]): string {
  const parts: string[] = []
  const transcends = sources.some(source => source.key !== 'origin')
  const origin = sources.some(source => source.key === 'origin')
  if (origin || transcends) {
    parts.push(origin && transcends
      ? 'A origem e cada Transcender dão um poder paranormal.'
      : origin ? 'A origem dá um poder paranormal.' : 'Cada Transcender dá um poder paranormal.')
    parts.push('Um pré-requisito como "Morte 2" pede dois poderes de Morte escolhidos antes.')
  }
  if (draft.nex >= VERSATILITY_NEX) parts.push('No NEX 50%, você escolhe o elemento de afinidade.')
  return parts.join(' ')
}

/** As origens que dão poder paranormal (no livro, só o Cultista Arrependido). */
function grantingOrigins(): string {
  return joinPt(ORIGINS.filter(o => o.power.effects?.grantsParanormalPower).map(o => o.name))
}

/** O nome do poder guardado numa fonte que não vale agora, com onde ele fica. */
function storedName(draft: OrdemCharacterDraft, key: ParanormalSourceKey): string | null {
  const choice = draft.paranormalPowerChoices[key]
  if (!choice) return null
  const name = getParanormalPower(choice.powerId)?.name ?? choice.powerId
  return key === 'origin' ? `${name} (origem)` : `${name} (NEX ${getSourceAcquisitionNex(key)}%)`
}

/**
 * Nada some em silêncio: o poder paranormal guardado numa fonte que não vale agora continua no
 * draft (o motor o deixa dormente) e volta com ela. Acima do NEX; num espaço que já não é o
 * Transcender (a ficha que veio de fora); ou da origem, que já não dá poder paranormal.
 */
function describeDormant(draft: OrdemCharacterDraft): string | null {
  const active = new Set(getActiveParanormalSources(draft))
  const required = getRequiredPowerSlots(draft.nex)
  const above: string[] = []
  const notTranscend: string[] = []
  const origin: string[] = []
  for (const key of PARANORMAL_SOURCE_ORDER) {
    const name = active.has(key) ? null : storedName(draft, key)
    if (!name) continue
    if (key === 'origin') origin.push(name)
    else if (key === 'versatility' ? draft.nex < VERSATILITY_NEX : Number(key.slice('slot-'.length)) >= required) above.push(name)
    else notTranscend.push(name)
  }
  const granting = grantingOrigins()
  const parts = [
    above.length > 0 ? `Acima do seu NEX, fica guardado e volta quando ele chegar lá: ${joinPt(above)}.` : null,
    notTranscend.length > 0 ? `Fica guardado e volta com o Transcender no lugar dele: ${joinPt(notTranscend)}.` : null,
    origin.length > 0 && granting ? `Fica guardado e volta com a origem ${granting}: ${joinPt(origin)}.` : null,
  ]
  const text = parts.filter(Boolean).join(' ')
  return text || null
}

/**
 * O que a etapa Poderes paranormais mostra: uma seção por fonte de poder (`getParanormalInstances`,
 * na ordem em que o agente as ganha) e a afinidade do NEX 50%, antes do primeiro Transcender que
 * pode ativá-la.
 */
export function getParanormalStepView(draft: OrdemCharacterDraft, help: boolean): ParanormalStepView {
  const instances = getParanormalInstances(draft)
  const sources = instances.map((_, index) => sourceView(draft, instances, index, help))
  const affinity = draft.nex >= VERSATILITY_NEX ? affinityView(draft, instances, help) : null

  const sections: ParanormalSection[] = []
  let affinityPlaced = !affinity
  for (const source of sources) {
    if (!affinityPlaced && affinity && source.nex >= VERSATILITY_NEX) {
      sections.push({ kind: 'affinity', view: affinity })
      affinityPlaced = true
    }
    sections.push({ kind: 'source', view: source })
  }
  if (!affinityPlaced && affinity) sections.push({ kind: 'affinity', view: affinity })

  return {
    // Só a afinidade (o agente do NEX 50% sem Transcender): a etapa pede só ela.
    title: sources.length === 0 && affinity ? 'Escolha a afinidade' : 'Escolha os poderes paranormais',
    lead: describeLead(draft, sources),
    sections,
    empty: sections.length === 0
      ? `Nenhum poder paranormal para escolher: ele vem do Transcender, na etapa Trilha e poderes, ou da origem ${grantingOrigins()}.`
      : null,
    dormant: describeDormant(draft),
    firstPending: affinity?.pending ? 'affinity' : sources.find(source => source.pending !== null)?.key ?? null,
  }
}

/** O view da etapa com a ficha do store. */
export function useParanormalStepView(help: boolean): ParanormalStepView {
  const draft = useOrdemStore(state => state.draft)
  return useMemo(() => getParanormalStepView(draft, help), [draft, help])
}
