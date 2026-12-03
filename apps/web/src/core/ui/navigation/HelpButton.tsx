import { CircleHelp } from 'lucide-react'
import { IconButton, type IconButtonProps } from '../actions/IconButton'
import { cx } from '../cx'

export type HelpButtonProps = Omit<IconButtonProps, 'children'>

/**
 * O "?" (DESIGN.md, Navegação: o `Disclosure`): o botão de ícone que mostra e esconde a explicação,
 * com o nome do que ela explica ("O que é: Esquivar"). Recebe o `button` do `useDisclosure`, e o
 * texto, com o `panel`, fica onde a tela pede. Aberto, fica dourado.
 */
export function HelpButton({ className, ...rest }: HelpButtonProps) {
  return (
    <IconButton
      className={cx('aria-expanded:bg-surface aria-expanded:text-accent aria-expanded:hover:text-accent', className)}
      {...rest}
    >
      <CircleHelp size={22} strokeWidth={1.75} />
    </IconButton>
  )
}
