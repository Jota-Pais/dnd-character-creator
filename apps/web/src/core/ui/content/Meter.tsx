import { cx } from '../cx'

/** A faixa do valor, que dá a cor: `ok` (verde), `mid` (laranja) e `low` (vermelho). Quem usa decide. */
export type MeterBand = 'ok' | 'mid' | 'low'

export interface MeterProps {
  /** O nome da barra ("Pontos de vida"). */
  label: string
  value: number
  min?: number
  max: number
  band?: MeterBand
  /** O valor por extenso, se o número sozinho não diz ("12 de 20 PV"). */
  valueText?: string
  className?: string
}

/**
 * A barra de um valor dentro de uma faixa (DESIGN.md, Conteúdo): `role="meter"`, com o valor, o mínimo
 * e o máximo. A cor vem de `data-band`, e a barra cresce por `scaleX` a partir da esquerda, só com
 * movimento.
 */
export function Meter({ label, value, min = 0, max, band = 'ok', valueText, className }: MeterProps) {
  const clamped = Math.min(max, Math.max(min, value))
  const fraction = max > min ? (clamped - min) / (max - min) : 0
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={valueText}
      data-band={band}
      className={cx('group/meter h-2 overflow-hidden rounded-full bg-raised', className)}
    >
      <span
        className={cx(
          'block h-full origin-left bg-success ease-out',
          'group-data-[band=mid]/meter:bg-warning group-data-[band=low]/meter:bg-danger',
          'motion-safe:transition-transform motion-safe:duration-300',
        )}
        style={{ transform: `scaleX(${fraction})` }}
      />
    </div>
  )
}
