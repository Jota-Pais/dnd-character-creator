import { useMemo } from 'react'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { ALL_ABILITY_SCORES, calculateModifier, getProficiencyBonus } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getFinalAbilityScores } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { getClass, getExpertiseFeatureName } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { allClassEntries } from '@rpg/rules/systems/dnd5e/utils/multiclassUtils'
import { SKILL_ABILITY, listProficiencyGrants, type ProficiencyKind } from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import { describeChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import { useCharacterStore } from '../../../stores/characterStore'
import { plainOwner, proficiencyName, type GroupContext, type ProficiencyGroup } from './proficiencyGroups'
import { backgroundGroups, classGroups, improvementFeatGroups, raceGroups } from './sourceGroups'

/** Falta a classe ou o antecedente: a etapa mostra só o caminho até eles. */
export interface MissingSource {
  step: 'class' | 'background'
  title: string
  button: string
}

export interface ProficienciesStepView {
  missing: MissingSource | null
  /** A faixa da Ajuda ligada; null com ela desligada. */
  help: string | null
  /** O "Você já tem": o que vem fixo de cada fonte, por tipo. */
  had: { label: string; value: string }[]
  /** As escolhas, na ordem da ficha: as classes, a raça (e o talento dela), o antecedente e os talentos dos incrementos. */
  groups: ProficiencyGroup[]
  /** O primeiro grupo que falta: o "Resolver agora" vai a ele. */
  firstPending: string | null
}

/** O grupo pende: falta escolher, passou do limite ou há marcada a trocar. A substituta é opcional: só a que não vale pende. */
export function isGroupPending(group: ProficiencyGroup): boolean {
  if (group.optional) return group.needsChange
  return describeChoiceCounter(group.counter, group.needsChange).state !== 'done'
}

/** "Intimidação (Meio-Orc); Intuição e Religião (Acólito)": o que vem fixo, agrupado por quem dá, na ordem da ficha. */
function describeHad(draft: CharacterDraft, kind: ProficiencyKind): string | null {
  const byOwner = new Map<string, string[]>()
  for (const grant of listProficiencyGrants(draft, kind)) {
    if (grant.chosen) continue
    const names = byOwner.get(grant.ownerName) ?? []
    if (!names.includes(proficiencyName(grant.id))) byOwner.set(grant.ownerName, [...names, proficiencyName(grant.id)])
  }
  const parts = [...byOwner].map(([owner, names]) => `${joinPt(names)} (${plainOwner(owner)})`)
  return parts.length > 0 ? parts.join('; ') : null
}

/** O texto da Ajuda: o que é a perícia, o bônus de proficiência do nível e o que o número ao lado diz. */
function describeHelp(draft: CharacterDraft, scored: boolean, groups: readonly ProficiencyGroup[]): string {
  const bonus = getProficiencyBonus(draft.level)
  const parts = [`Perícia é aquilo em que você é treinado: no teste dela, você soma o bônus de proficiência (+${bonus}).`]
  parts.push(scored
    ? 'O número ao lado de cada uma é o bônus que ela teria, com o atributo dela. Em destaque, as de bônus mais alto.'
    : 'Distribua os atributos antes, e a Ajuda mostra o bônus de cada perícia.')
  const features = [...new Set(allClassEntries(draft).flatMap(entry => {
    const cls = getClass(entry.classId)
    return cls && groups.some(group => group.key === `class:${cls.id}:expertise`) ? [getExpertiseFeatureName(cls)] : []
  }))]
  if (scored && features.length > 0) {
    parts.push(`${joinPt(features.map(feature => `na ${feature}`)).replace(/^n/, 'N')}, o bônus de proficiência conta duas vezes.`)
  }
  if (groups.some(group => group.note !== null)) parts.push('Ao lado de cada idioma, quem o fala.')
  return parts.join(' ')
}

/** O bônus de cada perícia com a proficiência (ou com ela dobrada), pelos atributos finais; null sem os seis valores. */
function skillBonusOf(draft: CharacterDraft): GroupContext['skillBonus'] {
  if (!ALL_ABILITY_SCORES.every(ability => draft.abilityScores[ability] !== null)) return null
  const scores = getFinalAbilityScores(draft)
  const proficiency = getProficiencyBonus(draft.level)
  return (id, doubled) => calculateModifier(scores[SKILL_ABILITY[id]]) + proficiency * (doubled ? 2 : 1)
}

/**
 * A etapa Perícias e idiomas (arquitetura, etapa 6; fluxos F2, passo 7): tudo o que se escolhe de
 * perícia, ferramenta e idioma, de todas as fontes, numa tela. Sem a classe ou o antecedente, ela só
 * diz o que falta antes, como no protótipo.
 */
export function getProficienciesStepView(draft: CharacterDraft, help: boolean): ProficienciesStepView {
  if (!draft.class || !draft.background) {
    const both = !draft.class && !draft.background
    return {
      missing: {
        step: draft.class ? 'background' : 'class',
        title: `Falta escolher ${both ? 'a classe e o antecedente' : draft.class ? 'o antecedente' : 'a classe'}.`,
        button: draft.class ? 'Ir para Antecedente' : 'Ir para Classe',
      },
      help: null,
      had: [],
      groups: [],
      firstPending: null,
    }
  }
  const skillBonus = help ? skillBonusOf(draft) : null
  const context: GroupContext = { draft, skillBonus, help }
  const groups = [
    ...allClassEntries(draft).flatMap((entry, index) => classGroups(context, entry, index === 0)),
    ...raceGroups(context),
    ...backgroundGroups(context),
    ...improvementFeatGroups(context),
  ]
  const had = ([['Perícias', 'skill'], ['Ferramentas', 'tool'], ['Idiomas', 'language']] as const).flatMap(([label, kind]) => {
    const value = describeHad(draft, kind)
    return value ? [{ label, value }] : []
  })
  return {
    missing: null,
    help: help ? describeHelp(draft, skillBonus !== null, groups) : null,
    had,
    groups,
    firstPending: groups.find(isGroupPending)?.key ?? null,
  }
}

export function useProficienciesStepView(help: boolean): ProficienciesStepView {
  const draft = useCharacterStore(state => state.draft)
  return useMemo(() => getProficienciesStepView(draft, help), [draft, help])
}
