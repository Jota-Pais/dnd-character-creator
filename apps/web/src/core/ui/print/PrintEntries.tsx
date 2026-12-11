import type { ReactNode } from 'react'
import { cx } from '../cx'

/** Um fato do verbete de regra: "Tempo de Conjuração: 1 ação", "Execução: padrão". */
export interface PrintFact {
  label: string
  value: ReactNode
}

/** O nível do título do verbete: h3 sob o título da seção; h4 sob um subtítulo (a classe, na multiclasse). */
export type PrintEntryLevel = 3 | 4

/**
 * O verbete de regra, como no livro: a magia do D&D e o ritual do Ordem. O nome é o título, na
 * Cormorant; embaixo, a linha em itálico (o nível e a escola; o elemento e o círculo); os fatos, com o
 * rótulo em negrito, lado a lado enquanto cabem na linha (o livro põe um por linha; na coluna da ficha,
 * os curtos dividem a linha, e o longo quebra embaixo dele mesmo); e o texto, em parágrafos
 * (`PrintRuleParagraph`). O cabeçalho não se parte e não fica sozinho no pé da folha nem da coluna: vai
 * junto com o começo do texto.
 */
export function PrintRuleEntry({ title, subtitle, facts = [], level = 3, className, children }: {
  title: ReactNode
  subtitle?: ReactNode
  facts?: readonly PrintFact[]
  level?: PrintEntryLevel
  className?: string
  children?: ReactNode
}) {
  const Heading = level === 4 ? 'h4' : 'h3'
  return (
    <article className={cx('text-sheet-body text-print-ink', className)}>
      <div className="break-inside-avoid break-after-avoid">
        <Heading className="font-title text-sheet-entry text-print-ink">{title}</Heading>{' '}
        {subtitle && <p className="italic text-print-muted">{subtitle}</p>}{' '}
        {facts.length > 0 && (
          <dl className="mt-0.5 flex flex-wrap gap-x-4">
            {facts.map(fact => (
              // O recuo pendente: o valor longo (os componentes) quebra embaixo dele mesmo, não do rótulo.
              <div key={fact.label} className="pl-3 -indent-3">
                <dt className="inline font-semibold">{fact.label}:</dt>{' '}
                <dd className="inline">{fact.value}</dd>{' '}
              </div>
            ))}
          </dl>
        )}
      </div>{' '}
      {children && <div className="mt-1 space-y-1.5">{children}</div>}
    </article>
  )
}

/**
 * Um parágrafo do texto de regra. Com `label`, o rótulo em negrito abre o parágrafo, como no livro: "Em
 * níveis superiores.", "Discente (+3 PE):", "Chamejar:".
 */
export function PrintRuleParagraph({ label, className, children }: { label?: ReactNode; className?: string; children?: ReactNode }) {
  return (
    <p className={className}>
      {label && <strong className="font-semibold">{label}</strong>}
      {label && children ? ' ' : null}
      {children}
    </p>
  )
}

/**
 * O verbete curto, no mesmo ritmo do de regra: a característica de classe, o traço, o talento, a
 * habilidade, o poder. O nome em negrito, a origem e o nível em itálico cinza ao lado, e o texto
 * embaixo. O nome não fica sozinho no pé da folha nem da coluna.
 */
export function PrintFeature({ name, meta, level = 3, className, children }: {
  name: ReactNode
  /** A origem e o nível: "nível 1", "origem", "trilha Graduado, NEX 10%". */
  meta?: ReactNode
  level?: PrintEntryLevel
  className?: string
  children?: ReactNode
}) {
  const Heading = level === 4 ? 'h4' : 'h3'
  return (
    <article className={cx('text-sheet-body text-print-ink', className)}>
      <div className="break-inside-avoid break-after-avoid">
        <Heading className="inline font-sans font-semibold">{name}</Heading>
        {meta && <span className="italic text-print-muted"> · {meta}</span>}
      </div>{' '}
      {children}
    </article>
  )
}
