import { cx } from '../cx'

/**
 * O ornamento (DESIGN.md, Shapes): o filete de `line-strong` com o losango no meio. No máximo um por
 * tela, na ficha pronta. É enfeite, fora do leitor de tela.
 */
export function Ornament({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cx(
        'flex w-40 items-center gap-2.5 text-line-strong',
        'before:h-px before:flex-1 before:bg-current after:h-px after:flex-1 after:bg-current',
        className,
      )}
    >
      <span className="size-2 rotate-45 bg-current" />
    </div>
  )
}
