import { useId, type ReactNode } from 'react'
import { cx } from '../cx'

export interface RollLineProps {
  /** A jogada ("Espada longa", "Atletismo"). Pode levar um `Badge` ("proficiente"). */
  name: ReactNode
  /** O que rolar ("1d20 +5 · 1d8 +3 cortante"), em algarismos tabulares. */
  formula: ReactNode
  /** A sublinha, menor ("Toque para ver o que rolar e de onde vem"). */
  sub?: ReactNode
  /** O nome em negrito: a linha de ataque, que é uma ação. As de teste ficam no peso do texto. */
  strong?: boolean
  /** Tocar abre a receita (uma folha). Sem ele, a linha só mostra. */
  onOpen?: () => void
  /** O que fica ao lado, fora do botão: a estrela dos favoritos. */
  end?: ReactNode
}

const GRID = 'grid min-h-13 flex-1 grid-cols-[1fr_auto] items-center gap-x-2 gap-y-0.5 py-2.5 text-left font-sans text-body text-ink'

/**
 * A jogada na linha (DESIGN.md, Conteúdo): o nome, a fórmula e a sublinha, com o filete embaixo, dentro
 * de um `Card` de linhas. Tocável, ela é um botão que abre a receita: o nome do botão é a jogada com a
 * fórmula, e a sublinha o descreve.
 */
export function RollLine({ name, formula, sub, strong = false, onOpen, end }: RollLineProps) {
  const id = useId()
  const body = (
    <>
      <span id={`${id}-nome`} className="min-w-0 group-data-strong/line:font-semibold">
        {name}
      </span>
      <span id={`${id}-formula`} className="font-medium tabular-nums lining-nums">
        {formula}
      </span>
      {sub != null && (
        <span id={`${id}-sub`} className="col-span-2 text-meta text-ink-faint">
          {sub}
        </span>
      )}
    </>
  )
  return (
    <div data-strong={strong || undefined} className="group/line flex items-center gap-1 border-b border-line last:border-b-0">
      {onOpen ? (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-labelledby={`${id}-nome ${id}-formula`}
          aria-describedby={sub != null ? `${id}-sub` : undefined}
          onClick={onOpen}
          className={cx(GRID, 'rounded-control')}
        >
          {body}
        </button>
      ) : (
        <div className={GRID}>{body}</div>
      )}
      {end}
    </div>
  )
}
