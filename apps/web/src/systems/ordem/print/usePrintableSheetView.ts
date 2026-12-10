import { useMemo } from 'react'
import type { OrdemAttributes, OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemClass } from '@rpg/rules/systems/ordem/types/class'
import type { OrdemEquipment } from '@rpg/rules/systems/ordem/types/equipment'
import type { Origin } from '@rpg/rules/systems/ordem/types/origin'
import type { ParanormalElement } from '@rpg/rules/systems/ordem/types/ritual'
import type { Trilha } from '@rpg/rules/systems/ordem/types/trilha'
import type { DerivedStats } from '@rpg/rules/systems/ordem/utils/characterUtils'
import {
  getConditionalDamageResistances, getMentalParanormalDamageResistance, getOriginMentalDamageResistance, getParanormalResistanceBonus,
} from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getOrdemClass } from '@rpg/rules/systems/ordem/utils/classUtils'
import { getCurseResistances, getCursedDerivedStats, getSheetAttributes } from '@rpg/rules/systems/ordem/utils/curseUtils'
import {
  getEquipmentByInstance, getEquipmentDamageResistances, getLoadState, getModifiedDefenseBonus, type LoadState,
} from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { getOrigin } from '@rpg/rules/systems/ordem/utils/originUtils'
import { getParanormalEffects } from '@rpg/rules/systems/ordem/utils/paranormalPowerUtils'
import { ELEMENT_NAMES } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { getDefenseReactions, isBlockCondition, type DefenseReaction } from '@rpg/rules/systems/ordem/utils/sheetEffects'
import { getTrilha } from '@rpg/rules/systems/ordem/utils/trilhaUtils'
import { useOrdemStore } from '../stores/characterStore'

/** Uma resistência com a fonte ("balístico 2", da Proteção Pesada). */
export interface SourcedResistance {
  label: string
  value: number
  source: string
}

/** A resistência que só vale numa situação (Inquebrável "enquanto machucado"), já com o valor do Vigor resolvido. */
export interface ConditionalResistance {
  name: string
  value: number
  condition: string
}

/**
 * As resistências da ficha, de cada fonte: a página 1 as resume numa linha, e a página 2 as lista,
 * cada uma com a fonte. Fontes diferentes se acumulam (ver `getOriginMentalDamageResistance`).
 */
export interface SheetResistances {
  /** Do equipamento: a Proteção Pesada, o Traje Hazmat, a Cinética numa proteção. */
  equipment: SourcedResistance[]
  /** Das maldições: a elemental e a mental (Escudo Mental). */
  curses: SourcedResistance[]
  /** Do Resistir a Elemento, por elemento (10, ou 20 com a afinidade). */
  elements: [ParanormalElement, number][]
  /** Inabalável: dano mental e paranormal. */
  mentalParanormal: number
  /** Eu Já Sabia: dano mental, pelo Intelecto. */
  originMental: number
  /** As da trilha que dependem da situação. A do bloqueio (Casca Grossa) fica de fora: já está no bloqueio. */
  conditional: ConditionalResistance[]
  /** Mente Sã: o bônus no teste de resistência paranormal. */
  paranormalTest: number
  /** Precognição: o bônus nos testes de resistência. */
  resistanceTests: number
  /** O resumo da página 1 ("balístico 2, Sangue 10"); vazio, a linha fica para o lápis. */
  summary: string
  /** Há o que listar na seção Resistências da página 2. */
  any: boolean
}

/** Uma unidade de equipamento ("faca#2" é a segunda faca), com as modificações e maldições dela no draft. */
export interface EquipmentUnit {
  uid: string
  item: OrdemEquipment
}

