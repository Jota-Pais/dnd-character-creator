import { formatModifier } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { BreakdownList } from '../../../../core/ui/content/BreakdownList'
import { Section } from '../../../../core/ui/content/Section'
import { Sheet } from '../../../../core/ui/layers/Sheet'
import type { NumberSource } from './numberSources'

/**
 * O "de onde vem este número" de um valor que não se rola (a CA, a CD de magia, a Percepção passiva),
 * sem o `Sheet`: o número em destaque, a dica, as linhas condicionais (fora do número) e a conta
 * parcela a parcela, com a primeira como está (a base) e as outras com o sinal.
 */
export function NumberSourceBody({ source }: { source: NumberSource }) {
  return (
    <div className="grid gap-4 font-sans">
      <div className="grid gap-1">
        <p data-testid="source-value" className="text-stat font-semibold text-ink tabular-nums lining-nums">{source.value}</p>
        {source.hint && <p className="text-small text-ink-muted">{source.hint}</p>}
      </div>
      {source.notes.length > 0 && (
        <ul className="grid list-disc gap-1 pl-5 text-small text-ink-muted">
          {source.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
      <Section title="De onde vem" level={3}>
        <div data-testid="source-items">
          <BreakdownList
            items={source.items.map((item, i) => ({ label: item.label, value: i === 0 ? item.value : formatModifier(item.value) }))}
            total={{ label: 'Total', value: source.value }}
          />
        </div>
        {source.formula && <p className="text-meta text-ink-faint tabular-nums lining-nums">{source.formula}</p>}
      </Section>
    </div>
  )
}

/** A folha do "de onde vem" de um número que não se rola: o título do número e o corpo (`NumberSourceBody`). */
export function NumberSourceSheet({ source, onClose }: { source: NumberSource; onClose: () => void }) {
  return (
    <Sheet title={source.title} onClose={onClose}>
      <NumberSourceBody source={source} />
    </Sheet>
  )
}
