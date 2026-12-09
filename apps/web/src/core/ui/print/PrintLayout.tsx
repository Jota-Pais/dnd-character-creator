import type { ReactNode } from 'react'
import { SystemEmblem, type EmblemId } from '../content/SystemEmblem'

/**
 * A página da ficha impressa (DESIGN.md, Ficha impressa): uma folha A4 (794 px a 96 dpi) de papel
 * branco, com a tinta de impressão e as fontes do app. Na tela, a prévia fica sobre o fundo escuro,
 * com sombra; na impressão, o `@media print` do index.css (pela classe `print-sheet`) tira a sombra,
 * o raio e o recuo, e a margem da folha é a do `@page`. Os dois sistemas usam a mesma página: o que
 * muda é o emblema do cabeçalho.
 */
export function PrintLayout({ header, children }: { header: ReactNode; children: ReactNode }) {
  return (
    <article className="print-sheet mx-auto w-[794px] shrink-0 rounded-card bg-paper p-8 font-sans text-sheet-body text-print-ink shadow-pop">
      {header}
      <div className="mt-4 grid gap-3">{children}</div>
    </article>
  )
}

/**
 * O cabeçalho da ficha: o nome em título, as linhas de baixo (a raça, a classe e o nível; a origem e
 * o NEX) e, no canto, o emblema com o nome do sistema na tinta da página e o que mais o sistema puser
 * ali (a linha do jogador).
 */
export function PrintHeader({ name, lines = [], emblem, system, aside }: {
  name: ReactNode
  lines?: readonly ReactNode[]
  emblem: EmblemId
  /** O nome do sistema ao lado do emblema ("D&D 5e", "Ordem Paranormal"). */
  system: string
  aside?: ReactNode
}) {
  return (
    <header className="flex items-start justify-between gap-6 border-b-2 border-print-ink pb-2">
      <div className="min-w-0">
        <h1 className="font-title text-sheet-name font-semibold text-print-ink">{name}</h1>
        {lines.map((line, i) => (
          <p key={i} className="text-sheet-small text-print-muted">
            {line}
          </p>
        ))}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5 text-right">
        <p className="flex items-center gap-1.5 text-sheet-label font-semibold uppercase text-print-ink">
          <SystemEmblem emblem={emblem} size={16} tone="ink" />
          {system}
        </p>
        {aside}
      </div>
    </header>
  )
}
