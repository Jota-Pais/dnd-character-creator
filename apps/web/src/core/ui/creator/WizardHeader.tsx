import { useImperativeHandle, useRef, type Ref } from 'react'
import { ArrowLeft, CircleHelp, X } from 'lucide-react'
import { IconButton } from '../actions/IconButton'
import { ToggleButton } from '../actions/ToggleButton'

/** O que a tela pede ao topo da etapa. */
export type WizardHeaderHandle = {
  /**
   * Leva o foco ao título, que diz a etapa nova: para quando o que foi tocado sumiu com a troca de
   * etapa (o "Alterar" e o "Resolver" da Revisão), e o foco cairia no body.
   */
  focusTitle: () => void
}

export interface WizardHeaderProps {
  /** O nome da etapa aberta ("Antecedente"). Longo, corta com reticências. */
  stepName: string
  /** A posição da etapa, contando só as que aparecem ("4 de 9"). */
  stepNumber: number
  stepCount: number
  /** As etapas feitas, de quantas: a barra. Começa vazia, e a Revisão não conta. */
  done: number
  total: number
  /** O "←": volta pelo caminho desta visita (`useStepPath`). */
  onBack: () => void
  /** O toque no título abre a lista de etapas (`StepList`, numa folha). */
  onOpenSteps: () => void
  /** A Ajuda, desligada por padrão; sem ela, o botão não aparece. */
  help?: { on: boolean; onChange: (on: boolean) => void }
  /** O "✕", que sai do criador para os personagens. */
  onClose: () => void
  ref?: Ref<WizardHeaderHandle>
}

/**
 * O topo da etapa do criador (DESIGN.md, Criador): o "←", o título da etapa com "4 de 9", que abre a
 * lista de etapas, a Ajuda e o "✕", com a barra de progresso de 3 px embaixo. A barra é real: conta as
 * etapas feitas, não a posição, e cresce por `scaleX`, só com movimento. Gruda no topo e soma a área
 * segura de cima e dos lados.
 */
export function WizardHeader({
  stepName,
  stepNumber,
  stepCount,
  done,
  total,
  onBack,
  onOpenSteps,
  help,
  onClose,
  ref,
}: WizardHeaderProps) {
  const titleRef = useRef<HTMLButtonElement>(null)
  useImperativeHandle(ref, () => ({ focusTitle: () => titleRef.current?.focus() }), [])
  const fraction = total > 0 ? Math.min(1, Math.max(0, done / total)) : 0
  return (
    <header
      className={
        'sticky top-0 z-20 border-b border-line bg-canvas pt-[calc(0.5rem+env(safe-area-inset-top))] font-sans ' +
        'pr-[max(0.5rem,env(safe-area-inset-right))] pl-[max(0.5rem,env(safe-area-inset-left))]'
      }
    >
      <div className="flex items-center gap-1">
        <IconButton label="Voltar" onClick={onBack}>
          <ArrowLeft size={22} strokeWidth={1.75} />
        </IconButton>
        <button
          ref={titleRef}
          type="button"
          aria-haspopup="dialog"
          aria-label={`Etapas: ${stepName}, ${stepNumber} de ${stepCount}`}
          onClick={onOpenSteps}
          className="grid min-h-11 min-w-0 flex-1 rounded-control px-2 py-1 text-left hover:bg-surface"
        >
          <span className="truncate font-title text-heading font-semibold text-ink">{stepName}</span>
          <span className="text-meta text-ink-faint">
            {stepNumber} de {stepCount}
          </span>
        </button>
        {help && (
          <ToggleButton
            pressed={help.on}
            onPressedChange={help.onChange}
            icon={<CircleHelp size={18} strokeWidth={1.75} />}
          >
            Ajuda
          </ToggleButton>
        )}
        <IconButton label="Fechar e voltar aos personagens" onClick={onClose}>
          <X size={22} strokeWidth={1.75} />
        </IconButton>
      </div>
      <div
        role="progressbar"
        aria-label="Etapas feitas"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.min(done, total)}
        aria-valuetext={`${Math.min(done, total)} de ${total} etapas feitas`}
        className="mt-1.5 h-0.75 overflow-hidden bg-line"
      >
        <span
          className="block h-full origin-left bg-accent ease-out motion-safe:transition-transform motion-safe:duration-300"
          style={{ transform: `scaleX(${fraction})` }}
        />
      </div>
    </header>
  )
}
