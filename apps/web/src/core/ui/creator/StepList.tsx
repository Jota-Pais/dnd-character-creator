import { Badge, type BadgeTone } from '../content/Badge'

/**
 * O estado de uma etapa na lista: a aberta, a feita, a que tem pendência (com quantas) e a que
 * ainda não foi feita. Sem estado (a Revisão, quando não é a aberta), a etapa vem sem selo.
 */
export type StepState = 'current' | 'done' | 'pending' | 'todo'

export interface StepListItem<Id extends string> {
  id: Id
  name: string
  state?: StepState
  /** Quantas coisas faltam, na etapa com pendência ("faltam 2"). */
  missing?: number
}

export interface StepListProps<Id extends string> {
  /** Só as etapas que aparecem: a que não se aplica (Magias de quem não conjura) não entra. */
  items: readonly StepListItem<Id>[]
  /** Vai à etapa. Na folha, quem usa a fecha; o foco volta ao título, que já diz a etapa nova. */
  onSelect: (id: Id) => void
  /** O nome da navegação, quando há mais de uma lista na página (o catálogo). */
  label?: string
}

/** O que falta na etapa, com o verbo no número: "falta 1", "faltam 2". */
function describeStepMissing(missing: number): string {
  return missing === 1 ? 'falta 1' : `faltam ${missing}`
}

function stateBadge(step: StepListItem<string>): { tone: BadgeTone; text: string } | null {
  switch (step.state) {
    case 'current':
      return { tone: 'neutral', text: 'atual' }
    case 'done':
      return { tone: 'success', text: 'feita' }
    case 'pending':
      return { tone: 'warning', text: describeStepMissing(step.missing ?? 1) }
    case 'todo':
      return { tone: 'neutral', text: 'a fazer' }
    default:
      return null
  }
}

/**
 * A lista de etapas (DESIGN.md, Criador: o `WizardHeader` a abre). Cada etapa é um botão com o
 * número, o nome e o estado em texto ("atual", "feita", "faltam 2", "a fazer"); a aberta leva
 * `aria-current="step"`. No celular, mora numa folha; no computador, na lateral, sempre à vista.
 */
export function StepList<Id extends string>({ items, onSelect, label = 'Etapas da ficha' }: StepListProps<Id>) {
  return (
    <nav aria-label={label} className="font-sans">
      <ul className="grid gap-2">
        {items.map((step, index) => {
          const badge = stateBadge(step)
          const name = `${index + 1}. ${step.name}`
          return (
            <li key={step.id}>
              {/* O nome vai por extenso, com a vírgula ("2. Classe, faltam 2"): numa vírgula só para o leitor
                  de tela, o trecho escondido é posicionado, e o navegador o separa com espaços
                  ("2. Classe , faltam 2"). */}
              <button
                type="button"
                aria-current={step.state === 'current' ? 'step' : undefined}
                aria-label={badge ? `${name}, ${badge.text}` : name}
                onClick={() => onSelect(step.id)}
                className={
                  'flex min-h-12 w-full items-center gap-3 rounded-card border border-line bg-surface px-3.5 py-3 text-left ' +
                  'hover:border-line-strong'
                }
              >
                <span className="min-w-0 flex-1 text-body font-semibold text-ink">{name}</span>
                {badge && <Badge tone={badge.tone}>{badge.text}</Badge>}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
