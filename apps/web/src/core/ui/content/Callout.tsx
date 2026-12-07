import type { ReactNode } from 'react'
import { cx } from '../cx'

export type CalloutTone = 'warning' | 'help'

export interface CalloutProps {
  /** A pendência e o aviso de estado (`warning`), ou a faixa da Ajuda ligada (`help`, dourada). */
  tone?: CalloutTone
  /** O começo em negrito ("Faltam 2 coisas", "Ajuda ligada."). */
  title: ReactNode
  /** O texto que segue o título, na mesma linha. */
  text?: ReactNode
  /** Uma lista embaixo do título, um item por linha (as contas da Ajuda ligada na Revisão). */
  items?: readonly string[]
  /** O que vem embaixo: as pendências com o "Resolver", o botão da sugestão. */
  children?: ReactNode
  className?: string
}

/**
 * A faixa de estado (DESIGN.md, Conteúdo): a borda e o fundo do tom, e o título em negrito. Não é
 * região viva: o aviso que chega depois de uma ação vai numa `LiveRegion` montada antes.
 */
export function Callout({ tone = 'warning', title, text, items, children, className }: CalloutProps) {
  return (
    <div
      data-tone={tone}
      className={cx(
        'grid gap-2 rounded-card border px-3.5 py-3 font-sans text-body text-ink',
        'data-[tone=warning]:border-warning data-[tone=warning]:bg-warning-soft',
        'data-[tone=help]:gap-1.5 data-[tone=help]:border-accent data-[tone=help]:bg-accent-soft',
        className,
      )}
    >
      <p>
        <strong className="font-semibold">{title}</strong>
        {text != null && <> {text}</>}
      </p>
      {items && items.length > 0 && (
        <ul className="grid gap-1 text-small">
          {items.map((item, index) => (
            <li key={`${index}-${item}`}>{item}</li>
          ))}
        </ul>
      )}
      {children}
    </div>
  )
}
