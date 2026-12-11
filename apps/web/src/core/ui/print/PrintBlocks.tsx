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
 * O título de um bloco dentro da seção, um degrau abaixo do dela: a classe na multiclasse, a origem
 * dos recursos, o talento das magias. Não fica sozinho no pé da folha.
 */
export function PrintSubheading({ children }: { children: ReactNode }) {
  return <h3 className="mt-1 break-after-avoid font-sans text-sheet-body font-semibold text-print-ink first:mt-0">{children}</h3>
}

/**
 * A legenda de um grupo de linhas ("Manobras (nv 3)"), em versalete miúdo na tinta de apoio, como o
 * rótulo do número em caixa. É legenda, não cabeçalho: pode vir logo abaixo do título da seção, sem
 * um título de bloco no meio.
 */
export function PrintLabel({ children }: { children: ReactNode }) {
  return <p className="mt-1 text-sheet-label font-semibold uppercase text-print-muted first:mt-0">{children}</p>
}

/**
 * O aviso que não trava a ficha (a magia repetida, a escolha a mais, a armadura sem proficiência),
 * com o filete à esquerda, como a `Note` da tela, na tinta da página e sem ícone: a ficha vai para a
 * mesa, e o aviso vai junto. Não se parte entre duas folhas.
 */
export function PrintAlert({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={cx('my-1 break-inside-avoid border-l-2 border-print-ink py-0.5 pl-2', className)}>{children}</p>
}

/**
 * Um verbete de texto corrido: o nome em negrito, a meta ao lado e o texto na mesma linha ("Fúria
 * (nv 1). No seu turno…"). É também o "rótulo: valor", com os dois-pontos no nome ("Idiomas: Comum,
 * Orc"; "1 reação: …").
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
