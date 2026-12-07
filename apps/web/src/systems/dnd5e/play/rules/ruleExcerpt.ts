import { stripInlineBold } from '@rpg/rules/systems/dnd5e/utils/ruleText'
import { firstSentence } from '../../../../core/utils/firstSentence'

/** O tamanho da linha de baixo, em caracteres: duas linhas no celular, como o `clip` do protótipo. */
export const EXCERPT_LENGTH = 90

/**
 * A linha de baixo de uma regra na lista: a primeira frase do texto (o do livro ou o resumo dos dados),
 * sem o título de seção, o marcador de lista e o negrito do `RuleText`, cortada na última palavra que
 * cabe, com reticências. O texto inteiro fica a um toque, na folha. Null sem texto.
 */
export function ruleExcerpt(text: string): string | null {
  const paragraph = text
    .split('\n')
    .map(line => line.trim())
    .find(line => line !== '' && !line.startsWith('## '))
  if (!paragraph) return null
  const sentence = firstSentence(stripInlineBold(paragraph.replace(/^- /, '')))
  if (sentence.length <= EXCERPT_LENGTH) return sentence
  const space = sentence.lastIndexOf(' ', EXCERPT_LENGTH - 1)
  const cut = sentence.slice(0, space > 0 ? space : EXCERPT_LENGTH - 1)
  return `${cut.replace(/[\s,;:–-]+$/u, '')}…`
}

/** Os parágrafos de uma regra como o `RuleText` os lê: um por linha, cada um um item de lista. */
export function asBulletList(paragraphs: readonly string[]): string {
  return paragraphs.map(paragraph => `- ${paragraph}`).join('\n')
}
