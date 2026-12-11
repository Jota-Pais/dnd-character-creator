import type { ReactNode } from 'react'
import { cx } from '../../../core/ui/cx'
import { RuleText } from '../ui/RuleText'

/**
 * As peças da ficha impressa do D&D que o núcleo (core/ui/print) ainda não tem, montadas com os
 * tokens de impressão. São candidatas a subir para o núcleo: o Ordem tem os mesmos blocos.
 */

/**
 * O título de um bloco dentro da seção: a classe na multiclasse, a origem dos recursos, o talento que
 * ensina magias. Um cabeçalho de verdade (h3, sob o h2 da seção), no corpo da ficha em negrito.
 */
export function SheetSubheading({ children }: { children: ReactNode }) {
  return <h3 className="mt-1 break-after-avoid font-sans text-sheet-body font-semibold text-print-ink first:mt-0">{children}</h3>
}

/**
 * O nome miúdo de um grupo de escolhas ("Manobras (nv 3)"), em versalete, como o rótulo do número em
 * caixa. É legenda, não cabeçalho: na classe única ele viria logo abaixo do h2 da seção, sem o h3.
 */
export function SheetLabel({ children }: { children: ReactNode }) {
  return <p className="mt-1 text-sheet-label font-semibold uppercase text-print-muted first:mt-0">{children}</p>
}

/** O rótulo e o valor na mesma linha ("Armaduras: Leves, Médias"), com o rótulo em negrito, como os fatos da magia. */
export function LabeledLine({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p>
      <strong className="font-semibold">{label}:</strong> {children}
    </p>
  )
}

/**
 * O aviso que não trava (a magia repetida, a escolha a mais, a armadura sem proficiência), com o
 * filete à esquerda, como a `Note` da Revisão: a ficha vai para a mesa, e o aviso vai junto.
 */
export function SheetAlert({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={cx('my-1 break-inside-avoid border-l-2 border-print-ink py-0.5 pl-2', className)}>{children}</p>
}

/**
 * O texto de regra do livro (o talento, a magia), com os parágrafos, as listas e os títulos de seção
 * ("Descrição", "Em níveis superiores") na tinta da página.
 */
export function SheetRuleText({ text }: { text: string }) {
  return <RuleText text={text} headingClassName="mt-1.5 text-sheet-label font-semibold uppercase text-print-muted first:mt-0" />
}
