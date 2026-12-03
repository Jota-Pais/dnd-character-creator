import { useId, useRef, type ReactNode } from 'react'
import { useBackHandler } from '../../navigation/back'
import { Button } from '../actions/Button'
import { trapTab, useEscapeLayer, useLayerFocus } from './layerStack'

/**
 * O diálogo (DESIGN.md, Camadas): só para o que não se desfaz, com o verbo nos dois botões
 * ("Excluir personagem" / "Manter"), nunca "OK" e "Cancelar". O que se desfaz não pergunta: faz e
 * oferece o "Desfazer" no aviso.
 *
 * É um `alertdialog`: o foco entra no botão que mantém tudo como está, e o Esc, a cortina e o voltar
 * do Android também mantêm. O Tab fica preso nele, e o foco volta a quem o abriu ao fechar — ou, se
 * ele sumiu com a confirmação (a ficha excluída leva o botão dela), vai à `onFocusAway`.
 */
export function Dialog({ title, text, confirmLabel, cancelLabel, onConfirm, onCancel, tone = 'danger', onFocusAway }: {
  /** A pergunta ("Excluir Borin?"). */
  title: string
  /** O que acontece, numa frase ("A ficha some deste aparelho e da sua conta."). */
  text: ReactNode
  /** O verbo de quem confirma ("Excluir personagem"). */
  confirmLabel: string
  /** O verbo de quem mantém ("Manter"). */
  cancelLabel: string
  onConfirm: () => void
  onCancel: () => void
  /** A confirmação vermelha (o perigo) ou dourada (a ação principal que não se desfaz). */
  tone?: 'danger' | 'primary'
  onFocusAway?: () => void
}) {
  const titleId = useId()
  const textId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)

  useLayerFocus(cancelRef, onFocusAway)
  useEscapeLayer(onCancel)
  useBackHandler(onCancel, 'overlay')

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center bg-scrim px-4 pt-[30dvh]" onClick={onCancel}>
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={textId}
        onClick={e => e.stopPropagation()}
        onKeyDown={e => trapTab(e, panelRef.current)}
        className="grid w-full max-w-sm gap-3 rounded-card border border-line-strong bg-raised p-4.5 font-sans text-body text-ink shadow-dialog"
      >
        <h2 id={titleId} className="font-title text-heading font-semibold">
          {title}
        </h2>
        <p id={textId} className="text-ink-muted">
          {text}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button ref={cancelRef} variant="ghost" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={tone} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
