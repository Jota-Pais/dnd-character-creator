import type { Spell } from '@rpg/rules/systems/dnd5e/types/spell'
import { stripInlineBold } from '@rpg/rules/systems/dnd5e/utils/ruleText'
import { firstSentence } from '../../../../../core/utils/firstSentence'
import { formatSpellDuration } from '../../../presentation/spellDuration'

/*
 * O que a etapa Magias diz de cada magia: a linha da lista, o resumo e o que a folha do "Ler" mostra.
 * Tudo sai do texto da magia (spells.json), sem conta.
 */

/** "1º nível · evocação · concentração"; no truque, sem o nível, que a seção já diz. É também o que a busca procura. */
export function describeSpellOptionLine(spell: Spell): string {
  return [
    spell.level === 0 ? null : `${spell.level}º nível`,
    spell.school,
    spell.concentration ? 'concentração' : null,
    spell.ritual ? 'ritual' : null,
  ].filter(Boolean).join(' · ')
}

/**
 * O que a magia faz, em uma frase: a primeira do texto do livro, embaixo da linha. O texto inteiro
 * fica a um toque, no "Ler".
 */
export function summarizeSpell(spell: Spell): string {
  const paragraph = spell.description.split('\n').find(line => line.trim() !== '' && !line.startsWith('## ')) ?? ''
  return firstSentence(stripInlineBold(paragraph.replace(/^- /, '')))
}

/** O tipo da magia na folha: "Truque de evocação", "1º nível de abjuração (ritual)". */
export function describeSpellKind(spell: Spell): string {
  const kind = spell.level === 0 ? `Truque de ${spell.school}` : `${spell.level}º nível de ${spell.school}`
  return spell.ritual ? `${kind} (ritual)` : kind
}

/** O que se lê antes de conjurar, na folha: o tempo, o alcance, os componentes e a duração. */
export function describeSpellRows(spell: Spell): { label: string; value: string }[] {
  return [
    { label: 'Tempo de conjuração', value: spell.castingTime },
    { label: 'Alcance', value: spell.range },
    { label: 'Componentes', value: spell.components },
    { label: 'Duração', value: formatSpellDuration(spell) },
  ]
}
