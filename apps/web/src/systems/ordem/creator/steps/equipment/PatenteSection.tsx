import { useId } from 'react'
import type { OrdemPatenteId } from '@rpg/rules/systems/ordem/types/patente'
import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import { Callout } from '../../../../../core/ui/content/Callout'
import { Meter } from '../../../../../core/ui/content/Meter'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import { ChangeAnnouncer } from '../../../../../core/ui/layers/ChangeAnnouncer'
import type { PatenteView } from './limits'

export interface PatenteSectionProps {
  view: PatenteView
  /** A patente é o que falta (itens demais, ou maldição que ela não libera). */
  pendingTarget: boolean
  onPatente: (patente: OrdemPatenteId) => void
}

/**
 * A patente e o que ela libera, no topo da etapa: a escolha da patente, as vagas de cada categoria
 * (Tabela 3.1, as em uso e as livres) e a carga, com a barra e o que a sobrecarga custa. O que passa
 * do limite fica à vista, com o que fazer.
 */
export function PatenteSection({ view, pendingTarget, onPatente }: PatenteSectionProps) {
  const id = useId()
  const load = view.load
  return (
    <StepSection title="Patente e limites">
      <div data-pending-target={pendingTarget ? '' : undefined}>
        <ChoiceGroup label="Patente" kind="radio" layout="picks" items={view.options} onToggle={onPatente} />
      </div>
      <div className="grid gap-1.5">
        <p id={`${id}-vagas`} className="text-small text-ink-muted">
          Itens por categoria (Tabela 3.1, p. 52). A categoria 0 não tem limite: só a carga a limita.
        </p>
        <ul aria-labelledby={`${id}-vagas`} className="grid gap-1">
          {view.rows.map(row => (
            <li key={row.category} className="flex items-baseline justify-between gap-3 text-body">
              <span className="text-ink">{row.name}</span>{' '}
              <span className="text-right text-small text-ink-muted tabular-nums">{row.text}</span>
            </li>
          ))}
        </ul>
      </div>
      {view.overflow && <Callout title="Itens demais para a patente." text={view.overflow} />}
      {view.cursesBlocked && <Callout title="Maldição acima da patente." text={view.cursesBlocked} />}
      <div className="grid gap-1.5">
        <p className="flex items-baseline justify-between gap-3">
          <span className="text-body font-semibold text-ink">Carga</span>{' '}
          <span className="text-small text-ink-muted tabular-nums">{load.text}</span>
        </p>
        <Meter label="Carga" value={load.spaces} max={load.capacity} band={load.band} valueText={load.text} />
        <p className="text-meta text-ink-faint">
          O limite vem da Força: 5 espaços por ponto (2 com Força 0), mais o que itens e poderes somam.
        </p>
        <ChangeAnnouncer text={`Carga: ${load.text}`} />
      </div>
      {load.warning && <Callout title={load.impossible ? 'Carga acima do dobro.' : 'Sobrecarregado.'} text={load.warning} />}
    </StepSection>
  )
}
