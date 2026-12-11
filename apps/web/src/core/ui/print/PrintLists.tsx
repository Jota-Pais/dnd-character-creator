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

export interface PrintColumn {
  label: string
  align?: keyof typeof ALIGN
}

/**
 * Uma tabela da ficha (os ataques, as perícias do Ordem, o inventário): o cabeçalho em versalete, na
 * tinta, sobre o filete forte, e uma linha por item, em zebra clara, com os números alinhados
 * (`align: 'right'` na coluna). A linha não se parte entre duas folhas.
 */
export function PrintTable({ columns, rows, className }: {
  columns: readonly PrintColumn[]
  rows: readonly (readonly ReactNode[])[]
  className?: string
}) {
  return (
    <table className={cx('w-full border-collapse text-sheet-body', className)}>
      <thead>
        <tr>
          {columns.map((column, i) => (
            <th
              key={i}
              scope="col"
              className={cx('border-b border-print-ink py-0.5 pr-2 text-sheet-label font-semibold uppercase text-print-ink first:pl-1 last:pr-1', ALIGN[column.align ?? 'left'])}
            >
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, r) => (
          <tr key={r} className="break-inside-avoid border-b border-print-line/60 last:border-b-0 even:bg-print-line/20">
            {row.map((cell, c) => (
              <td key={c} className={cx('py-0.5 pr-2 align-top tabular-nums first:pl-1 last:pr-1', ALIGN[columns[c]?.align ?? 'left'])}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