/** O que mais de uma seção da ficha impressa usa, contado uma vez só. */
export interface PrintableSheetView {
  draft: OrdemCharacterDraft
  cls: OrdemClass
  origin?: Origin
  trilha?: Trilha
  /** Os atributos da ficha: os efetivos e os bônus das maldições. */
  attributes: OrdemAttributes
  /** PV, PE, Sanidade e Defesa, com as maldições e o equipamento. */
  stats: DerivedStats
  /** A carga: o deslocamento e a Defesa da página 1 e o inventário. */
  load: LoadState
  /** Esquiva e bloqueio prontos (p. 88): a linha da reação e as resistências que o bloqueio já soma. */
  defenseReactions: { dodge?: DefenseReaction; block?: DefenseReaction }
  resistances: SheetResistances
  /** As unidades do equipamento: as maldições, nas habilidades, e o inventário. */
  equipmentUnits: EquipmentUnit[]
}

/**
 * A vista da ficha impressa do Ordem, sem React. Sem classe, não há ficha para imprimir: a Ficha de
 * Agente começa pelos números que a classe dá.
 */
export function getPrintableSheetView(draft: OrdemCharacterDraft): PrintableSheetView | null {
  const cls = draft.class ? getOrdemClass(draft.class) : undefined
  if (!cls) return null
  const attributes = getSheetAttributes(draft)
  const stats = getCursedDerivedStats(draft, cls, getModifiedDefenseBonus(draft))
  const defenseReactions = getDefenseReactions(draft, stats.defense)
  return {
    draft,
    cls,
    origin: draft.origin ? getOrigin(draft.origin) : undefined,
    trilha: draft.trilha ? getTrilha(draft.trilha) : undefined,
    attributes,
    stats,
    load: getLoadState(draft),
    defenseReactions,
    resistances: getSheetResistances(draft, attributes, Boolean(defenseReactions.block)),
    equipmentUnits: draft.equipmentChoices
      .map(uid => ({ uid, item: getEquipmentByInstance(uid) }))
      .filter((unit): unit is EquipmentUnit => Boolean(unit.item)),
  }
}

/** As resistências de cada fonte e o resumo da página 1. `blocking`: o agente bloqueia, e a do bloqueio já está nele. */
export function getSheetResistances(draft: OrdemCharacterDraft, attributes: OrdemAttributes, blocking: boolean): SheetResistances {
  const effects = getParanormalEffects(draft)
  const equipment = getEquipmentDamageResistances(draft)
  const curses = getCurseResistances(draft)
  const elements = Object.entries(effects.elementResistances) as [ParanormalElement, number][]
  const mentalParanormal = getMentalParanormalDamageResistance(draft)
  const originMental = getOriginMentalDamageResistance(draft, attributes.intellect)
  const conditional = getConditionalDamageResistances(draft)
    .filter(r => !(blocking && isBlockCondition(r.condition)))
    .map(r => ({ name: r.name, condition: r.condition, value: r.value === 'vigor' ? attributes.vigor : r.value }))
  const paranormalTest = getParanormalResistanceBonus(draft)
  const resistanceTests = effects.resistanceTestsBonus
  const summary = [
    ...equipment.map(r => `${r.label} ${r.value}`),
    ...curses.map(r => `${r.label} ${r.value}`),
    ...elements.map(([element, value]) => `${ELEMENT_NAMES[element]} ${value}`),
    ...(mentalParanormal > 0 ? [`Mental/Paranormal ${mentalParanormal}`] : []),
    ...(originMental > 0 ? [`Mental ${originMental}`] : []),
    ...conditional.map(r => `${r.value} (${r.condition})`),
  ].join(', ')
  const any = equipment.length > 0 || curses.length > 0 || elements.length > 0 || mentalParanormal > 0 || originMental > 0
    || conditional.length > 0 || paranormalTest > 0 || resistanceTests > 0
  return { equipment, curses, elements, mentalParanormal, originMental, conditional, paranormalTest, resistanceTests, summary, any }
}

/** A vista da ficha aberta no store, refeita só quando a ficha muda. */
export function usePrintableSheetView(): PrintableSheetView | null {
  const draft = useOrdemStore(state => state.draft)
  return useMemo(() => getPrintableSheetView(draft), [draft])
}
