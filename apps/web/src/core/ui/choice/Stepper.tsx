import { Minus, Plus } from 'lucide-react'
import { Button } from '../actions/Button'
import { cx } from '../cx'

export interface StepperProps {
  /** O que o número é ("Nível"): o nome do grupo e o que o leitor de tela diz com o número novo. */
  label: string
  value: number
  min: number
  max: number
  onValueChange: (value: number) => void
  /** O nome do "−" ("Diminuir o nível") e o do "+" ("Aumentar o nível"). */
  decreaseLabel: string
  increaseLabel: string
  /**
   * Como o número aparece e é dito, quando não é ele mesmo: o NEX anda pelos degraus da tabela, então
   * o valor é a posição neles, e a tela mostra "35%".
   */
  format?: (value: number) => string
  /**
   * O id do texto à vista que diz por que o "−" ou o "+" se apagou (o mínimo, o máximo, os pontos que
   * acabaram): entra no `aria-describedby` do botão, e o leitor de tela o diz com ele. Quem usa só o
   * passa com o botão apagado.
   */
  decreaseDescribedBy?: string
  increaseDescribedBy?: string
  className?: string
}

/**
 * O "−", o número e o "+" (DESIGN.md, Escolha), com o nome em cada botão. No limite, o botão se apaga
 * e continua no lugar, com o foco. O número novo é dito numa região viva que existe desde o começo,
 * com o nome antes ("Nível 3"), e nunca ao montar.
 */
export function Stepper({
  label,
  value,
  min,
  max,
  onValueChange,
  decreaseLabel,
  increaseLabel,
  format,
  decreaseDescribedBy,
  increaseDescribedBy,
  className,
}: StepperProps) {
  return (
    <div role="group" aria-label={label} className={cx('inline-flex items-center gap-2 font-sans', className)}>
      <Button
        aria-label={decreaseLabel}
        aria-describedby={decreaseDescribedBy}
        disabled={value <= min}
        onClick={() => onValueChange(Math.max(min, value - 1))}
      >
        <Minus size={18} strokeWidth={1.75} />
      </Button>
      <output aria-live="polite" className="min-w-7 text-center text-body font-semibold text-ink tabular-nums">
        <span className="sr-only">{label} </span>
        {format ? format(value) : value}
      </output>
      <Button
        aria-label={increaseLabel}
        aria-describedby={increaseDescribedBy}
        disabled={value >= max}
        onClick={() => onValueChange(Math.min(max, value + 1))}
      >
        <Plus size={18} strokeWidth={1.75} />
      </Button>
    </div>
  )
}
