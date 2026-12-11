import type { ReactNode } from 'react'
import { SystemEmblem, type EmblemId } from '../content/SystemEmblem'

/**
 * A página da ficha impressa (DESIGN.md, Ficha impressa): uma folha A4 (794 px a 96 dpi) de papel
 * branco, com a tinta de impressão e as fontes do app. Na tela, a prévia fica sobre o fundo escuro,
 * com sombra; na impressão, o `@media print` do index.css (pela classe `print-sheet`) tira a sombra,
 * o raio e o recuo, e a margem da folha é a do `@page`. Os dois sistemas usam a mesma página: o que
 * muda é o emblema do cabeçalho.
 *
 * Com `firstPage`, a primeira página reserva a altura de uma folha, com o cabeçalho dentro (a ficha
 * do Ordem, em duas páginas, como a Ficha de Agente): o resto (`children`) começa na folha seguinte.
 * A reserva é uma altura mínima, sem quebra forçada: a página 1 que transborda (muitos ataques)
 * continua na folha do transbordo, e a quebra forçada empurraria a página 2 para uma terceira folha
 * quase em branco. São 270 mm, dentro dos 273 mm de altura útil do A4 com a margem do `@page`; por
 * isso, com `firstPage`, nada vai acima dela: a margem do cabeçalho de fora somava 4 mm, passava da
 * folha e empurrava a página 2 para baixo.
 */
export function PrintLayout({ header, firstPage, children }: {
  header: ReactNode
  /** A primeira página, numa folha reservada, com o cabeçalho em cima. */
  firstPage?: ReactNode
  children: ReactNode
}) {
  return (
    <article className="print-sheet mx-auto w-[794px] shrink-0 rounded-card bg-paper p-8 font-sans text-sheet-body text-print-ink shadow-pop">
      {firstPage === undefined && header}
      <div className={firstPage === undefined ? 'mt-4 grid gap-3' : 'grid gap-3'}>
        {firstPage !== undefined && (
          <div data-first-page="" className="print:min-h-[270mm]">
            {header}
            <div className="mt-4 grid gap-3">{firstPage}</div>
          </div>
        )}
        {children}
      </div>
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
