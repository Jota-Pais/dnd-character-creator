import { useMemo } from 'react'
import { EMPTY_EQUIPMENT_DRAFT } from '@rpg/rules/systems/dnd5e/types/equipment'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import type { ClassSubclass, GameClass } from '@rpg/rules/systems/dnd5e/types/class'
import { ABILITY_LABELS } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { ASI_FEATURE_NAME, getAsiLevels } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import {
  CLASSES,
  SUBCLASS_LABEL,
  getAverageHpPerLevel,
  getBaseClassFeaturesUpToLevel,
  getClass,
  getClassFeaturesUpToLevel,
  getSubclass,
  getSubclassFeaturesUpToLevel,
} from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { CREATOR_STEP_LABELS } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { getPrimaryLevel } from '@rpg/rules/systems/dnd5e/utils/multiclassUtils'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import { BEGINNER_CLASSES } from '../../../presentation/beginner'
import { useCharacterStore } from '../../../stores/characterStore'
import { firstSentence } from '../common/text'
import { getClassChoiceBlocks, type ClassChoiceBlock } from './classChoiceBlocks'
import { describeClassChoices, describeSpellcasting, reachedSubclass, type ChangeQuestion } from './classEntry'
import { getMulticlassView, type MulticlassView } from './multiclassView'

export type { ChangeQuestion } from './classEntry'

/** Uma classe da lista. */
export interface ClassCatalogItem {
  id: string
  name: string
  line: string
  /** Com a Ajuda ligada, as mais simples para começar: vêm primeiro, com o selo. */
  suggested: boolean
}

/** Uma linha do "Você ganha". */
export interface ClassGain {
  label: string
  value: string
}

/** A classe escolhida, como a etapa a mostra no lugar da lista. */
export interface ClassFocusView {
  name: string
  lead: string
  /** Com a Ajuda ligada e a classe com o selo, a frase da faixa. */
  helpNote: string | null
  gainsTitle: string
  gains: ClassGain[]
  /**
   * As características de agora: o nome e a primeira frase do texto, e se a escolha que ela abre está
   * logo abaixo (o Estilo de Luta: "Escolha abaixo.", como no protótipo).
   */
  features: { name: string; text: string; choiceBelow: boolean }[]
  /** Os próximos níveis, uma linha por característica ("3º nível: Arquétipo Marcial"). */
  later: string[]
}

export interface ClassStepView {
  classId: string | null
  catalog: ClassCatalogItem[]
  focus: ClassFocusView | null
  /**
   * As escolhas que a classe abre. No 1º nível de uma classe só (`flat`), cada uma com o título à
   * vista, como no protótipo; acima disso (`levels`), em seções que abrem e fecham, pelo nível.
   */
  choices: { layout: 'flat' | 'levels'; title: string; blocks: ClassChoiceBlock[] }
  /** O que trocar de classe apaga, por extenso (vazio: a troca não pergunta). */
  classLosses: string[]
  /** A multiclasse, do 2º nível em diante, com a classe escolhida. */
  multiclass: MulticlassView | null
}

/** Quantos níveis adiante a etapa mostra em "Nos próximos níveis". */
const LATER_LEVELS = 4

/** A lista das classes, na ordem do livro; com a Ajuda, as mais simples para começar vêm primeiro. */
export function getClassCatalog(help: boolean): ClassCatalogItem[] {
  const items = CLASSES.map(cls => ({ id: cls.id, name: cls.name, line: cls.description, suggested: help && BEGINNER_CLASSES.has(cls.id) }))
  return help ? [...items.filter(item => item.suggested), ...items.filter(item => !item.suggested)] : items
}

/** O "Você ganha": os pontos de vida, as resistências, as perícias, a subclasse, a magia e os incrementos. */
export function getClassGains(cls: GameClass, subclass: ClassSubclass | null, level: number): ClassGain[] {
  const gains: ClassGain[] = [
    {
      label: 'Pontos de vida',
      value: `${cls.hitDie} + mod. de Constituição no 1º nível; 1d${cls.hitDie} (ou ${getAverageHpPerLevel(cls)}) + mod. de Constituição a cada nível depois`,
    },
    { label: 'Resistências', value: `testes de ${joinPt(cls.savingThrows.map(ability => ABILITY_LABELS[ability].long))}` },
    { label: 'Perícias', value: `${cls.skillChoices.count} à escolha, na etapa ${CREATOR_STEP_LABELS.proficiencies}` },
    { label: 'Subclasse', value: `${SUBCLASS_LABEL[cls.id] ?? 'subclasse'}, no ${cls.subclassLevel}º nível` },
  ]
  const magic = describeSpellcasting(cls, subclass, level)
  if (magic) gains.push({ label: 'Magia', value: magic })
  const asi = getAsiLevels(cls.id).filter(asiLevel => asiLevel <= level)
  if (asi.length > 0) {
    const where = `na etapa ${CREATOR_STEP_LABELS.abilities}`
    gains.push({
      label: 'Incrementos',
      value: asi.length === 1 ? `no ${asi[0]}º nível, ${where}` : `nos níveis ${joinPt(asi.map(asiLevel => `${asiLevel}º`))}, ${where}`,
    })
  }
  return gains
}

/**
 * Os próximos níveis (até `LATER_LEVELS` adiante), uma linha por característica: as da classe, a
 * subclasse (que os dados não listam como característica), as da subclasse escolhida e os
 * Incrementos, na ordem do nível.
 */
