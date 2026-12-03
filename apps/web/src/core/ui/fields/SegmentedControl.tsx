import { useRef, type KeyboardEvent } from 'react'
import { cx } from '../cx'

export interface SegmentedOption<T extends string> {
  value: T
  label: string
}

export interface SegmentedControlProps<T extends string> {
  /** O nome do grupo, para o leitor de tela ("Entrar ou criar conta", "O que aplicar"). */
  label: string
  options: readonly SegmentedOption<T>[]
  value: T
  onValueChange: (value: T) => void
  /** Só de lugar (margem, largura, grade). */
  className?: string
}

const NEXT: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/**
 * A escolha de dois ou três lados (DESIGN.md, Campos): "Entrar | Criar conta", e Dano, Cura e PV
 * temporários. É um grupo de rádio da WAI-ARIA: o Tab entra no marcado, e as setas marcam o vizinho,
 * dando a volta. O marcado fica em dourado, com a borda e o peso, não só a cor.
 */
export function SegmentedControl<T extends string>({ label, options, value, onValueChange, className }: SegmentedControlProps<T>) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const checkedIndex = options.findIndex(option => option.value === value)
  // Sem nenhum marcado, o primeiro recebe o Tab, para o grupo não sumir do teclado.
  const tabStop = checkedIndex === -1 ? 0 : checkedIndex

  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const step = NEXT[event.key]
    if (!step) return
    event.preventDefault()
    const next = (index + step + options.length) % options.length
    onValueChange(options[next].value)
    buttons.current[next]?.focus()
  }

  return (
    // Cada lado tem a largura do texto e divide a sobra com os outros: em colunas iguais, "PV
    // temporários" quebrava em duas linhas a 390 px. Só quebra quando não cabe mesmo.
    <div
      role="radiogroup"
      aria-label={label}
      className={cx('flex gap-0.5 rounded-control border border-line-strong bg-sunken p-0.5', className)}
    >
      {options.map((option, index) => (
        <button
          key={option.value}
          ref={element => {
            buttons.current[index] = element
          }}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          tabIndex={index === tabStop ? 0 : -1}
          onClick={() => onValueChange(option.value)}
          onKeyDown={event => move(event, index)}
          className={
            'min-h-11 flex-auto rounded-chip border border-transparent px-3 font-sans text-button font-medium text-ink-muted ' +
            'not-aria-checked:hover:text-ink aria-checked:border-accent aria-checked:bg-accent-soft aria-checked:font-semibold aria-checked:text-accent'
          }
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
