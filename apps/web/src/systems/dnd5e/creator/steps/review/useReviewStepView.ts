import { useMemo } from 'react'
import type { CharacterDraft, HpMethod } from '@rpg/rules/systems/dnd5e/types/character'
import { calculateModifier, formatMeters, formatModifier } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { formatArmorClassBreakdown } from '@rpg/rules/systems/dnd5e/utils/armorClassUtils'
import { getFinalAbilityScores } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { getAverageHpPerLevel, getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import {
  CREATOR_STEP_LABELS,
  getCreatorPending,
  getCreatorSteps,
  type CreatorPending,
  type CreatorStep,
} from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { GLOSSARY } from '@rpg/rules/systems/dnd5e/utils/glossary'
import { getPrimaryLevel } from '@rpg/rules/systems/dnd5e/utils/multiclassUtils'
import { getInitiativeBonusTotal, getSheetArmorClass, getSheetSpeed, getTotalHp } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import type { PendingSummaryItem } from '../../../../../core/ui/creator/PendingSummary'
import { useCharacterStore } from '../../../stores/characterStore'
import { dnd5eSystem } from '../../../index'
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
  /** "Falta: escolher o Estilo de Luta."; null sem pendência. */
  missing: string | null
  /** O que não trava (a magia repetida, a armadura sem proficiência), embaixo do resumo. */
  notes: string[]
  pending: boolean
}

/** Um número do topo; null enquanto falta o que ele precisa ("—"). */
export interface ReviewStat {
  label: string
  value: string | null
}

/** Os pontos de vida acima do 1º nível: a média ou os dados, como na Revisão de hoje. */
export interface HpMethodView {
  method: HpMethod
  /** Os níveis da classe inicial que se rolam: do 2º ao nível nela. */
  levels: number[]
  /** "Rolagens do d10: 7, 3 e 9"; null sem rolagem. */
  rolls: string | null
  rolled: boolean
  /** Na multiclasse, com os dados: as outras classes ficam na média. */
  otherClasses: string | null
}

export interface ReviewNumbersView {
  name: string
  /** Sem nome: o lugar dele fica marcado ("Sem nome ainda"). */
  unnamed: boolean
  /** "Meio-Orc · Bárbaro · nível 1", a mesma linha da galeria. */
  line: string
  stats: ReviewStat[]
  /** Algum número com "—": a nota embaixo da grade diz por quê. */
  incomplete: boolean
  /** O que a região viva diz quando o PV muda: as rolagens e o PV ("PV 31"). */
  hpAnnouncement: string
  hp: HpMethodView | null
}

export interface ReviewStepView {
  /** Tudo o que falta na ficha: primeiro o da própria Revisão (o pré-requisito de multiclasse), depois o de cada etapa. */
  pending: PendingSummaryItem<CreatorStep>[]
  numbers: ReviewNumbersView
  sections: ReviewSectionView[]
  /** A Ajuda ligada: as contas dos números, com a página; null desligada. */
  help: string[] | null
}

/** A seção longa vem fechada: mais de 3 linhas, ou mais de 160 letras. */
const LONG_LINES = 3
const LONG_CHARS = 160

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

/**
 * A pendência da própria Revisão (o pré-requisito de multiclasse, p. 163) se resolve na Classe, onde
 * se mexe na multiclasse, como no "Rever classes" da Revisão de hoje.
 */
const ownerOf = (pending: CreatorPending): CreatorStep => (pending.step === 'review' ? 'class' : pending.step)

function getPendingItems(all: readonly CreatorPending[]): PendingSummaryItem<CreatorStep>[] {
  const own = all.filter(item => item.step === 'review')
  const others = all.filter(item => item.step !== 'review')
  return [...own, ...others].map(item => {
    const step = ownerOf(item)
    return { step, stepName: CREATOR_STEP_LABELS[step], text: lowerFirst(item.text) }
  })
}

function getSections(draft: CharacterDraft, all: readonly CreatorPending[]): ReviewSectionView[] {
  return getCreatorSteps(draft, all)
    .filter((step): step is Exclude<CreatorStep, 'review'> => step !== 'review')
    .map(step => {
      const { lines, brief, moreLabel = '', notes } = STEP_ANSWERS[step](draft)
      const long = lines.length > LONG_LINES || lines.join('').length > LONG_CHARS
      const missing = all.filter(item => ownerOf(item) === step).map(item => lowerFirst(item.text))
      const shown = !long ? lines : brief ? [brief] : lines.slice(0, 1)
      return {
        step,
        title: CREATOR_STEP_LABELS[step],
        summary: shown.length === 0 && missing.length === 0 ? ['Nada escolhido ainda.'] : shown,
        more: !long ? [] : brief ? lines : lines.slice(1),
        moreLabel,
        missing: missing.length > 0 ? `Falta: ${missing.join('; ')}.` : null,
        notes,
        pending: missing.length > 0,
      }
    })
}

