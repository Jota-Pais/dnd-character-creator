import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft, ParanormalSourceKey } from '@rpg/rules/systems/ordem/types/character'
import { getParanormalPower } from '@rpg/rules/systems/ordem/utils/paranormalPowerUtils'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { SKILL_GRADE_NEX } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import { getRitualById } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'
import { getTrilha } from '@rpg/rules/systems/ordem/utils/trilhaUtils'

/** O que a troca de classe apaga: os campos do draft e a frase do diálogo. */
export interface DraftLoss {
  keys: (keyof OrdemCharacterDraft)[]
  text: string
}

const filled = (values: readonly (string | null | undefined)[]): string[] => values.filter((value): value is string => Boolean(value))

/** "o poder X" ou "os poderes (X e Y)": o singular sem parênteses, o plural com a lista. */
function named(names: readonly string[], one: string, many: string): string {
  return names.length === 1 ? `${one} ${names[0]}` : `${many} (${joinPt(names)})`
}

function skillLosses(draft: OrdemCharacterDraft): DraftLoss[] {
  const out: DraftLoss[] = []
  const picks = filled(draft.classChoiceGroupPicks)
  const free = filled(draft.classFreeSkillChoices)
  if (picks.length + free.length > 0) {
    out.push({
      keys: [...(picks.length > 0 ? ['classChoiceGroupPicks' as const] : []), ...(free.length > 0 ? ['classFreeSkillChoices' as const] : [])],
      text: `as perícias escolhidas da classe (${joinPt([...picks, ...free].map(getSkillName))})`,
    })
  }
  const expert = filled(draft.expertSkillChoices)
  if (expert.length > 0) out.push({ keys: ['expertSkillChoices'], text: `as perícias do Perito (${joinPt(expert.map(getSkillName))})` })
  return out
}

function progressionLosses(draft: OrdemCharacterDraft): DraftLoss[] {
  const out: DraftLoss[] = []
  if (draft.trilha) out.push({ keys: ['trilha'], text: `a trilha ${getTrilha(draft.trilha)?.name ?? draft.trilha}` })
  const powers = filled(draft.powerChoices).map(id => getPower(id)?.name ?? id)
  if (powers.length > 0) out.push({ keys: ['powerChoices'], text: named(powers, 'o poder de classe', 'os poderes de classe') })
  const grades = SKILL_GRADE_NEX.filter((_, index) => filled(draft.skillGradeChoices[index] ?? []).length > 0).map(nex => `${nex}%`)
  if (grades.length > 0) {
    out.push({ keys: ['skillGradeChoices'], text: `os graus de treinamento ${grades.length === 1 ? 'do' : 'dos'} NEX ${joinPt(grades)}` })
  }
  const versatility = draft.versatilityChoice
  if (versatility) {
    const what = versatility.kind === 'power'
      ? getPower(versatility.powerId)?.name ?? versatility.powerId
      : `trilha ${getTrilha(versatility.trilhaId)?.name ?? versatility.trilhaId}`
    out.push({ keys: ['versatilityChoice'], text: `a Versatilidade (${what})` })
  }
  return out
}

function ritualLosses(draft: OrdemCharacterDraft): DraftLoss[] {
  const rituals = [...filled(draft.ritualChoices), ...filled(Object.values(draft.bonusRitualChoices))].map(id => getRitualById(id)?.name ?? id)
  const elements = Object.keys(draft.ritualElementChoices).length > 0
  const keys = [
    ...(filled(draft.ritualChoices).length > 0 ? ['ritualChoices' as const] : []),
    ...(filled(Object.values(draft.bonusRitualChoices)).length > 0 ? ['bonusRitualChoices' as const] : []),
    ...(elements ? ['ritualElementChoices' as const] : []),
  ]
  if (rituals.length > 0) return [{ keys, text: named(rituals, 'o ritual', 'os rituais escolhidos') }]
  return elements ? [{ keys, text: 'os elementos escolhidos dos rituais' }] : []
}

function paranormalLosses(draft: OrdemCharacterDraft): DraftLoss[] {
  // O poder da origem (Traços do Outro Lado) sobrevive à troca; os do Transcender, não.
  const keys = (Object.keys(draft.paranormalPowerChoices) as ParanormalSourceKey[]).filter(key => key !== 'origin')
  const powers = filled(keys.map(key => draft.paranormalPowerChoices[key]?.powerId)).map(id => getParanormalPower(id)?.name ?? id)
  if (powers.length === 0) return []
  const what = powers.length === 1 ? 'o poder paranormal' : 'os poderes paranormais'
  return [{ keys: ['paranormalPowerChoices'], text: `${what} do Transcender (${joinPt(powers)})` }]
}

/**
 * O que a troca de classe apaga, pelo `setClass` da store: as escolhas de perícia da classe, a trilha,
 * os poderes, os graus, a Versatilidade, os rituais e os poderes do Transcender. Só o que tem conteúdo
 * entra: o campo vazio não se perde. Os aumentos de atributo ficam (não dependem da classe).
 */
export function getClassChangeLosses(draft: OrdemCharacterDraft): DraftLoss[] {
  return [...skillLosses(draft), ...progressionLosses(draft), ...ritualLosses(draft), ...paranormalLosses(draft)]
}
