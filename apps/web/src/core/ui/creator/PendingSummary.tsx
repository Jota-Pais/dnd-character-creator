import { Button } from '../actions/Button'
import { Callout } from '../content/Callout'

export interface PendingSummaryItem<Id extends string> {
  /** A etapa que resolve. */
  step: Id
  /** O nome dela ("Classe"). */
  stepName: string
  /** O que falta, por extenso e como segue os dois-pontos ("escolher o Estilo de Luta"). */
  text: string
}

export interface PendingSummaryProps<Id extends string> {
  /** Tudo o que falta na ficha, na ordem das etapas. Vazia, a faixa não aparece. */
  items: readonly PendingSummaryItem<Id>[]
  /** "Resolver": leva à etapa, e o rodapé dela passa a dizer "Voltar à Revisão". */
  onResolve: (step: Id) => void
}

/**
 * O que falta, no topo da Revisão (DESIGN.md, Criador): "Falta 2 coisas" e, item a item, a etapa, o
 * que falta e "Resolver". O "Resolver" diz ao leitor de tela o que resolve, porque são vários.
 */
export function PendingSummary<Id extends string>({ items, onResolve }: PendingSummaryProps<Id>) {
  if (items.length === 0) return null
  return (
    <Callout title={items.length === 1 ? 'Falta 1 coisa' : `Falta ${items.length} coisas`}>
      <ul className="grid gap-1">
        {items.map((item, index) => (
          <li key={`${item.step}-${index}`} className="flex items-center gap-3">
            <span className="min-w-0 flex-1 text-small">
              {item.stepName}: {item.text}
            </span>
            <Button onClick={() => onResolve(item.step)} className="shrink-0">
              Resolver<span className="sr-only">: {item.stepName}, {item.text}</span>
            </Button>
          </li>
        ))}
      </ul>
    </Callout>
  )
}
