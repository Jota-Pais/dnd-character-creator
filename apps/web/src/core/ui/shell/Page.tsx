import type { ReactNode } from 'react'
import { cx } from '../cx'
import { PAGE_WIDTH, type PageSize } from './pageWidth'

export type { PageSize } from './pageWidth'

export interface PageProps {
  size?: PageSize
  /**
   * Ao lado das abas na lateral (o jogo no computador), na mesma linha: a margem da esquerda fica nos
   * 16 px, porque a área segura da esquerda é da coluna das abas, que encosta na borda; e a página
   * encolhe na linha sem estourar (`min-w-0`).
   */
  besideTabs?: boolean
  /** Só de lugar. */
  className?: string
  children: ReactNode
}

/**
 * A página (DESIGN.md, Casca): a margem de 16 px, que soma a área segura dos lados e de baixo, e 18 px
 * entre os blocos, centrada no computador. O `className` de quem usa é só de lugar.
 */
export function Page({ size = 'column', besideTabs = false, className, children }: PageProps) {
  return (
    <div
      data-size={size}
      className={cx(
        'mx-auto grid w-full flex-1 content-start gap-4.5 pt-4',
        'pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))]',
        besideTabs ? 'min-w-0 pl-4' : 'pl-[max(1rem,env(safe-area-inset-left))]',
        PAGE_WIDTH[size],
        className,
      )}
    >
      {children}
    </div>
  )
}
