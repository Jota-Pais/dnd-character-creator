import { useId, useImperativeHandle, useRef, type ReactNode, type Ref, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { ArrowLeft, X } from 'lucide-react'
import { useBackHandler } from '../../navigation/back'
import { IconButton } from '../actions/IconButton'
import { trapTab, useEscapeLayer, useLayerFocus } from './layerStack'

/** O que quem usa a folha pede a ela. */
export type SheetHandle = {
  /**
   * Leva o foco ao título. Para o passo novo da navegação interna, quando o que foi tocado sumiu com
   * ele: o foco nunca cai no body nem vai a um campo de texto, que abriria o teclado.
   */
  focusTitle: () => void
}

/**
 * A folha (DESIGN.md, Camadas): sobe do pé da tela no celular, com até 86% da altura, e fica
 * centrada no computador, com até 32rem. O cabeçalho fica parado, com o título e o "Fechar" à vista,
 * e o conteúdo rola embaixo dele.
 *
 * Fecha no "Fechar", na cortina, no Esc e no voltar do Android. O foco entra nela ao abrir (no
 * "Fechar", ou no `initialFocus`), circula dentro dela no Tab e volta para quem a abriu ao fechar — ou, se ele sumiu
 * enquanto ela estava aberta, vai à `onFocusAway`.
 *
 * O passo seguinte de uma tarefa abre dentro da mesma folha, nunca numa folha por cima: quem usa
 * troca o título e o conteúdo e passa `onBack`, que põe o "←" no cabeçalho. O voltar do Android
 * também volta um passo; o Esc fecha a folha, como em todo diálogo. No primeiro passo, o "←" some, e
 * o foco que estava nele vai ao título.
 */
export function Sheet({ title, onClose, onBack, backLabel = 'Voltar', onFocusAway, initialFocus, ref, children }: {
  title: ReactNode
  onClose: () => void
  /** Há um passo antes deste, dentro da folha: o "←" do cabeçalho e o voltar do Android voltam a ele. */
  onBack?: () => void
  /** O nome do "←", quando ele diz mais que "Voltar" ("Voltar à lista de magias"). */
  backLabel?: string
  /**
   * Quem abriu a folha não existe mais ao fechar (o "Ver o que rolar" do aviso que a ação da folha
   * trocou): a tela diz para onde vai o foco, que senão cairia no body.
   */
  onFocusAway?: () => void
  /**
   * Quem recebe o foco ao abrir, no lugar do "Fechar": o campo da folha que existe para digitar um
   * número (o dano, no "−" do PV), que no celular abre o teclado no mesmo toque.
   */
  initialFocus?: RefObject<HTMLElement | null>
  ref?: Ref<SheetHandle>
  children: ReactNode
}) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useImperativeHandle(ref, () => ({ focusTitle: () => titleRef.current?.focus() }), [])
  useLayerFocus(initialFocus ?? closeRef, onFocusAway)
  useEscapeLayer(onClose)

  // Volta um passo. O "←" some no primeiro passo: se ninguém pôs o foco dentro da folha (o passo de
  // antes pode devolvê-lo ao que estava marcado, num efeito de layout), ele vai ao título.
  function goBack() {
    if (!onBack) return
    flushSync(onBack)
    if (!panelRef.current?.contains(document.activeElement)) titleRef.current?.focus()
  }
  useBackHandler(onBack ? goBack : onClose, 'overlay')

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-scrim md:items-center md:p-4" onClick={onClose}>
      {/* A altura em dvh, a da tela à vista: o vh do Safari é o da tela com a barra dele escondida, e
          com a barra à vista a folha alta passaria da tela, com o título e o "Fechar" fora dela. O
          fim do conteúdo fica acima da barra de gestos, e a rolagem dele não arrasta a página. */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={e => e.stopPropagation()}
        onKeyDown={e => trapTab(e, panelRef.current)}
        className={
          'flex max-h-[86dvh] w-full flex-col rounded-t-sheet border-t border-line-strong bg-raised font-sans text-body ' +
          'text-ink shadow-sheet motion-safe:animate-sheet-up md:max-w-lg md:rounded-sheet md:border'
        }
      >
        <div className="flex items-center gap-1 border-b border-line py-2 pr-2 pl-4 data-back:pl-2" data-back={onBack ? '' : undefined}>
          {onBack && (
            <IconButton label={backLabel} onClick={goBack}>
              <ArrowLeft size={22} strokeWidth={1.75} />
            </IconButton>
          )}
          <h2 ref={titleRef} id={titleId} tabIndex={-1} className="min-w-0 flex-1 font-title text-heading font-semibold text-ink">
            {title}
          </h2>
          <IconButton ref={closeRef} label="Fechar" onClick={onClose}>
            <X size={22} strokeWidth={1.75} />
          </IconButton>
        </div>
        <div className="overflow-y-auto overscroll-contain p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  )
}
