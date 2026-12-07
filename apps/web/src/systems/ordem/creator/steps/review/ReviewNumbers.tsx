import { Stat } from '../../../../../core/ui/content/Stat'
import { StatGrid } from '../../../../../core/ui/content/StatGrid'
import { SheetSummary } from '../../../../../core/ui/creator/SheetSummary'
import type { ReviewNumbersView } from './useReviewStepView'

/** O número que ainda não dá para calcular: o traço à vista, e as palavras para o leitor de tela. */
function NoValue() {
  return (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">sem valor ainda</span>
    </>
  )
}

/**
 * O topo da Revisão: o nome, a linha da galeria e os números em grade (`SheetSummary`). O número que
 * espera alguma escolha vem com "—", e a nota embaixo diz por quê.
 */
export function ReviewNumbers({ numbers }: { numbers: ReviewNumbersView }) {
  return (
    <SheetSummary name={numbers.name} unnamed={numbers.unnamed} line={numbers.line}>
      <StatGrid>
        {numbers.stats.map(stat => (
          <Stat key={stat.label} label={stat.label} value={stat.value ?? <NoValue />} />
        ))}
      </StatGrid>
      {numbers.incomplete && <p className="text-meta text-ink-faint">Os números com — dependem do que ainda falta escolher.</p>}
    </SheetSummary>
  )
}
