import { useId, type ReactNode } from 'react'
import { blockWhenDisabled } from '../actions/disabledClick'
import { cx } from '../cx'

export interface SwitchProps {
  /** O que liga, à esquerda da chave: o nome dela, e o toque nele também liga. */
  label: ReactNode
  /** A linha de baixo, ligada à chave pelo `aria-describedby`: a regra, o motivo do apagado. */
  description?: ReactNode
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  /** Apagada, como no `Button`: focável, anunciada e sem efeito. O motivo vai na `description`. */
  disabled?: boolean
  /** Só de lugar (margem, largura, grade). */
  className?: string
}

/**
 * A chave (DESIGN.md, Campos): `role="switch"`, desenhada com 46 × 28 numa linha de 48 px. O alvo do
 * toque é o botão inteiro, de 44 px, e o rótulo também liga. A bolinha corre 18 px em 200 ms, só com
 * movimento.
 */
export function Switch({ label, description, checked, onCheckedChange, disabled = false, className }: SwitchProps) {
  const id = useId()
  const labelId = `${id}-rotulo`
  const descriptionId = `${id}-descricao`
  return (
    <div className={cx('flex min-h-12 items-center justify-between gap-3 font-sans', className)}>
      <div className="min-w-0 py-2">
        <label id={labelId} htmlFor={id} className="text-body text-ink">
          {label}
        </label>
        {description && (
          <p id={descriptionId} className="text-meta text-ink-faint">
            {description}
          </p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={description ? descriptionId : undefined}
        aria-disabled={disabled || undefined}
        onClick={blockWhenDisabled(disabled, () => onCheckedChange(!checked))}
        className="group grid min-h-11 w-12 shrink-0 place-items-center rounded-control aria-disabled:cursor-default aria-disabled:opacity-50"
      >
        <span
          aria-hidden="true"
          className="relative h-7 w-11.5 rounded-full border border-line-strong bg-sunken group-aria-checked:border-accent group-aria-checked:bg-accent"
        >
          <span className="absolute top-0.75 left-0.75 size-5 rounded-full bg-ink-faint ease-out group-aria-checked:translate-x-4.5 group-aria-checked:bg-on-accent motion-safe:transition-transform motion-safe:duration-200" />
        </span>
      </button>
    </div>
  )
}
