import type { ReactNode } from 'react'
import { cx } from '../cx'
import { PAGE_WIDTH, type PageSize } from './pageWidth'

export type { PageSize } from './pageWidth'

/**
 * A página (DESIGN.md, Casca): a margem de 16 px, que soma a área segura dos lados e de baixo, e 18 px
 * entre os blocos, centrada no computador. O `className` de quem usa é só de lugar.
 */
export function Page({ size = 'column', className, children }: { size?: PageSize; className?: string; children: ReactNode }) {
  return (
    <div
      data-size={size}
      className={cx(
        'mx-auto grid w-full flex-1 content-start gap-4.5 pt-4',
        'pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]',
        PAGE_WIDTH[size],
        className,
      )}
    >
      {children}
    </div>
  )
}
