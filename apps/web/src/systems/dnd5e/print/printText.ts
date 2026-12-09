import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import type { ClassSpellcasting } from '@rpg/rules/systems/dnd5e/types/class'
import type { Spell } from '@rpg/rules/systems/dnd5e/types/spell'
import { calculateModifier, formatModifier, ABILITY_LABELS } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getMaxPreparedSpells } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { describeResource, type ResourceDisplay, type SheetResource } from '@rpg/rules/systems/dnd5e/utils/classResourceUtils'

/**
 * Os textos da ficha impressa que não cabem numa linha de componente. Os números vêm das funções do
 * motor, as mesmas da Revisão e do jogo; aqui só se monta a frase.
 */

/**
 * Quantas magias a classe tem a cada descanso, na linguagem da mesa. As três formas do livro:
 *
 * - `known` (bardo, feiticeiro, bruxo, patrulheiro): a lista é fixa, não se remonta;
 * - `prepared` (clérigo, druida, paladino): prepara N magias a cada descanso longo, e N vem da
 *   fórmula da classe (mod. do atributo + nível, ou metade dele no paladino);
 * - `hybrid` (mago): o grimório é fixo, mas prepara N dele a cada descanso longo.
 */
export function describeSpellRefresh(
  sc: ClassSpellcasting,
  classLevel: number,
  scores: Record<AbilityScore, number>,
): string {
  const abilityLabel = ABILITY_LABELS[sc.ability].short
  const abilityMod = calculateModifier(scores[sc.ability])
  const prepared = getMaxPreparedSpells(sc, scores, classLevel)
  const formula = sc.preparedFormula
    ? ` (${abilityLabel} ${formatModifier(abilityMod)} + ${sc.preparedFormula.includes('metade') ? `metade do nível ${classLevel}` : `nível ${classLevel}`})`
    : ''

  if (sc.type === 'prepared') {
    return `Prepara ${prepared} magias a cada descanso longo${formula}.`
  }
  if (sc.type === 'hybrid') {
    return `Grimório fixo; prepara ${prepared} magias dele a cada descanso longo${formula}.`
  }
  return 'Magias conhecidas fixas — não se troca em descanso (só ao subir de nível).'
}

/** As magias de uma lista por nível, do menor para o maior, com os nomes na ordem da escolha. */
export function groupSpellNamesByLevel(spells: readonly Spell[]): { level: number; names: string[] }[] {
  const byLevel = new Map<number, string[]>()
  for (const spell of spells) byLevel.set(spell.level, [...(byLevel.get(spell.level) ?? []), spell.name])
  return [...byLevel.entries()].sort(([a], [b]) => a - b).map(([level, names]) => ({ level, names }))
}

/**
 * A linha de um recurso em pedaços, para as bolinhas e o branco do lápis virarem desenho: "Inspiração
 * de Bardo d6" (`head`), "4 usos" (`body`), como marcar (`track`) e "recupera em descanso longo"
 * (`tail`). Juntos, com " — " antes do corpo e o fim entre parênteses, dizem o mesmo que o
 * `formatResourceLine` do motor.
 */
export interface ResourceLineParts {
  head: string
  body: string
  track: ResourceDisplay['track']
  tail: string
}

export function resourceLineParts(resource: SheetResource): ResourceLineParts {
  const d = describeResource(resource)
  return {
    head: d.die ? `${d.name} ${d.die}` : d.name,
    body: [d.amount, d.quantity].filter(Boolean).join(' · '),
    track: d.track,
    tail: [d.recharge, ...d.notes].filter(Boolean).join('; '),
  }
}

/** O nível e a escola da magia, com o ritual e a concentração: "1º nível de evocação · concentração". */
export function describeSpellKind(spell: Spell): string {
  return `${spell.level === 0 ? 'truque' : `${spell.level}º nível`} de ${spell.school}`
    + `${spell.ritual ? ' (ritual)' : ''}${spell.concentration ? ' · concentração' : ''}`
}

/** O tempo de conjuração, o alcance, os componentes e a duração, numa linha. */
export function describeSpellFacts(spell: Spell): string {
  return [spell.castingTime, spell.range, spell.components, spell.duration].join(' · ')
}
