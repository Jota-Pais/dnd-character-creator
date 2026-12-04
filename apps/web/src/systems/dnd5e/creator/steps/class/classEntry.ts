import type { ClassChoiceSelections } from '@rpg/rules/systems/dnd5e/types/character'
import type { ClassSubclass, GameClass } from '@rpg/rules/systems/dnd5e/types/class'
import { ABILITY_LABELS } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { FIGHTING_STYLES, getSpellcastingSource, getSubclass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { CREATOR_STEP_LABELS } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'

/** A pergunta antes de uma troca que apaga escolhas. */
export interface ChangeQuestion {
  title: string
  text: string
  confirmLabel: string
  cancelLabel: string
}

/** A subclasse que conta no nível que se tem na classe: escolhida e já alcançada. */
export function reachedSubclass(cls: GameClass, subclassId: string | null, level: number): ClassSubclass | null {
  if (!subclassId || level < cls.subclassLevel) return null
  return getSubclass(cls, subclassId) ?? null
}

/** "conjura com Carisma; as magias se escolhem na etapa Magias", ou de quando começa a conjurar. */
export function describeSpellcasting(cls: GameClass, subclass: ClassSubclass | null, level: number): string | null {
  const source = getSpellcastingSource(cls, subclass?.id)
  if (!source) return null
  const by = source.subclass ? ` pelo ${source.subclass.name},` : ''
  const ability = ABILITY_LABELS[source.spellcasting.ability].long
  const start = source.spellcasting.castingStartsAtLevel
  return level >= start
    ? `conjura${by} com ${ability}; as magias se escolhem na etapa ${CREATOR_STEP_LABELS.spells}`
    : `conjura${by} com ${ability} a partir do ${start}º nível`
}

/** "as perícias e as ferramentas da classe": o que a classe abriu nas proficiências. */
function describeProficiencyPicks({ skills, tools, expertiseItems, subclassExtras: extras }: ClassChoiceSelections): string | null {
  const kinds = [
    (skills.length > 0 || expertiseItems.length > 0 || (extras.skills?.length ?? 0) > 0) && 'as perícias',
    (tools.length > 0 || (extras.tools?.length ?? 0) > 0) && 'as ferramentas',
    (extras.languages?.length ?? 0) > 0 && 'os idiomas',
    extras.cantrip && 'o truque',
  ].filter((kind): kind is string => typeof kind === 'string')
  return kinds.length > 0 ? `${joinPt(kinds)} da classe` : null
}

/**
 * O que as escolhas de uma classe da ficha guardam, por extenso: a subclasse, o Estilo de Luta, as
 * escolhas por nível e o que ela abriu nas proficiências. É o que some com a classe, trocada (a
 * primeira) ou removida (a adicionada na multiclasse).
 */
export function describeClassChoices(cls: GameClass, choices: ClassChoiceSelections): string[] {
  const out: string[] = []
  const subclassName = choices.subclass ? getSubclass(cls, choices.subclass)?.name : undefined
  if (subclassName) out.push(`a subclasse (${subclassName})`)
  const style = FIGHTING_STYLES.find(item => item.id === choices.fightingStyle)
  if (style) out.push(`o Estilo de Luta (${style.name})`)
  if (Object.values(choices.progressionChoices).some(ids => ids.length > 0)) out.push('as escolhas por nível')
  const proficiencies = describeProficiencyPicks(choices)
  if (proficiencies) out.push(proficiencies)
  return out
}
