import type { RefObject } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '../actions/Button'
import { Sheet } from '../layers/Sheet'
import { focusPendingTarget } from './pendingTarget'

export interface PendingListProps {
  /** O que falta na etapa, item a item, por extenso ("Escolher mais 1 perícia"). */
  items: readonly string[]
  /** Fecha a folha. */
  onClose: () => void
  /**
   * "Deixar para depois": avança mesmo assim, e a pendência fica na lista de etapas e na Revisão.
   * Sem ele (a última etapa), o botão não aparece.
   */
  onSkip?: () => void
  /** Onde procurar o item marcado. Sem ela, a página toda: no app, o criador aberto é um só. */
  root?: RefObject<HTMLElement | null>
}

/**
 * A folha "Falta nesta etapa" (DESIGN.md, Criador), que o "Continuar" com pendência abre: o que falta,
 * item a item, com "Resolver agora", que fecha a folha e leva o foco ao primeiro item que falta
 * (marcado na etapa com `data-pending-target`), e "Deixar para depois", que avança.
 */
export function PendingList({ items, onClose, onSkip, root }: PendingListProps) {
  function resolve() {
    // A folha fecha primeiro (o foco volta a quem a abriu), e só depois ele vai ao item.
    flushSync(onClose)
    focusPendingTarget(root?.current ?? document)
  }

  function skip() {
    flushSync(onClose)
    onSkip?.()
  }

  return (
    <Sheet title="Falta nesta etapa" onClose={onClose}>
      <div className="grid gap-3.5">
        <ul className="grid list-disc gap-1.5 pl-5 text-body text-ink">
          {items.map(item => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <Button variant="primary" block onClick={resolve}>
          Resolver agora
        </Button>
        {onSkip && (
          <>
            <Button block onClick={skip}>
              Deixar para depois
            </Button>
            <p className="text-meta text-ink-faint">O que ficar para depois aparece na lista de etapas e na Revisão.</p>
          </>
        )}
      </div>
    </Sheet>
  )
}
