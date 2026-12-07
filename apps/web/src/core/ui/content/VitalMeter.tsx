import type { ReactNode } from 'react'
import { cx } from '../cx'
import { Meter, type MeterBand } from './Meter'

/**
 * O retorno de uma mudança no valor: o número acende na cor (`danger` no dano, `success` na cura) e
 * pulsa. A `key` nova a cada mudança reinicia o pulso; `null` apaga.
 */
export type VitalFlash = { tone: 'danger' | 'success'; key: number }

export interface VitalMeterProps {
  /** O nome da barra, para o leitor de tela ("Pontos de vida"). */
  label: string
  value: number
  max: number
  /** A unidade, depois do máximo ("PV"). */
  unit: string
  band: MeterBand
  /** O valor por extenso, na barra ("9 de 14 PV"). */
  valueText: string
  flash?: VitalFlash | null
  /** O topo encolhido ao rolar: o número desce de `display` para `stat`. */
  compact?: boolean
  /** Logo depois do máximo, pequeno: os PV temporários, o ajuste do máximo. */
  aside?: ReactNode
  /** À direita da barra: os botões do valor (o "−" e o "+" do PV). */
  actions?: ReactNode
  /** Embaixo, numa linha pequena: o estado ("PV baixo", "Morrendo"), o corte da exaustão. */
  children?: ReactNode
  'data-testid'?: string
}

/**
 * O valor vital do topo do jogo (DESIGN.md, Conteúdo): o número em `display`, com o máximo e a
 * unidade ao lado, a barra (`Meter`) e os botões que mudam o valor. O número pulsa na mudança só com
 * movimento; com "reduzir movimento", fica só a cor. Quem anuncia a mudança é a tela (o
 * `ChangeAnnouncer`): o número sozinho não fala. O número leva `data-testid` com `-value` no fim.
 */
export function VitalMeter({
  label,
  value,
  max,
  unit,
  band,
  valueText,
  flash = null,
  compact = false,
  aside,
  actions,
  children,
  'data-testid': testId,
}: VitalMeterProps) {
  return (
    <div data-testid={testId} data-compact={compact ? '' : undefined} className="group/vital grid gap-1 font-sans">
      <div className="flex min-w-0 items-center gap-3">
        <p className="shrink-0 whitespace-nowrap">
          <span
            key={flash?.key ?? 'idle'}
            data-flash={flash?.tone}
            data-testid={testId ? `${testId}-value` : undefined}
            className={cx(
              'inline-block font-title text-display font-semibold text-ink tabular-nums lining-nums',
              'group-data-compact/vital:text-stat',
              'data-[flash=danger]:text-danger data-[flash=success]:text-success motion-safe:data-flash:animate-hp-flash',
            )}
          >
            {value}
          </span>
          <span className="text-small text-ink-faint tabular-nums"> / {max} {unit}</span>
          {aside}
        </p>
        <Meter label={label} value={value} max={max} band={band} valueText={valueText} className="min-w-8 flex-1" />
        {actions && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-x-3 text-meta">{children}</div>}
    </div>
  )
}
