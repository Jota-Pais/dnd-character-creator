import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cx } from '../cx'
import { useDisclosure } from './useDisclosure'

export interface DisclosureProps {
  /** O que o botão mostra, com o verbo: "Ver as características dos próximos níveis". Não muda aberto. */
  label: string
  /** O que abre embaixo do botão. */
  children: ReactNode
  defaultOpen?: boolean
  /** Só de lugar. */
  className?: string
}

/**
 * O "ver mais" (DESIGN.md, Navegação): o botão de texto em dourado, com a seta que vira, e o
 * conteúdo logo embaixo. O estado é o `aria-expanded`, e o rótulo fica o mesmo, aberto ou fechado.
 * Quando o botão e o texto ficam longe um do outro (o "?" no canto do cartão), use `useDisclosure`
 * com o `HelpButton`.
 */
export function Disclosure({ label, children, defaultOpen = false, className }: DisclosureProps) {
  const { button, panel } = useDisclosure(defaultOpen)
  return (
    <div className={cx('font-sans', className)}>
      <button
        type="button"
        {...button}
        className="group inline-flex min-h-11 items-center gap-1.5 text-left text-button font-medium text-accent underline-offset-4 hover:underline"
      >
        {label}
        <ChevronDown
          size={18}
          strokeWidth={1.75}
          className="shrink-0 group-aria-expanded:rotate-180 motion-safe:transition-transform motion-safe:duration-150"
        />
      </button>
      <div {...panel} className="pt-1">
        {children}
      </div>
    </div>
  )
}
