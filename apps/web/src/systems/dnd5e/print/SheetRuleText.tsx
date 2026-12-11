import { RuleText } from '../ui/RuleText'

/**
 * O texto de regra do livro (o talento, a magia), com os parágrafos, as listas e os títulos de seção
 * ("Descrição", "Em níveis superiores") na tinta da página. Fica no D&D: é o formato do texto dos
 * dados dele (o `RuleText`), que o núcleo não conhece.
 */
export function SheetRuleText({ text }: { text: string }) {
  return <RuleText text={text} headingClassName="mt-1.5 text-sheet-label font-semibold uppercase text-print-muted first:mt-0" />
}
