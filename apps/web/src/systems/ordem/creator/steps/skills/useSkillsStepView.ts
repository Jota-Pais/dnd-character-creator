import { useMemo } from 'react'
import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemClass } from '@rpg/rules/systems/ordem/types/class'
import type { Origin } from '@rpg/rules/systems/ordem/types/origin'
import { isValidAttributes } from '@rpg/rules/systems/ordem/utils/attributeUtils'
import { GRADE_BONUS } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getOrdemClass } from '@rpg/rules/systems/ordem/utils/classUtils'
import { getOrigin } from '@rpg/rules/systems/ordem/utils/originUtils'
import { getConditionalSkillBonuses } from '@rpg/rules/systems/ordem/utils/sheetEffects'
import { getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'
import { useOrdemStore } from '../../../stores/characterStore'
import { buildGroup, skillChecks, type SkillGroup } from './skillGroups'
import {
  classChoiceGroups, expertGroups, extraGroupPicks, freeGroup, gradeGroups, originGroups, trainingGroups,
} from './sourceGroups'

/** Falta a origem ou a classe: a etapa diz o que falta, com o botão até lá. */
export interface MissingSource {
  step: 'origin' | 'class'
  title: string
  button: string
}

export interface SkillsStepView {
  missing: MissingSource | null
  /** A faixa da Ajuda ligada; null com ela desligada. */
  help: string | null
  /** O "Você já tem": as perícias fixas da origem e da classe, com quem dá. */
  had: { label: string; value: string }[]
  /** Os bônus de perícia que valem só numa situação, nas palavras do motor. */
  conditional: string | null
  /** As escolhas, na ordem da ficha: as da criação e as da progressão, pelo NEX. */
  groups: SkillGroup[]
  /** A primeira escolha que o motor cobra, na ordem das pendências dele: o "Resolver agora" vai a ela. */
  firstPending: string | null
}

/** "Falta escolher a origem e a classe.", com o botão para a primeira, na ordem do criador. */
function describeMissing(draft: OrdemCharacterDraft, origin: Origin | undefined, cls: OrdemClass | undefined): MissingSource | null {
  if (origin && cls) return null
  const originTask = draft.origin ? `trocar a origem desconhecida (${draft.origin})` : 'escolher a origem'
  const classTask = draft.class ? `trocar a classe desconhecida (${draft.class})` : 'escolher a classe'
  const tasks = [!origin && originTask, !cls && classTask].filter((task): task is string => Boolean(task))
  const title = !draft.origin && !draft.class ? 'Falta escolher a origem e a classe.' : `Falta ${joinPt(tasks)}.`
  if (!origin) return { step: 'origin', title, button: draft.origin ? 'Trocar a origem' : 'Escolher a origem' }
  return { step: 'class', title, button: draft.class ? 'Trocar a classe' : 'Escolher a classe' }
}

/** "Ciências e Investigação (Acadêmico); Ocultismo e Vontade (Ocultista)": o fixo de cada fonte. */
function describeHad(origin: Origin | undefined, cls: OrdemClass | undefined): SkillsStepView['had'] {
  const parts: string[] = []
  if (origin && origin.skillProficiencies.length > 0) parts.push(`${joinPt(origin.skillProficiencies.map(getSkillName))} (${origin.name})`)
  if (cls && cls.skills.fixed.length > 0) parts.push(`${joinPt(cls.skills.fixed.map(getSkillName))} (${cls.name})`)
  return parts.length > 0 ? [{ label: 'Perícias', value: parts.join('; ') }] : []
}

/** "Bônus só em algumas situações: Religião +5 (Acalentar, para acalmar)." */
function describeConditional(draft: OrdemCharacterDraft): string | null {
  const lines = getConditionalSkillBonuses(draft).map(bonus =>
    `${joinPt(bonus.skillIds.map(getSkillName))} +${bonus.value} (${bonus.source}, ${bonus.condition})`)
  return lines.length > 0 ? `Bônus só em algumas situações: ${lines.join('; ')}.` : null
}

/** A faixa da Ajuda: a regra do teste de perícia (regras-pericias.md) e o que o número ao lado diz. */
function describeHelp(scored: boolean): string {
  const rule = 'No teste de perícia, você rola 1d20 por ponto do atributo dela, fica com o melhor e soma o bônus da perícia: '
    + `treinado +${GRADE_BONUS.treinado}, veterano +${GRADE_BONUS.veterano} e expert +${GRADE_BONUS.expert}, mais os bônus da ficha.`
  return scored
    ? `${rule} O número ao lado de cada uma é o teste dela com a escolha. Em destaque, a que tem mais dados e mais bônus.`
    : `${rule} Distribua os atributos antes, e a Ajuda mostra o teste de cada perícia.`
}

/**
 * A etapa Perícias do criador novo: toda escolha de perícia, de toda fonte, numa tela (decisão do dono
 * de 2026-12-06), gravada onde o draft já a guardava. Sem a origem ou a classe, ela diz o que falta e
 * mostra o que já dá para escolher: o motor cobra aqui as do Amnésico mesmo sem a classe, e as da
 * classe mesmo sem a origem.
 */
export function getSkillsStepView(draft: OrdemCharacterDraft, help: boolean): SkillsStepView {
  const origin = draft.origin ? getOrigin(draft.origin) : undefined
  const cls = draft.class ? getOrdemClass(draft.class) : undefined
  const inputs = [
    ...(origin ? originGroups(draft, origin) : []),
    ...(cls
      ? [
          ...classChoiceGroups(draft, origin, cls),
          ...extraGroupPicks(draft, cls),
          freeGroup(draft, origin, cls),
          ...expertGroups(draft, cls),
          ...gradeGroups(draft, cls),
          ...trainingGroups(draft),
        ]
      : []),
  ]
  const scored = help && isValidAttributes(draft.attributes)
  const checkOf = scored ? skillChecks(draft) : null
  const built = inputs.map(input => buildGroup(input, checkOf))
  return {
    missing: describeMissing(draft, origin, cls),
    help: help ? describeHelp(scored) : null,
    had: describeHad(origin, cls),
    conditional: describeConditional(draft),
    // A ordem estável do sort guarda a das pendências dentro do mesmo NEX.
    groups: [...built].sort((a, b) => a.sortNex - b.sortNex),
    firstPending: built.find(group => group.pending)?.key ?? null,
  }
}

export function useSkillsStepView(help: boolean): SkillsStepView {
  const draft = useOrdemStore(state => state.draft)
  return useMemo(() => getSkillsStepView(draft, help), [draft, help])
}
