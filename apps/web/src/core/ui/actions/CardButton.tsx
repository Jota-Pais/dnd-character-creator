import { useId, type ComponentProps, type ReactNode } from 'react'
import { cx } from '../cx'

export interface CardButtonProps extends Omit<ComponentProps<'button'>, 'children' | 'disabled' | 'name'> {
  /** O que vem à esquerda, decorativo: o emblema do sistema. */
  icon?: ReactNode
  /** O nome, que é o nome do botão ("D&D 5e"). */
  name: ReactNode
  /** A linha embaixo do nome: o que a escolha é. Vai na descrição do botão. */
  line?: ReactNode
}

/**
 * O cartão que é um botão (DESIGN.md, Ações): a folha "Novo personagem", um sistema por cartão, com
 * o emblema, o nome e a linha. O toque faz a ação na hora, sem marcar nada: por isso não tem o
 * marcador nem o `role="radio"` da `Option`, que é escolha. O `className` de quem usa é só de lugar.
 */
export function CardButton({ icon, name, line, type = 'button', className, ...rest }: CardButtonProps) {
  const id = useId()
  return (
    <button
      type={type}
      aria-labelledby={`${id}-nome`}
      aria-describedby={line != null ? `${id}-linha` : undefined}
      className={cx(
        'flex w-full items-start gap-3 rounded-card border border-line bg-surface px-3.5 py-3 text-left font-sans text-body text-ink',
        'hover:border-line-strong',
        className,
      )}
      {...rest}
    >
      {icon != null && <span className="mt-0.5 shrink-0">{icon}</span>}
      <span className="grid min-w-0 gap-0.5">
        <span id={`${id}-nome`} className="font-semibold">
          {name}
        </span>
        {line != null && (
          <span id={`${id}-linha`} className="text-small text-ink-muted">
            {line}
          </span>
        )}
      </span>
    </button>
  )
}
