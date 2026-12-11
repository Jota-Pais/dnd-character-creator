import { useCallback, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { ArrowLeft, X } from 'lucide-react'
import { useBackHandler } from '../../navigation/back'
import { IconButton } from '../actions/IconButton'
import { SectionNestingContext } from '../content/sectionNesting'
import { trapTab, useEscapeLayer, useLayerFocus } from './layerStack'
import { getOpener } from './pressedControl'
import { SheetStepsContext, type SheetStep, type SheetSteps } from './sheetSteps'

/** Um passo aberto: quem o abriu (o foco volta a ele) e onde o de baixo estava rolado. */
type OpenStep = SheetStep & { id: number; opener: HTMLElement | null; scrollBelow: number }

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
 * O passo seguinte abre dentro da mesma folha, nunca numa folha por cima, de dois jeitos:
 * - quem é dono da tarefa troca o título e o conteúdo e passa `onBack` (a lista e o detalhe de uma
 *   magia recebida);
 * - quem está dentro da folha abre um detalhe por cima do que está à vista com `useSheetSteps` (a
 *   receita de uma jogada, o "de onde vem" de um número). O passo de baixo fica montado e escondido,
 *   com o que estava escolhido nele; o "←" volta a ele, com o foco em quem abriu o passo e a rolagem
 *   onde estava.
 *
 * O "←" e o voltar do Android voltam um passo; o Esc e o "Fechar" fecham a folha, como em todo
 * diálogo. No primeiro passo, o "←" some, e o foco que estava nele vai ao título.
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
  const contentRef = useRef<HTMLDivElement>(null)
  const [steps, setSteps] = useState<OpenStep[]>([])
  const stepsRef = useRef(steps)
  useLayoutEffect(() => {
    stepsRef.current = steps
  })
  const nextStepId = useRef(0)
  const onCloseRef = useRef(onClose)
  useLayoutEffect(() => {
    onCloseRef.current = onClose
  })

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

  // O passo novo começa do alto, com o foco no título: quem o abriu ficou escondido embaixo dele.
  const push = useCallback((step: SheetStep) => {
    const opener = getOpener()
    const scrollBelow = contentRef.current?.scrollTop ?? 0
    nextStepId.current += 1
    const id = nextStepId.current
    flushSync(() => setSteps(s => [...s, { ...step, id, opener, scrollBelow }]))
    if (contentRef.current) contentRef.current.scrollTop = 0
    titleRef.current?.focus()
  }, [])
  const pop = useCallback(() => {
    const top = stepsRef.current.at(-1)
    if (!top) return
    flushSync(() => setSteps(s => s.slice(0, -1)))
    if (contentRef.current) contentRef.current.scrollTop = top.scrollBelow
    if (top.opener?.isConnected && !top.opener.closest('[hidden]')) top.opener.focus()
    else titleRef.current?.focus()
  }, [])
  const close = useCallback(() => onCloseRef.current(), [])
  const stepsApi = useMemo<SheetSteps>(() => ({ push, pop, close }), [push, pop, close])

  const top = steps.at(-1)
  const hasBack = top !== undefined || onBack !== undefined
  useBackHandler(top ? pop : onBack ? goBack : onClose, 'overlay')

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
        <div className="flex items-center gap-1 border-b border-line py-2 pr-2 pl-4 data-back:pl-2" data-back={hasBack ? '' : undefined}>
          {hasBack && (
            <IconButton label={top ? (top.backLabel ?? 'Voltar') : backLabel} onClick={top ? pop : goBack}>
              <ArrowLeft size={22} strokeWidth={1.75} />
            </IconButton>
          )}
          <h2 ref={titleRef} id={titleId} tabIndex={-1} className="min-w-0 flex-1 font-title text-heading font-semibold text-ink">
            {top ? top.title : title}
          </h2>
          <IconButton ref={closeRef} label="Fechar" onClick={onClose}>
            <X size={22} strokeWidth={1.75} />
          </IconButton>
        </div>
        {/* Os passos de baixo ficam montados, escondidos: o que estava escolhido neles continua lá. */}
        <div ref={contentRef} className="overflow-y-auto overscroll-contain p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {/* Os blocos da folha são as seções dela, mesmo quando ela abre de dentro de uma seção da aba. */}
          <SectionNestingContext.Provider value={false}>
            <SheetStepsContext.Provider value={stepsApi}>
              <div className="contents" hidden={top !== undefined}>
                {children}
              </div>
              {steps.map(step => (
                <div key={step.id} className="contents" hidden={step !== top}>
                  {step.content}
                </div>
              ))}
            </SheetStepsContext.Provider>
          </SectionNestingContext.Provider>
        </div>
      </div>
    </div>
  )
}
