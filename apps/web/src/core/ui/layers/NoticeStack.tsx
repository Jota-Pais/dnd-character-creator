import { createContext, use, useImperativeHandle, useLayoutEffect, useRef, type ReactNode, type Ref } from 'react'
import { flushSync } from 'react-dom'
import { Undo2 } from 'lucide-react'
import { cx } from '../cx'

/** O que a tela pede aos avisos: o foco no "Desfazer" ou no "Fechar" deles; false sem aviso à vista. */
export type NoticeStackHandle = { focus: () => boolean }

/** O `act` dos avisos à vista, para o botão que some com a própria ação (`NoticeButton`). */
const ActContext = createContext<((action: () => void) => void) | null>(null)

/** O botão do aviso, que tem fundo claro: o texto e o anel de foco no tom escuro do dourado. */
const ON_INK = 'rounded-control font-sans text-button focus-visible:outline-inverse-accent'

/**
 * Os avisos do resultado da ação (DESIGN.md, Camadas), presos ao pé da tela, com o "Desfazer"
 * quando ela se desfaz e o "Fechar". A região viva (`role="status"`) fica montada mesmo sem aviso,
 * vazia: inserida já com o texto, o leitor de tela pode não anunciar. O aviso nunca toma o foco
 * sozinho e nunca é o único caminho para uma ação.
 *
 * Muitos avisos (um descanso com vários recursos) rolam dentro do cartão, que nunca passa da metade
 * da tela e, em celular baixo, deixa 24rem para o que fica acima dele.
 *
 * O botão que some com a própria ação (o "Desfazer" e o "Fechar", que fecham o aviso, e o
 * `NoticeButton` com `vanishes`) roda síncrono (flushSync) e passa o foco ao "Desfazer" ou ao
 * "Fechar" do aviso que ficou; com o aviso fechado, à `onFocusAway`. Nunca ao body.
 */
