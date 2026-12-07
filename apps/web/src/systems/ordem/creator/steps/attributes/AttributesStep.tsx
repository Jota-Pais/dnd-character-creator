import { Callout } from '../../../../../core/ui/content/Callout'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { useOrdemStore } from '../../../stores/characterStore'
import type { StepBodyProps } from '../types'
import { AttributeTable } from './AttributeTable'
import { IncreasesSection } from './IncreasesSection'
import { useAttributesStepView } from './useAttributesStepView'

/**
 * A etapa Atributos do Ordem (o redesenho Grimório, C5): sem catálogo, os cinco atributos com o "−" e o
 * "+", o que sobra dos pontos e o motivo de cada botão apagado. Com o NEX, os aumentos de atributo
 * alcançados, um por seção, e o valor final de cada atributo; a Ajuda diz o que o valor quer dizer na
 * rolagem e o que ele soma na ficha, com os números do motor.
 *
 * O foco: ao abrir, a etapa não o toma. O "−" e o "+" ficam no lugar, com o foco; o aumento que se
 * completa fecha a seção e leva o foco ao botão dela (`CollapsibleChoice`).
 */
export function AttributesStep({ help, pending }: StepBodyProps) {
  const view = useAttributesStepView(help)
  const setAttribute = useOrdemStore(state => state.setAttribute)
  const setAttributeIncreaseChoice = useOrdemStore(state => state.setAttributeIncreaseChoice)
  const target = pending.length > 0 ? view.pendingTarget : null
  return (
    <div className="grid gap-6">
      <StepIntro title="Distribua os atributos" lead={view.lead} />
      {view.help && <Callout tone="help" title="Ajuda ligada." text={view.help} />}
      <AttributeTable rows={view.rows} budget={view.budget} showFinal={view.showFinal} pending={target === 'table'} onChange={setAttribute} />
      {view.increases && (
        <IncreasesSection increases={view.increases} target={typeof target === 'number' ? target : null} onPick={setAttributeIncreaseChoice} />
      )}
    </div>
  )
}
