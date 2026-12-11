import type { ReactNode } from 'react'
import { cx } from '../cx'

/** A marca da linha: vazia, cheia ou dupla (no D&D, sem proficiência, proficiente e com o bônus dobrado). */
export type PrintMark = 'empty' | 'filled' | 'double'

/**
 * As marcas desenhadas, como as bolinhas do `PrintTrack`: os símbolos ○ ● ◉ não estão nas faixas da
 * Inter que o app carrega, e a fonte de reserva os desenhava em tamanhos diferentes.
 */
function MarkShape({ mark }: { mark: PrintMark }) {
  return (
    <span className="relative inline-block size-2 rounded-full border border-print-ink data-[mark=filled]:bg-print-ink" data-mark={mark}>
      {mark === 'double' && <span className="absolute inset-[1.5px] rounded-full bg-print-ink" />}
    </span>
  )
}

/**
 * Uma linha de lista: a marca, o nome e o número à direita ("● Atletismo (FOR) +5"). O que a marca
 * quer dizer é do sistema (`markLabel`), e vai ao leitor de tela da prévia.
 */
export function PrintRow({ mark, markLabel, label, value, note }: {
  mark?: PrintMark
  markLabel?: string
  label: ReactNode
  value: ReactNode
  /** Depois do nome, miúdo ("(veterano)"). */
  note?: ReactNode
}) {
  return (
    <div className="flex items-baseline justify-between gap-2 py-px text-sheet-body">
      <span className="min-w-0">
        {mark && (
          <span role="img" aria-label={markLabel ?? mark} data-mark={mark} className="mr-1 inline-flex w-3 items-center justify-center">
            <MarkShape mark={mark} />
          </span>
        )}
        {label}
        {note && <span className="text-sheet-small text-print-muted"> {note}</span>}
      </span>
      <span className="shrink-0 font-semibold tabular-nums lining-nums">{value}</span>
    </div>
  )
}

const ALIGN = { left: 'text-left', center: 'text-center', right: 'text-right' } as const

/**
 * A largura mínima de uma coluna. A estreita (a Categoria e os Espaços do inventário) não deixa os
 * títulos se encostarem quando outra coluna toma a largura; a larga (o item) dá onde escrever na linha
 * em branco, quando a tabela ainda não tem o que mostrar e dividiria a largura pelos títulos.
 */
const MIN_WIDTH = { narrow: 'min-w-16', wide: 'min-w-96' } as const

export interface PrintColumn {
  label: string
  align?: keyof typeof ALIGN
  /** A largura mínima da coluna. Sem ela, a largura vem do que a coluna mostra. */
  minWidth?: keyof typeof MIN_WIDTH
  /** O jeito das células da coluna: o bônus em negrito, o atributo na tinta de apoio, as propriedades em letra miúda. */
  cellClassName?: string
}

/** O item com a nota dele, que vai embaixo, de ponta a ponta: o que vale só numa situação (o Dano de Fúria). */
export interface PrintTableRow {
  cells: readonly ReactNode[]
  note?: ReactNode
}

const isTableRow = (row: readonly ReactNode[] | PrintTableRow): row is PrintTableRow => 'cells' in row

/** A nota que tem o que mostrar: o 0 é nota, o vazio não abre linha. */
const hasNote = (note: ReactNode) => note !== undefined && note !== null && note !== false && note !== ''

/** O espaço que não quebra: sem texto, a linha em branco teria só o recuo, e não caberia a letra de quem escreve. */
const NO_BREAK_SPACE = '\u00A0'

/**
 * O grupo de linhas de um item: o filete embaixo, a zebra clara a cada dois e nada partido entre duas
 * folhas. O último item fica sem o filete, porque a tabela acaba nele; a linha em branco (`blank`) fica
 * sempre com ele, que é a linha do lápis: sem ele, a última em branco, fora da zebra, sumia.
 */
const itemClass = (index: number, blank = false) =>
  cx('break-inside-avoid border-b border-print-line/60', !blank && 'last:border-b-0', index % 2 === 1 && 'bg-print-line/20')

/** A célula, com o recuo do cabeçalho, pela linha de base, e o alinhamento e o jeito da coluna dela. */
const cellClass = (column: PrintColumn | undefined) =>
  cx('py-0.5 pr-2 align-baseline tabular-nums first:pl-1 last:pr-1', ALIGN[column?.align ?? 'left'], column?.cellClassName)

/**
 * Uma tabela da ficha (os ataques, as perícias do Ordem, o inventário): o cabeçalho em versalete, na
 * tinta, sobre o filete forte, e uma linha por item, em zebra clara, com os números alinhados
 * (`align: 'right'` na coluna) e as células pela linha de base (a letra miúda não sobe). Cada item é
 * um grupo de linhas (`tbody`), com a nota dele embaixo, e não se parte entre duas folhas: a nota não
 * fica longe do item.
 *
 * Com `minRows`, a tabela tem pelo menos tantas linhas: as que faltam ficam em branco, na mesma zebra,
 * para anotar na mesa. A `dense` tem a entrelinha justa, para uma página com muitas linhas caber na folha.
 */
export function PrintTable({ columns, rows, minRows = 0, dense = false, className }: {
  columns: readonly PrintColumn[]
  rows: readonly (readonly ReactNode[] | PrintTableRow)[]
  minRows?: number
  dense?: boolean
  className?: string
}) {
  const blank = Math.max(0, minRows - rows.length)
  return (
    <table data-dense={dense ? '' : undefined} className={cx('w-full border-collapse text-sheet-body', dense && 'leading-tight', className)}>
      <thead>
        <tr>
          {columns.map((column, i) => (
            <th
              key={i}
              scope="col"
              data-width={column.minWidth}
              className={cx('border-b border-print-ink py-0.5 pr-2 text-sheet-label font-semibold uppercase text-print-ink first:pl-1 last:pr-1', ALIGN[column.align ?? 'left'])}
            >
              {column.minWidth ? <span className={cx('inline-block', MIN_WIDTH[column.minWidth])}>{column.label}</span> : column.label}
            </th>
          ))}
        </tr>
      </thead>
      {rows.map((row, r) => {
        const { cells, note } = isTableRow(row) ? row : { cells: row, note: undefined }
        return (
          <tbody key={r} className={itemClass(r)}>
            <tr>
              {cells.map((cell, c) => (
                <td key={c} className={cellClass(columns[c])}>
                  {cell}
                </td>
              ))}
            </tr>
            {hasNote(note) && (
              <tr data-note="">
                <td colSpan={columns.length} className="pr-1 pb-0.5 pl-4 text-sheet-small text-print-muted">
                  {note}
                </td>
              </tr>
            )}
          </tbody>
        )
      })}
      {Array.from({ length: blank }, (_, i) => (
        <tbody key={`blank-${i}`} data-blank="" className={itemClass(rows.length + i, true)}>
          <tr>
            {columns.map((column, c) => (
              <td key={c} className={cellClass(column)}>
                {c === 0 ? NO_BREAK_SPACE : null}
              </td>
            ))}
          </tr>
        </tbody>
      ))}
    </table>
  )
}
