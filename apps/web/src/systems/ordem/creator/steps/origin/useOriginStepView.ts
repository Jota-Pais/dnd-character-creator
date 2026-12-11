import { useMemo } from 'react'
import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { Origin } from '@rpg/rules/systems/ordem/types/origin'
import { formatDicePool, isValidAttributes } from '@rpg/rules/systems/ordem/utils/attributeUtils'
import { GRADE_BONUS, getSkillGrade } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { CREATOR_STEP_LABELS, GM_SKILL_COUNT } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { ORIGINS, getOrigin } from '@rpg/rules/systems/ordem/utils/originUtils'
import { getSkillBonusTotal, getSkillDicePool } from '@rpg/rules/systems/ordem/utils/sheetEffects'
import { getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'
import type { FeatureItem } from '../../../../../core/ui/content/FeatureList'
import type { GainItem } from '../../../../../core/ui/content/GainList'
import { firstSentence } from '../../../../../core/utils/firstSentence'
import { formatSigned } from '../../../../../core/utils/formatSigned'
import { useOrdemStore } from '../../../stores/characterStore'

export interface OriginCatalogItem {
  id: string
  name: string
  /** As perícias que ela treina: é também o que a busca procura, com o nome. */
  line: string
  /** O começo do que ela é. */
  note: string
  /** Com a Ajuda e os atributos distribuídos, o teste das perícias dela: "Ciências 2d20 +5 · Investigação 2d20 +5". */
  fit: string | null
}

export interface OriginCatalogView {
  items: OriginCatalogItem[]
  /** A faixa da Ajuda ligada. */
  help: string | null
  /** A origem que a ficha guarda e o app não conhece (um arquivo de outra versão). */
  unknown: string | null
}

export interface OriginFocusView {
  name: string
  lead: string
  /** Com a Ajuda, o teste das perícias que ela treina, com os atributos da ficha. */
  help: string | null
  gains: GainItem[]
  /** O poder da origem, com o nome e o texto. */
  features: FeatureItem[]
  /** Onde ficam as escolhas que a origem abre, e como a ficha aplica o que o texto deixa em aberto. */
  notes: string[]
}

export interface OriginStepView {
  originId: string | null
  /** O nome da origem da ficha, ou o que ela guarda, quando o app não a conhece. */
  currentName: string | null
  catalog: OriginCatalogView
  /** A origem escolhida e conhecida; sem ela, a lista. */
  focus: OriginFocusView | null
  /** O que trocar de origem apaga (o `setOrigin` da store), já em frase. */
  losses: string[]
  /** O item do "Resolver agora": a lista, sem origem ou com uma que o app não conhece. */
  pendingTarget: 'catalog' | null
}

const GM_SKILLS = `${GM_SKILL_COUNT} à escolha do Mestre`

/** "Ciências 2d20 +5": o teste da perícia treinada, pelo motor (o mesmo das perícias da etapa Perícias). */
function skillCheck(draft: OrdemCharacterDraft, id: string): string {
  const bonus = GRADE_BONUS[getSkillGrade(draft, id)] + getSkillBonusTotal(draft, id)
  return `${getSkillName(id)} ${formatDicePool(getSkillDicePool(draft, id))} ${formatSigned(bonus)}`
}

/** As perícias que a origem treina na ficha: as dela, ou as que o Mestre escolheu (o Amnésico). */
function trainedBy(draft: OrdemCharacterDraft, origin: Origin): readonly string[] {
  return origin.skillProficiencies.length > 0 ? origin.skillProficiencies : draft.originGmSkillChoices
}

function describeItem(draft: OrdemCharacterDraft, origin: Origin, scored: boolean): OriginCatalogItem {
  const skills = origin.skillProficiencies
  // O teste "como se fosse ela": a ficha com esta origem, sem as escolhas do Mestre da anterior.
  const candidate = { ...draft, origin: origin.id, originGmSkillChoices: [] }
  return {
    id: origin.id,
    name: origin.name,
    line: `Perícias: ${skills.length > 0 ? joinPt(skills.map(getSkillName)) : GM_SKILLS}`,
    note: firstSentence(origin.description),
    fit: scored && skills.length > 0 ? skills.map(id => skillCheck(candidate, id)).join(' · ') : null,
  }
}

function describeCatalog(draft: OrdemCharacterDraft, help: boolean, scored: boolean): OriginCatalogView {
  const rule = `um d20 por ponto do atributo da perícia e o bônus de treinada (+${GRADE_BONUS.treinado}), mais os bônus da ficha`
  return {
    items: ORIGINS.map(origin => describeItem(draft, origin, scored)),
    help: help
      ? scored
        ? `Ao lado de cada origem, o teste das perícias que ela treina, com os seus atributos: ${rule}.`
        : 'Distribua os atributos antes, e a Ajuda mostra, ao lado de cada origem, o teste das perícias que ela treina.'
      : null,
    unknown: draft.origin && !getOrigin(draft.origin) ? draft.origin : null,
  }
}

function describeNotes(origin: Origin): string[] {
  const effects = origin.power.effects ?? {}
  const notes: string[] = []
  if (origin.skillProficiencies.length === 0) {
    notes.push(`O Mestre escolhe as ${GM_SKILL_COUNT} perícias treinadas, e você as marca na etapa ${CREATOR_STEP_LABELS.skills}.`)
  }
  if (effects.grantsParanormalPower) {
    notes.push(`Você escolhe o poder paranormal de ${origin.power.name} na etapa ${CREATOR_STEP_LABELS.paranormal}.`)
  }
  // A regra do projeto (2026-07-17, `halvesStartingSanity`): só a Sanidade do NEX 0% cai pela metade.
  if (effects.halvesStartingSanity) notes.push('A ficha corta pela metade só a Sanidade inicial da classe; a de cada novo NEX vem inteira.')
  if (effects.workToolBonus) notes.push(`Você escolhe a arma de ${origin.power.name} na etapa ${CREATOR_STEP_LABELS.equipment}.`)
  // M27: o efeito declarado diz onde se escolhe o item (o "Adicionar com Ferramentas Favoritas" do catálogo).
  if (effects.favoriteEquipmentReduction) notes.push(`Você escolhe o item de ${origin.power.name} na etapa ${CREATOR_STEP_LABELS.equipment}.`)
  return notes
}

function describeFocus(draft: OrdemCharacterDraft, origin: Origin, help: boolean, scored: boolean): OriginFocusView {
  const trained = trainedBy(draft, origin)
  const names = joinPt(trained.map(getSkillName))
  const skills = origin.skillProficiencies.length > 0 ? names : trained.length > 0 ? `${GM_SKILLS}: ${names}` : GM_SKILLS
  return {
    name: origin.name,
    lead: origin.description,
    help: help && scored && trained.length > 0 ? `Com os seus atributos: ${joinPt(trained.map(id => skillCheck(draft, id)))}.` : null,
    gains: [{ label: 'Perícias', value: skills }],
    features: [{ name: origin.power.name, text: origin.power.description }],
    notes: describeNotes(origin),
  }
}

/** "as perícias à escolha do Mestre (Furtividade e Percepção)": o que o `setOrigin` apaga. */
function describeLosses(draft: OrdemCharacterDraft): string[] {
  const chosen = draft.originGmSkillChoices
  return chosen.length > 0 ? [`as perícias à escolha do Mestre (${joinPt(chosen.map(getSkillName))})`] : []
}

/**
 * A etapa Origem do criador: a lista das origens, cada uma com as perícias que treina; escolhida,
 * só ela, com o "Você ganha" (as perícias e o poder). As 2 perícias do Amnésico se marcam em Perícias;
 * o sorteio de 2d20 da origem fica fora desta etapa.
 */
export function getOriginStepView(draft: OrdemCharacterDraft, help: boolean): OriginStepView {
  const origin = draft.origin ? getOrigin(draft.origin) : undefined
  // Como na etapa Perícias: sem os atributos distribuídos, a Ajuda não tem o teste a mostrar.
  const scored = help && isValidAttributes(draft.attributes)
  return {
    originId: draft.origin,
    currentName: origin?.name ?? draft.origin,
    catalog: describeCatalog(draft, help, scored),
    focus: origin ? describeFocus(draft, origin, help, scored) : null,
    losses: describeLosses(draft),
    pendingTarget: origin ? null : 'catalog',
  }
}

/** A vista da etapa Origem, sobre o draft aberto. */
export function useOriginStepView(help: boolean): OriginStepView {
  const draft = useOrdemStore(state => state.draft)
  return useMemo(() => getOriginStepView(draft, help), [draft, help])
}
