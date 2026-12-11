import type { ReactNode } from 'react'
import { cx } from '../cx'

/**
 * Um número em caixa (um atributo, a CA, os PV, a Defesa): o nome em cima, em versalete, o número
 * grande e, embaixo, a letra miúda (o modificador, a conta). Com `fill`, a caixa ganha a linha para o
 * lápis ("Atuais").
 */
export function PrintStat({ label, value, note, fill, className }: {
  label: string
  value: ReactNode
  note?: ReactNode
  /** O nome da linha para o lápis embaixo do número ("Atuais"). */
  fill?: string
  className?: string
}) {
  return (
    <div className={cx('break-inside-avoid rounded-chip border border-print-ink px-2 py-1 text-center', className)}>
      <p className="text-sheet-label uppercase text-print-muted">{label}</p>
      <p className="font-title text-sheet-stat font-semibold text-print-ink tabular-nums lining-nums">{value}</p>
      {note && <p className="text-sheet-small text-print-muted tabular-nums">{note}</p>}
      {fill && (
        <p className="mt-0.5 text-left text-sheet-small text-print-muted">
          {fill}: <PrintBlank />
        </p>
      )}
    </div>
  )
}

/**
 * Um valor com nome, sobre a linha (a Origem, a Classe, a Tendência). Sem valor, a linha fica para o
 * lápis; `lines` dá mais linhas em branco embaixo (sem uso nas fichas desde que a parte de personagem saiu).
 */
export function PrintField({ label, value, lines = 0, className }: {
  label: string
  value?: ReactNode
  lines?: number
  className?: string
}) {
  return (
    <div className={cx('break-inside-avoid', className)}>
      <div className="flex min-w-0 items-baseline gap-2 border-b border-print-faint pb-0.5">
        <span className="shrink-0 text-sheet-label uppercase text-print-muted">{label}</span>
        <span className="min-h-[1.4em] min-w-0 font-semibold text-print-ink">{value}</span>
      </div>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="h-[1.6em] border-b border-print-faint" />
      ))}
    </div>
  )
}

const BLANK = { short: 'w-12', medium: 'w-24', long: 'w-40' } as const

/**
 * O espaço em branco no meio da frase, para o lápis ("PV atual: ____ / 29"). Na célula de uma tabela
 * (`cell`), só a linha, sem a altura: com 1,1em, o branco passaria da entrelinha justa da tabela densa
 * e deixaria cada linha dela mais alta.
 */
export function PrintBlank({ size = 'short', cell = false }: { size?: keyof typeof BLANK; cell?: boolean }) {
  return (
    <span
      data-size={size}
      data-cell={cell ? '' : undefined}
      className={cx('inline-block border-b border-print-faint', !cell && 'h-[1.1em] align-baseline', BLANK[size])}
    />
  )
}

/**
 * Bolinhas para marcar a lápis: os espaços de magia, os usos de um recurso, os testes contra a morte.
 * O nome e a conta vão ao leitor de tela da prévia ("Espaços de 1º nível: 4").
 */
export function PrintTrack({ count, label }: { count: number; label: string }) {
  return (
    <span role="img" aria-label={`${label}: ${count}`} className="inline-flex flex-wrap items-center gap-1 align-middle">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="inline-block size-2.5 rounded-full border border-print-ink" />
      ))}
    </span>
  )
}