function getHpMethod(draft: CharacterDraft): HpMethodView | null {
  const cls = draft.class ? getClass(draft.class) : undefined
  const primaryLevel = getPrimaryLevel(draft)
  if (!cls || primaryLevel < 2) return null
  const method = draft.hpMethod ?? 'average'
  const levels = Array.from({ length: primaryLevel - 1 }, (_, index) => index + 2)
  const rolls = levels.map(level => draft.hpRolls[level - 2])
  const rolled = method === 'roll' && rolls.some(roll => typeof roll === 'number')
  const others = draft.additionalClasses.map(entry => getClass(entry.classId)?.name ?? entry.classId)
  return {
    method,
    levels,
    rolls: rolled ? `Rolagens do d${cls.hitDie}: ${joinPt(rolls.map(roll => (typeof roll === 'number' ? String(roll) : '—')))}` : null,
    rolled,
    otherClasses: method === 'roll' && others.length > 0 ? `Os níveis de ${joinPt(others)} ficam na média: o app rola só os da classe inicial.` : null,
  }
}

/**
 * Os números do topo, cada um só com o que ele precisa completo — antes disso, "—", porque a conta
 * sairia de um valor que ninguém escolheu (o atributo vazio vale 10 no motor). O PV pede a classe, a
 * raça e os atributos (com os aprimoramentos); a iniciativa, a raça e os atributos; a CA e o
 * deslocamento, também a classe e o equipamento.
 */
function getNumbers(draft: CharacterDraft, all: readonly CreatorPending[]): { view: ReviewNumbersView; acLine: string | null } {
  const complete = (...steps: CreatorStep[]) => steps.every(step => !all.some(item => item.step === step))
  const final = getFinalAbilityScores(draft)
  const hp = complete('class', 'race', 'abilities') ? getTotalHp(draft, calculateModifier(final.CON)) : null
  const initiative = complete('race', 'abilities') ? formatModifier(calculateModifier(final.DEX) + getInitiativeBonusTotal(draft)) : null
  const gear = complete('class', 'race', 'abilities', 'equipment')
  const ac = gear ? getSheetArmorClass(draft, final) : null
  const speed = gear ? getSheetSpeed(draft, final) : null
  const stats: ReviewStat[] = [
    { label: 'PV', value: hp === null ? null : String(hp) },
    { label: 'CA', value: ac === null ? null : String(ac.value) },
    { label: 'Iniciativa', value: initiative },
    { label: 'Desloc.', value: speed === null ? null : formatMeters(speed) },
  ]
  const hpMethod = getHpMethod(draft)
  const name = draft.name.trim()
  return {
    view: {
      name: name || 'Sem nome ainda',
      unnamed: !name,
      line: dnd5eSystem.formatSummary(draft),
      stats,
      incomplete: stats.some(stat => stat.value === null),
      hpAnnouncement: [hpMethod?.rolls ?? null, hp === null ? null : `PV ${hp}`].filter(Boolean).join('. '),
      hp: hpMethod,
    },
    acLine: ac ? `CA ${ac.value} = ${formatArmorClassBreakdown(ac)}. ${GLOSSARY.ca.definition}` : null,
  }
}

/**
 * A Ajuda da Revisão não tem o que sugerir: ela abre a conta dos números. A CA com de onde vem, e a
 * regra dos pontos de vida acima do 1º nível (p. 15), para quem escolhe entre a média e os dados.
 */
function getHelp(draft: CharacterDraft, acLine: string | null, hasHpMethod: boolean): string[] {
  const cls = draft.class ? getClass(draft.class) : undefined
  const hpRule = hasHpMethod && cls
    ? `A cada nível de ${cls.name} depois do 1º, role 1d${cls.hitDie} ou use ${getAverageHpPerLevel(cls)}, o valor fixo da classe ` +
      '(a média do dado, arredondada para cima); os dois somam o modificador de Constituição (p. 15).'
    : null
  const lines = [acLine, hpRule].filter((line): line is string => line !== null)
  return lines.length > 0 ? lines : ['Com os números completos, a Ajuda mostra a conta da CA aqui.']
}

/** A vista da Revisão, sem React: o que falta, os números, as respostas de cada etapa e a Ajuda. */
export function getReviewStepView(draft: CharacterDraft, help: boolean): ReviewStepView {
  const all = getCreatorPending(draft)
  const { view: numbers, acLine } = getNumbers(draft, all)
  return {
    pending: getPendingItems(all),
    numbers,
    sections: getSections(draft, all),
    help: help ? getHelp(draft, acLine, numbers.hp !== null) : null,
  }
}

/** A vista da Revisão para a ficha aberta, refeita só quando a ficha ou a Ajuda muda. */
export function useReviewStepView(help: boolean): ReviewStepView {
  const draft = useCharacterStore(state => state.draft)
  return useMemo(() => getReviewStepView(draft, help), [draft, help])
}
