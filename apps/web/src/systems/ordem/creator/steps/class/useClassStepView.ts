import { useMemo } from 'react'
import { countLabel, joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemAttributes, OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemClass, OrdemClassId } from '@rpg/rules/systems/ordem/types/class'
import { isValidAttributes } from '@rpg/rules/systems/ordem/utils/attributeUtils'
import { EXPERT_SKILL_COUNT, deriveStats, getRequiredFreeSkillCount, hasExpertAbility } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { ORDEM_CLASSES, getOrdemClass } from '@rpg/rules/systems/ordem/utils/classUtils'
import { CREATOR_STEP_LABELS, hasRitualChoices } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { POWER_SLOT_NEX, TRILHA_FEATURE_NEX, getNexIndex } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import { getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'
import type { FeatureItem } from '../../../../../core/ui/content/FeatureList'
import type { GainItem } from '../../../../../core/ui/content/GainList'
import { firstSentence } from '../../../../../core/utils/firstSentence'
import { useOrdemStore } from '../../../stores/characterStore'
import { getAttributesAtNex } from '../attributes/attributesAtNex'
import { getClassChangeLosses } from './classLosses'
import { getClassProgressionRows } from './classProgression'

export interface ClassCatalogItem {
  id: OrdemClassId
  name: string
  /** O papel da classe, na primeira frase do livro. */
  line: string
  /** Com a Ajuda e os atributos distribuídos, os PV e os PE pela fórmula da classe: "28 PV e 8 PE". */
  fit: string | null
}

export interface ClassCatalogView {
  items: ClassCatalogItem[]
  /** A faixa da Ajuda ligada; desligada, null (a lista diz onde fica a Ajuda). */
  help: string | null
  /** A classe que a ficha guarda e o app não conhece (um arquivo de outra versão). */
  unknown: string | null
}

/** A conta da Ajuda no escolhido: a frase e as duas contas, com os números da ficha. */
export interface ClassHelpView {
  text: string
  gains: GainItem[]
}

export interface ClassFocusView {
  name: string
  lead: string
  help: ClassHelpView | null
  /** "Você ganha", ou "Você ganha até o NEX 35%", com uma linha da progressão alcançada. */
  gainsTitle: string
  /** PV, PE, Sanidade, as perícias fixas e as proficiências, em texto. */
  gains: GainItem[]
  /** A habilidade de classe, com o texto, e as linhas da progressão até o NEX da ficha. */
  features: FeatureItem[]
  /** As próximas linhas da progressão, acima do NEX. */
  later: string[]
  /** Onde ficam as escolhas que a classe abre. */
  notes: string[]
}

export interface ClassStepView {
  classId: string | null
  /** O nome da classe da ficha, ou o que ela guarda, quando o app não a conhece. */
  currentName: string | null
  catalog: ClassCatalogView
  /** A classe escolhida e conhecida; sem ela, a lista. */
  focus: ClassFocusView | null
  /** O que trocar de classe apaga (o `setClass` da store), já em frase. */
  losses: string[]
  /** O item do "Resolver agora": a lista, sem classe ou com uma que o app não conhece. */
  pendingTarget: 'catalog' | null
}

/** Quantas linhas da progressão a etapa mostra acima do NEX. */
const LATER_COUNT = 4

const WEAPONS: Record<OrdemClass['weaponProficiencies'][number], string> = { simple: 'simples', tactical: 'táticas', heavy: 'pesadas' }
const ARMOR: Record<OrdemClass['armorProficiencies'][number], string> = { light: 'leves', heavy: 'pesadas' }

/** "Armas simples e táticas; proteções leves", como no livro. */
function describeProficiencies(cls: OrdemClass): string {
  const parts = [`Armas ${joinPt(cls.weaponProficiencies.map(id => WEAPONS[id]))}`]
  if (cls.armorProficiencies.length > 0) parts.push(`proteções ${joinPt(cls.armorProficiencies.map(id => ARMOR[id]))}`)
  return parts.join('; ')
}

function statsLine(cls: OrdemClass, atNex: OrdemAttributes, nex: number): string {
  const { hp, pe } = deriveStats(cls, atNex, nex)
  return `${hp} PV e ${pe} PE`
}

function describeCatalog(draft: OrdemCharacterDraft, help: boolean, atNex: OrdemAttributes | null): ClassCatalogView {
  return {
    items: ORDEM_CLASSES.map(cls => ({
      id: cls.id,
      name: cls.name,
      line: firstSentence(cls.description),
      fit: atNex ? statsLine(cls, atNex, draft.nex) : null,
    })),
    help: help
      ? atNex
        ? `Com Vigor ${atNex.vigor} e Presença ${atNex.presence}, no NEX ${draft.nex}%: os PV e os PE de cada classe, pela fórmula dela.`
        : 'Distribua os atributos antes, e a Ajuda mostra os PV e os PE de cada classe.'
      : null,
    unknown: draft.class && !getOrdemClass(draft.class) ? draft.class : null,
  }
}

/** "20 + 2 + (4 + 2) × 1 = 28": a fórmula da classe com os números da ficha (`deriveStats`). */
function formula(initial: number, perNex: number, attribute: number, tiers: number, total: number): string {
  return tiers > 0 ? `${initial} + ${attribute} + (${perNex} + ${attribute}) × ${tiers} = ${total}` : `${initial} + ${attribute} = ${total}`
}

function describeHelp(cls: OrdemClass, atNex: OrdemAttributes, nex: number): ClassHelpView {
  // Os valores iniciais valem no NEX 0%, e o 5% já é um NEX novo (decisão do dono de 2026-07-12, no motor).
  const tiers = Math.max(0, getNexIndex(nex))
  const stats = deriveStats(cls, atNex, nex)
  const attributes = `Com Vigor ${atNex.vigor} e Presença ${atNex.presence}, no NEX ${nex}%`
  return {
    text: tiers > 0
      ? `${attributes}. O valor inicial vale no NEX 0%, e cada NEX novo até o ${nex}% soma o ganho: ${tiers === 1 ? 'é 1' : `são ${tiers}`}.`
      : `${attributes}: só o valor inicial.`,
    gains: [
      { label: 'Pontos de vida', value: formula(cls.hp.initialFlat, cls.hp.perNexFlat, atNex.vigor, tiers, stats.hp) },
      { label: 'Pontos de esforço', value: formula(cls.pe.initialFlat, cls.pe.perNexFlat, atNex.presence, tiers, stats.pe) },
    ],
  }
}

function describeGains(cls: OrdemClass): GainItem[] {
  const gains: GainItem[] = [
    { label: 'Pontos de vida', value: `${cls.hp.initialFlat} + Vigor no início e ${cls.hp.perNexFlat} + Vigor a cada novo NEX` },
    { label: 'Pontos de esforço', value: `${cls.pe.initialFlat} + Presença no início e ${cls.pe.perNexFlat} + Presença a cada novo NEX` },
    { label: 'Sanidade', value: `${cls.sanity.initialFlat} no início e ${cls.sanity.perNex} a cada novo NEX` },
  ]
  if (cls.skills.fixed.length > 0) gains.push({ label: 'Perícias', value: joinPt(cls.skills.fixed.map(getSkillName)) })
  gains.push({ label: 'Proficiências', value: describeProficiencies(cls) })
  return gains
}

/** Onde ficam as escolhas que a classe abre: as perícias, a trilha e os poderes, os rituais. */
function describeNotes(draft: OrdemCharacterDraft, cls: OrdemClass): string[] {
  const candidate = { ...draft, class: cls.id }
  const free = getRequiredFreeSkillCount(candidate, cls)
  const skills = [
    ...cls.skills.choiceGroups.map(group => joinPt(group.from.map(getSkillName), 'ou')),
    ...(free > 0 ? [countLabel(free, 'perícia livre', 'perícias livres')] : []),
    ...(hasExpertAbility(candidate) ? [`as ${EXPERT_SKILL_COUNT} perícias do Perito`] : []),
  ]
  const notes = skills.length > 0 ? [`Na etapa ${CREATOR_STEP_LABELS.skills}, você escolhe ${joinPt(skills)}.`] : []

  const power = `poder de ${cls.name.toLowerCase()}`
  const step = CREATOR_STEP_LABELS.progression
  const [trilhaNex] = TRILHA_FEATURE_NEX
  const [powerNex] = POWER_SLOT_NEX
  if (draft.nex < trilhaNex) {
    notes.push(`A trilha chega no NEX ${trilhaNex}%, e o primeiro ${power}, no NEX ${powerNex}%: os dois se escolhem na etapa ${step}.`)
  } else if (draft.nex < powerNex) {
    notes.push(`A trilha se escolhe na etapa ${step}; o primeiro ${power} chega no NEX ${powerNex}%.`)
  } else {
    notes.push(`A trilha e os poderes de ${cls.name.toLowerCase()} se escolhem na etapa ${step}.`)
  }
  if (hasRitualChoices(candidate)) notes.push(`Os rituais se escolhem na etapa ${CREATOR_STEP_LABELS.rituals}.`)
  return notes
}

function describeFocus(draft: OrdemCharacterDraft, cls: OrdemClass, atNex: OrdemAttributes | null): ClassFocusView {
  const rows = getClassProgressionRows(cls)
  const reached = rows.filter(row => row.nex <= draft.nex)
  return {
    name: cls.name,
    lead: cls.description,
    help: atNex ? describeHelp(cls, atNex, draft.nex) : null,
    gainsTitle: reached.length > 0 ? `Você ganha até o NEX ${draft.nex}%` : 'Você ganha',
    gains: describeGains(cls),
    features: [{ name: cls.classAbility.name, text: cls.classAbility.description }, ...reached.map(row => ({ name: row.text }))],
    later: rows.filter(row => row.nex > draft.nex).slice(0, LATER_COUNT).map(row => row.text),
    notes: describeNotes(draft, cls),
  }
}

/**
 * A etapa Classe do criador novo: a lista das três classes, cada uma com o papel; escolhida, só ela,
 * com o "Você ganha" (PV, PE e Sanidade, as proficiências, as perícias fixas, a habilidade e a
 * progressão por NEX). Com a Ajuda, os PV e os PE de cada classe pelos atributos da ficha.
 */
export function getClassStepView(draft: OrdemCharacterDraft, help: boolean): ClassStepView {
  const cls = draft.class ? getOrdemClass(draft.class) : undefined
  // Como nas Perícias: sem os atributos distribuídos, a Ajuda não tem a conta a mostrar.
  const atNex = help && isValidAttributes(draft.attributes) ? getAttributesAtNex(draft) : null
  return {
    classId: draft.class,
    currentName: cls?.name ?? draft.class,
    catalog: describeCatalog(draft, help, atNex),
    focus: cls ? describeFocus(draft, cls, atNex) : null,
    losses: getClassChangeLosses(draft).map(loss => loss.text),
    pendingTarget: cls ? null : 'catalog',
  }
}

/** A vista da etapa Classe, sobre o draft aberto. */
export function useClassStepView(help: boolean): ClassStepView {
  const draft = useOrdemStore(state => state.draft)
  return useMemo(() => getClassStepView(draft, help), [draft, help])
}
