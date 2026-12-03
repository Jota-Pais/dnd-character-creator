import { useId } from 'react'
import { Button } from '../actions/Button'

export interface WizardFooterProps {
  /** A primeira pendência da etapa, por extenso e sem o "Falta:" ("escolher mais 1 perícia"). */
  pending?: string
  /** "Continuar"; na Revisão, "Concluir ficha"; para quem veio da Revisão, "Voltar à Revisão". */
  primaryLabel: string
  /**
   * O botão de ouro nunca fica morto: com pendência, quem usa abre a folha "Falta nesta etapa"
   * (`PendingList`); sem, avança.
   */
  onPrimary: () => void
  /** O "Voltar" fantasma: a etapa anterior. */
  onBack: () => void
  backLabel?: string
}

/**
 * O rodapé da etapa (DESIGN.md, Criador): a primeira pendência por extenso, em `warning`, e numa
 * linha o "Voltar" e o botão de ouro, que leva a pendência no `aria-describedby`. Gruda no pé e soma
 * a área segura de baixo e dos lados.
 */
export function WizardFooter({ pending, primaryLabel, onPrimary, onBack, backLabel = 'Voltar' }: WizardFooterProps) {
  const pendingId = useId()
  return (
    <footer
      className={
        'sticky bottom-0 z-20 grid gap-2 border-t border-line bg-canvas pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] font-sans ' +
        'pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]'
      }
    >
      {pending && (
        <p id={pendingId} className="text-small text-warning">
          Falta: {pending}
        </p>
      )}
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" onClick={onBack}>
          {backLabel}
        </Button>
        <Button variant="primary" onClick={onPrimary} aria-describedby={pending ? pendingId : undefined}>
          {primaryLabel}
        </Button>
      </div>
    </footer>
  )
}
