import { Button } from '../../../../../core/ui/actions/Button'
import { Callout } from '../../../../../core/ui/content/Callout'
import type { TrilhaIssue } from './trilhaView'

export interface TrilhaIssueCalloutProps {
  issue: TrilhaIssue
  /** O aviso é o item que falta: o "Resolver agora" traz o foco ao primeiro botão. */
  pendingTarget: boolean
  /** Volta à lista das trilhas. */
  onBrowse: () => void
  /** Vai à etapa Perícias, onde se treina a perícia que a trilha pede. */
  onSkills: () => void
}

/**
 * A trilha escolhida que não vale nesta ficha (o Médico de Campo sem Medicina): o motivo e as duas
 * saídas, trocar de trilha ou treinar a perícia na etapa dona dela. A escolha continua marcada.
 */
export function TrilhaIssueCallout({ issue, pendingTarget, onBrowse, onSkills }: TrilhaIssueCalloutProps) {
  return (
    <div data-pending-target={pendingTarget ? '' : undefined}>
      <Callout title="Esta trilha não vale aqui." text={issue.text}>
        <div className="flex flex-wrap gap-2">
          <Button onClick={onBrowse}>Escolher outra trilha</Button>
          {issue.skill && <Button variant="ghost" onClick={onSkills}>Ir para Perícias</Button>}
        </div>
      </Callout>
    </div>
  )
}
