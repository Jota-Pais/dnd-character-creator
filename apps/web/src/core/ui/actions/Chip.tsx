import type { ReactNode, Ref } from 'react'
import { cx } from '../cx'

/**
 * O tom do chip: `neutral` (o Descanso), `accent` (o efeito ligado), `warning` (a condição, a
 * exaustão), `info` (a concentração) e `muted` (a condição suspensa, o efeito sem os benefícios).
 */
export type ChipTone = 'neutral' | 'accent' | 'warning' | 'info' | 'muted'

/** A ação ao lado do texto, na mesma pílula: o "encerrar" da concentração. */
export type ChipAction = {
  label: string
  /** O nome do botão, quando o rótulo à vista não basta ("Encerrar a concentração em Bênção"). */
  ariaLabel?: string
  onClick: () => void
}

export interface ChipProps {
  tone?: ChipTone
  /** O ícone antes do texto (do Lucide, em 16 px), decorativo. */
  icon?: ReactNode
  children: ReactNode
  /** Com ele, o chip é um botão (leva à seção, abre a folha). Sem ele, só mostra. */
  onClick?: () => void
  /** O nome do botão, quando o texto à vista não diz tudo ("Fúria: ver os efeitos ativos"). */
  label?: string
  /**
   * Liga e desliga (a inspiração): o botão leva `aria-pressed` e fica dourado ligado. O nome não
   * muda com o estado: quem o diz é o `aria-pressed`.
   */
  pressed?: boolean
  action?: ChipAction
  /** O botão do chip (o do texto), para quem precisa levar o foco a ele. */
  ref?: Ref<HTMLButtonElement>
  /** O botão da ação ao lado. */
  actionRef?: Ref<HTMLButtonElement>
  className?: string
  'data-testid'?: string
}

const PILL = cx(
  'inline-flex min-h-11 max-w-full shrink-0 items-center whitespace-nowrap rounded-full border font-sans text-small font-medium',
  'border-line-strong text-ink-muted',
  'data-[tone=accent]:border-accent data-[tone=accent]:bg-accent-soft data-[tone=accent]:text-accent',
  'data-[tone=warning]:border-warning data-[tone=warning]:text-warning',
  'data-[tone=info]:border-info data-[tone=info]:text-info',
  'data-[tone=muted]:border-line data-[tone=muted]:text-ink-faint',
)

/** O botão que liga e desliga: dourado cheio quando ligado, como o `ToggleButton`. */
const PRESSED = 'aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:text-on-accent'

/**
 * O chip do topo do jogo (DESIGN.md, Ações): a pílula de 44 px com o que está valendo agora — o
 * efeito ligado, a condição, a concentração, a inspiração, o Descanso. O tom vem em `data-tone`.
 * Tocável, é um botão; com `action`, leva ao lado um segundo botão na mesma pílula.
 */
export function Chip({ tone = 'neutral', icon, children, onClick, label, pressed, action, ref, actionRef, className, 'data-testid': testId }: ChipProps) {
  const content = (
    <>
      {icon}
      <span className="min-w-0 max-w-64 truncate">{children}</span>
    </>
  )
  const body = onClick ? (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cx(
        'inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-full px-3 hover:bg-surface',
        !action && PRESSED,
      )}
    >
      {content}
    </button>
  ) : (
    <span className="inline-flex min-w-0 items-center gap-1.5 px-3">{content}</span>
  )

  if (!action && onClick) {
    // O botão é a pílula: o tom e o ligado ficam nele mesmo.
    return (
      <button
        ref={ref}
        type="button"
        data-tone={tone}
        data-testid={testId}
        aria-label={label}
        aria-pressed={pressed}
        onClick={onClick}
        className={cx(PILL, 'gap-1.5 px-3 hover:bg-surface', PRESSED, className)}
      >
        {content}
      </button>
    )
  }
  return (
    <span data-tone={tone} data-testid={testId} className={cx(PILL, className)}>
      {body}
      {action && (
        <button
          ref={actionRef}
          type="button"
          aria-label={action.ariaLabel}
          onClick={action.onClick}
          className="min-h-11 shrink-0 rounded-full px-3 underline underline-offset-2 hover:bg-surface"
        >
          {action.label}
        </button>
      )}
    </span>
  )
}