export function getUpcomingFeatures(cls: GameClass, subclassId: string | null, level: number): string[] {
  const until = Math.min(20, level + LATER_LEVELS)
  const subclass = subclassId ? (getSubclass(cls, subclassId) ?? null) : null
  const rows: { level: number; text: string }[] = [
    ...getBaseClassFeaturesUpToLevel(cls.id, until).map(feature => ({ level: feature.level, text: feature.name })),
    { level: cls.subclassLevel, text: `${SUBCLASS_LABEL[cls.id] ?? 'Subclasse'}${subclass ? ` (${subclass.name})` : ''}` },
    ...(subclass ? getSubclassFeaturesUpToLevel(subclass.id, until) : []).map(feature => ({ level: feature.level, text: feature.name })),
    ...getAsiLevels(cls.id).map(asiLevel => ({ level: asiLevel, text: ASI_FEATURE_NAME })),
  ]
  return rows
    .filter(row => row.level > level && row.level <= until)
    .sort((a, b) => a.level - b.level)
    .map(row => `${row.level}º nível: ${row.text}`)
}

/**
 * A classe escolhida, com o que ela dá até o nível que se tem nela. `choiceTitles`: o que as escolhas
 * da etapa pedem, para a característica que abre uma delas dizer que ela está abaixo.
 */
export function getClassFocus(draft: CharacterDraft, help: boolean, choiceTitles: ReadonlySet<string> = new Set()): ClassFocusView | null {
  const cls = draft.class ? getClass(draft.class) : undefined
  if (!cls) return null
  const level = getPrimaryLevel(draft)
  const subclass = reachedSubclass(cls, draft.classChoices.subclass, level)
  return {
    name: cls.name,
    lead: cls.description,
    helpNote: help && BEGINNER_CLASSES.has(cls.id) ? `${cls.name} é das classes mais simples para começar.` : null,
    gainsTitle: level > 1 ? `Você ganha até o ${level}º nível` : 'Você ganha no 1º nível',
    gains: getClassGains(cls, subclass, level),
    features: getClassFeaturesUpToLevel(cls, subclass, level).map(feature => ({
      name: feature.name,
      text: firstSentence(feature.description),
      choiceBelow: choiceTitles.has(feature.name),
    })),
    later: getUpcomingFeatures(cls, draft.classChoices.subclass, level),
  }
}

/** Uma perda da troca de classe, com o campo do draft de onde ela sai (o teste confere com a store). */
export interface DraftLoss {
  key: keyof CharacterDraft
  text: string
}

/**
 * O que o `setClass` da store apaga e a pessoa veria sumir: as escolhas da classe, as magias, o
 * equipamento, os aprimoramentos e as classes adicionadas. Sem classe, a primeira escolha não apaga nada.
 */
export function getClassLosses(draft: CharacterDraft): DraftLoss[] {
  const cls = draft.class ? getClass(draft.class) : undefined
  if (!cls) return []
  const out: DraftLoss[] = describeClassChoices(cls, draft.classChoices).map(text => ({ key: 'classChoices', text }))
  if (draft.spellChoices.cantrips.length + draft.spellChoices.spells.length > 0) out.push({ key: 'spellChoices', text: 'as magias escolhidas' })
  if (JSON.stringify(draft.equipment) !== JSON.stringify(EMPTY_EQUIPMENT_DRAFT)) out.push({ key: 'equipment', text: 'o equipamento escolhido' })
  if (draft.asiChoices.some(Boolean)) out.push({ key: 'asiChoices', text: 'os aprimoramentos' })
  const added = draft.additionalClasses.map(entry => getClass(entry.classId)?.name ?? entry.classId)
  if (added.length > 0) {
    out.push({ key: 'additionalClasses', text: `${added.length === 1 ? 'a classe adicionada' : 'as classes adicionadas'} (${joinPt(added)})` })
  }
  return out
}

/** A pergunta antes de trocar de classe, com o que se perde. */
export function describeClassChange(from: string, to: string, losses: readonly string[]): ChangeQuestion {
  return {
    title: `Trocar ${from} por ${to}?`,
    text: `Trocar de classe apaga o que depende dela: ${joinPt(losses)}.`,
    confirmLabel: `Trocar por ${to}`,
    cancelLabel: `Manter ${from}`,
  }
}

/** A pergunta antes de trocar uma escolha que apaga outras (a subclasse com escolhas feitas). */
export function describeChoiceChange(from: string, to: string, losses: readonly string[]): ChangeQuestion {
  return {
    title: `Trocar ${from} por ${to}?`,
    text: `A troca apaga o que dependia da escolha anterior: ${joinPt(losses)}.`,
    confirmLabel: `Trocar por ${to}`,
    cancelLabel: `Manter ${from}`,
  }
}

export function getClassStepView(draft: CharacterDraft, help: boolean): ClassStepView {
  const cls = draft.class ? getClass(draft.class) : undefined
  const level = getPrimaryLevel(draft)
  const blocks = cls ? getClassChoiceBlocks(draft, { cls, level, choices: draft.classChoices, spellChoices: draft.spellChoices }, help) : []
  const multiclassed = draft.additionalClasses.length > 0
  return {
    classId: cls?.id ?? null,
    catalog: getClassCatalog(help),
    focus: getClassFocus(draft, help, new Set(blocks.map(block => block.title))),
    choices: {
      layout: level === 1 && !multiclassed ? 'flat' : 'levels',
      // Com outra classe, cada uma tem as escolhas dela, e o título diz de quem são.
      title: multiclassed && cls ? `Escolhas de ${cls.name} por nível` : 'Escolhas por nível',
      blocks,
    },
    classLosses: getClassLosses(draft).map(loss => loss.text),
    multiclass: getMulticlassView(draft, help),
  }
}

/** A vista da etapa Classe, sobre o draft aberto e a Ajuda. */
export function useClassStepView(help: boolean): ClassStepView {
  const draft = useCharacterStore(state => state.draft)
  return useMemo(() => getClassStepView(draft, help), [draft, help])
}
