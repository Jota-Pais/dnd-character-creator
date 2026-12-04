import { useId, type ReactNode } from 'react'
import { cx } from '../../../../../core/ui/cx'

/**
 * Um bloco da etapa com o rótulo em cima, em maiúsculas pequenas (o `eyebrow` do protótipo): "Você
 * ganha no 1º nível", "Nos próximos níveis", "Escolhas por nível". O rótulo é o título da seção, para
 * o leitor de tela andar por elas.
 */
export function StepSection({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={cx('grid gap-3', className)}>
      <h3 id={id} className="font-sans text-eyebrow text-ink-faint uppercase">
        {title}
      </h3>
      {children}
    </section>
  )
}
