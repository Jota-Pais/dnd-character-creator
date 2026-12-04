import type { Spell } from '@rpg/rules/systems/dnd5e/types/spell'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'

/**
 * A linha de uma magia nas listas do criador: o nível, a escola e as classes que a têm na lista
 * ("2º nível · encantamento · Bardo e Clérigo"). É também o que a busca procura, com o nome.
 */
export function describeSpellLine(spell: Spell): string {
  const level = spell.level === 0 ? 'Truque' : `${spell.level}º nível`
  return `${level} · ${spell.school} · ${joinPt(spell.classes.map(id => getClass(id)?.name ?? id))}`
}