export function NoticeStack({ open, onUndo, onDismiss, onHeightChange, onFocusAway, ref, children }: {
  /** Há aviso à vista; sem ele, a região fica montada e vazia. */
  open: boolean
  /** A ação ainda se desfaz: o "Desfazer" aparece. */
  onUndo?: () => void
  /** Fecha os avisos. */
  onDismiss: () => void
  /**
   * A altura ocupada no pé da tela (0 sem aviso): a tela usa como folga de fundo, para o aviso
   * nunca cobrir o último controle.
   */
  onHeightChange?: (height: number) => void
  /** O aviso fechou pelo botão que tinha o foco: a tela diz para onde ele vai. */
  onFocusAway?: () => void
  ref?: Ref<NoticeStackHandle>
  /** Os avisos (`NoticeItem`). */
  children?: ReactNode
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const undoRef = useRef<HTMLButtonElement>(null)
  const dismissRef = useRef<HTMLButtonElement>(null)

  function focusNotice(): boolean {
    const target = undoRef.current ?? dismissRef.current
    target?.focus()
    return target !== null
  }
  useImperativeHandle(ref, () => ({ focus: focusNotice }))

  function act(action: () => void) {
    flushSync(action)
    if (!focusNotice()) onFocusAway?.()
  }

  // A caixa existe sempre (sem aviso, com altura 0): o ResizeObserver acompanha abrir e fechar.
  useLayoutEffect(() => {
    const el = boxRef.current
    if (!el || !onHeightChange) return
    const report = () => onHeightChange(el.getBoundingClientRect().height)
    report()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(report)
    observer?.observe(el)
    return () => {
      observer?.disconnect()
      onHeightChange(0)
    }
  }, [open, onHeightChange])
  // E a cada desenho, antes do quadro seguinte: o aviso que troca de texto sem fechar só chegaria ao
  // ResizeObserver depois do quadro em que a tela rola com a altura velha.
  useLayoutEffect(() => {
    const el = boxRef.current
    if (el && onHeightChange) onHeightChange(el.getBoundingClientRect().height)
  })

  return (
    // Acima da barra de baixo da casca (as abas do jogo, pela `--shell-bottom` que o `AppShell` mede)
    // e, sem ela, da barra de gestos, fora do entalhe (área segura). A barra de baixo já soma a área
    // segura: com ela, a folga embaixo do aviso é só a de 1rem. A altura medida já inclui a folga.
    <div ref={boxRef} className="pointer-events-none fixed inset-x-0 bottom-[var(--shell-bottom,0px)] z-30">
      <div
        role="status"
        aria-live="polite"
        className="mx-auto max-w-2xl pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]"
      >
        {open && (
          <div className="pb-[calc(1rem+max(0px,env(safe-area-inset-bottom)-var(--shell-bottom,0px)))]">
            <div className="pointer-events-auto rounded-control bg-ink px-3.5 pt-3 pb-1 font-sans text-small text-canvas shadow-pop">
              <ActContext value={act}>
                <ul className="max-h-[min(50vh,calc(100vh_-_24rem))] space-y-2 overflow-y-auto">{children}</ul>
              </ActContext>
              <div className="flex justify-end">
                {onUndo && (
                  <button
                    ref={undoRef}
                    type="button"
                    onClick={() => act(onUndo)}
                    className={cx(ON_INK, 'inline-flex min-h-11 items-center gap-1.5 px-2.5 font-semibold text-inverse-accent hover:bg-inverse-accent/10')}
                  >
                    <Undo2 size={18} strokeWidth={1.75} aria-hidden="true" />
                    Desfazer
                  </button>
                )}
                <button
                  ref={dismissRef}
                  type="button"
                  aria-label="Fechar aviso"
                  onClick={() => act(onDismiss)}
                  className={cx(ON_INK, 'min-h-11 px-2.5 font-medium text-canvas hover:bg-canvas/10')}
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** Um aviso: o texto, com o começo em negrito quando ele diz o tipo ("Não foi feito:"). */
export function NoticeItem({ lead, children }: { lead?: string; children: ReactNode }) {
  return (
    <li className="border-t border-canvas/15 pt-2 first:border-t-0 first:pt-0">
      {lead && <strong className="font-semibold">{lead} </strong>}
      {children}
    </li>
  )
}

/**
 * A escolha de um aviso que pede uma agora (os botões e o que eles precisam dizer), presa ao pé da
 * lista quando ela rola: com dois avisos assim, o segundo passaria da altura da lista, e o botão
 * ficaria escondido. Presa, ela cobre o fim do texto do próprio aviso, que se lê rolando, e não sobe
 * acima do topo dele. O fundo é o do aviso, opaco, para o texto não aparecer por trás.
 */
export function NoticeActions({ children }: { children: ReactNode }) {
  return (
    <div data-notice-actions="" className="sticky bottom-0 bg-ink">
      {children}
    </div>
  )
}

/** Os botões de um aviso numa linha só: com pouca largura, o texto quebra dentro do botão. */
export function NoticeRow({ children }: { children: ReactNode }) {
  return (
    <div data-notice-row="" className="flex gap-2 pt-1.5">
      {children}
    </div>
  )
}

/**
 * O botão de um aviso. O que some com a própria ação (`vanishes`: "Levantar", "Falhei: encerrar")
 * passa o foco adiante, como o "Fechar" (ver `NoticeStack`).
 */
export function NoticeButton({ vanishes = false, onClick, children }: { vanishes?: boolean; onClick: () => void; children: ReactNode }) {
  const act = use(ActContext)
  return (
    <button
      type="button"
      onClick={() => (vanishes && act ? act(onClick) : onClick())}
      className={cx(ON_INK, 'min-h-11 border border-inverse-accent px-3 font-semibold text-inverse-accent hover:bg-inverse-accent/10')}
    >
      {children}
    </button>
  )
}
