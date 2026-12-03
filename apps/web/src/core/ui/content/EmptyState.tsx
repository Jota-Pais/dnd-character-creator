import type { ReactNode } from 'react'
import { cx } from '../cx'

/**
 * O vazio (DESIGN.md, Conteúdo): uma frase e, quando há o que fazer, a ação ("Criar meu primeiro
 * personagem"). Nunca um tutorial: a frase diz o que falta e a ação resolve.
 */
export function EmptyState({ children, action, className }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx('grid justify-items-center gap-3 rounded-card border border-dashed border-line p-4.5 text-center font-sans text-small text-ink-faint', className)}>
      <p>{children}</p>
      {action}
    </div>
  )
}
