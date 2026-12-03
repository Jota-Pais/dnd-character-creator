import type { ReactNode } from 'react'
import { cx } from '../cx'

/**
 * A largura da página no computador (DESIGN.md, Layout). `column`: a coluna de até 40rem da galeria e
 * das etapas. `wide`: a do que se divide em colunas (o jogo, o criador com a lista de etapas ao lado),
 * ponto de partida que a C6 confere. No celular, as duas ocupam a tela.
 */
export type PageSize = 'column' | 'wide'

const SIZE: Record<PageSize, string> = {
  column: 'md:max-w-160',
  wide: 'md:max-w-3xl lg:max-w-5xl',
}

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
        SIZE[size],
        className,
      )}
    >
      {children}
    </div>
  )
}
