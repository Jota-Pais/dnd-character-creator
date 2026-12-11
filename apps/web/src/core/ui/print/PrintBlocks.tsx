import type { ReactNode } from 'react'
import { cx } from '../cx'

/**
 * Uma seção da ficha impressa: o título na Cormorant, em versalete, com o filete embaixo, e o
 * conteúdo. O título se acha de relance sem gastar tinta. A seção curta não se parte entre duas
 * folhas; a de texto corrido (`flow`: as características, as magias) continua na folha seguinte, e,
 * com `columns`, corre em duas colunas, para a linha ter a medida que se lê (uns 57 caracteres, contra
 * os 118 da folha inteira).
 */
export function PrintSection({ title, aside, flow = false, columns = false, className, children }: {
  title: string
  /** O que fica à direita do título ("DT base 23"). */
  aside?: ReactNode
  flow?: boolean
  /** O texto em duas colunas: os verbetes das magias, dos rituais e das características. */
  columns?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <section data-flow={flow ? '' : undefined} className={cx(!flow && 'break-inside-avoid', className)}>
      {/* O título nunca fica sozinho no pé da folha: ele vai junto com o começo do conteúdo. */}
      <div className="mb-2 flex break-after-avoid items-baseline justify-between gap-3 border-b border-print-ink pb-0.5">
        <h2 className="font-title text-sheet-heading uppercase text-print-ink">{title}</h2>
        {aside && <span className="text-sheet-small text-print-muted">{aside}</span>}
      </div>
      {columns ? <div data-columns="" className="columns-2 gap-x-6 space-y-2.5">{children}</div> : children}
    </section>
  )
}

const COLS = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
  6: 'grid-cols-6',
} as const

/** As colunas da página (os seis atributos, os números, as duas colunas de listas). */
export function PrintGrid({ cols, className, children }: { cols: keyof typeof COLS; className?: string; children: ReactNode }) {
  return <div className={cx('grid gap-2', COLS[cols], className)}>{children}</div>
}

/**
 * Um verbete de texto corrido: o nome em negrito, a meta ao lado e o texto na mesma linha ("Fúria
 * (nv 1). No seu turno…").
 */
export function PrintEntry({ term, meta, className, children }: {
  term: ReactNode
  meta?: ReactNode
  className?: string
  children?: ReactNode
}) {
  // O 0 também é texto: `{children && …}` o mostraria sem o espaço antes.
  const hasText = children !== undefined && children !== null && children !== false && children !== ''
  return (
    <p className={cx('text-sheet-body text-print-ink', className)}>
      <strong className="font-semibold">{term}</strong>
      {meta && <span className="text-print-muted"> {meta}</span>}
      {hasText && <> {children}</>}
    </p>
  )
}

/** A letra miúda: a conta da CA, a legenda das marcas, o que vale só às vezes. */
export function PrintNote({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={cx('text-sheet-small text-print-muted', className)}>{children}</p>
}
