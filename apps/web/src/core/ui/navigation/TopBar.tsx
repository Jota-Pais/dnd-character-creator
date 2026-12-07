import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { IconButton } from '../actions/IconButton'
import { cx } from '../cx'
import { MarkIcon } from '../icons/MarkIcon'

export interface TopBarProps {
  /** O título da tela, que é o h1 dela ("Personagens", "Conta"). Longo, corta com reticências. */
  title: ReactNode
  /** O "←", que volta à tela anterior. Sem ele, a barra mostra a marca do Grimório: é o início. */
  onBack?: () => void
  /** O nome do "←", com o destino quando ajuda ("Voltar aos personagens"). */
  backLabel?: string
  /** As ações de ícone, à direita: `IconButton`, o "⋯" do `Menu`, o avatar da conta. */
  actions?: ReactNode
  /**
   * O que segue preso embaixo da barra, na mesma faixa e acima do filete (os vitais do jogo). Soma a
   * área segura dos lados por conta própria.
   */
  below?: ReactNode
  /** Só de lugar. */
  className?: string
}

/**
 * A barra do topo (DESIGN.md, Navegação): fixa, com a marca ou o "←", o título e as ações de ícone.
 * Gruda no topo e soma a área segura de cima e dos lados (o app de ponta a ponta do Android), com o
 * fundo da tela embaixo da barra de status. Quem a mostra mantém o foco à vista abaixo dela: o
 * `scroll-padding` das barras fixas é da casca (`AppShell`). O que vem em `below` fica na mesma
 * faixa, antes do filete: o topo do jogo é a barra e os vitais, presos juntos.
 */
export function TopBar({ title, onBack, backLabel = 'Voltar', actions, below, className }: TopBarProps) {
  return (
    <header className={cx('sticky top-0 z-20 border-b border-line bg-canvas font-sans', className)}>
      <div
        data-back={onBack ? '' : undefined}
        className={cx(
          'flex min-h-14 items-center gap-2 pb-1.5',
          'pt-[calc(0.375rem+env(safe-area-inset-top))] pr-[max(0.5rem,env(safe-area-inset-right))]',
          'pl-[max(1rem,env(safe-area-inset-left))] data-back:pl-[max(0.5rem,env(safe-area-inset-left))]',
        )}
      >
        {onBack ? (
          <IconButton label={backLabel} onClick={onBack}>
            <ArrowLeft size={22} strokeWidth={1.75} />
          </IconButton>
        ) : (
          <MarkIcon className="shrink-0 text-accent" />
        )}
        <h1 className="min-w-0 flex-1 truncate font-title text-title-bar font-semibold text-ink">{title}</h1>
        {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      </div>
      {below}
    </header>
  )
}
