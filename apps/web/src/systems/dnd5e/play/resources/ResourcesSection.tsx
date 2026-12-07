import type { ResourceUnit } from '@rpg/rules/systems/dnd5e/types/effects'
import {
  describeResource, groupResourcesBySource, resourceGroupsNeedLabels, resourceSourceLabel, type SheetResource,
} from '@rpg/rules/systems/dnd5e/utils/classResourceUtils'
import { getResourceAvailable, recoverResource, spendResource } from '@rpg/rules/systems/dnd5e/utils/playState'
import { Section } from '../../../../core/ui/content/Section'
import { UsesTrack } from '../../../../core/ui/content/UsesTrack'
import { RemainingTrack } from './RemainingTrack'
import type { PlayTabProps } from '../usePlayView'

const UNIT_LABEL: Record<ResourceUnit, string> = { uses: 'usos', points: 'pontos', hp: 'PV', dice: 'dados' }

/** Os textos de `describeResource` são pedaços de linha ("recupera em descanso longo"): aqui viram frase. */
const sentence = (text: string) => `${text[0].toUpperCase()}${text.slice(1)}${/[.!?]$/.test(text) ? '' : '.'}`

/** Um recurso: o nome, o dado e a grandeza, os usos (bolinhas ou "Restam X de Y") e a recarga escrita. */
function ResourceRow({ resource, view }: { resource: SheetResource; view: PlayTabProps }) {
  const { state, sheet, run } = view
  const d = describeResource(resource)
  const available = getResourceAvailable(state, sheet, resource.id)
  const head = [d.die, d.amount].filter(Boolean).join(' · ')
  const uses = resource.uses
  const counted = typeof uses === 'number' && typeof available === 'number'
  const spend = (amount: number) => run((st, sh) => spendResource(st, sh, resource.id, amount))
  const recover = (amount: number) => run((st, sh) => recoverResource(st, sh, resource.id, amount))

  return (
    <li className="grid gap-1 py-3 first:pt-0 last:pb-0">
      <p className="text-body text-ink">
        <span className="font-semibold">{d.name}</span>
        {head && <span className="text-small text-ink-muted"> · {head}</span>}
      </p>
      {counted && d.track?.kind === 'circles' && (
        <UsesTrack label={d.name} total={uses} available={available} onSpend={() => spend(1)} onRecover={() => recover(1)} />
      )}
      {counted && d.track?.kind === 'remaining' && (
        <RemainingTrack
          label={d.name}
          unitLabel={UNIT_LABEL[resource.unit]}
          total={uses}
          available={available}
          amountInput={resource.unit === 'hp'}
          onSpend={spend}
          onRecover={recover}
        />
      )}
      {uses === 'unlimited' && <p className="text-small text-ink-muted">Usos ilimitados.</p>}
      {d.recharge && <p className="text-meta text-ink-faint">{sentence(d.recharge)}</p>}
      {d.notes.map((note, i) => (
        <p key={`${i}-${note}`} className="text-meta text-ink-faint">
          {sentence(note)}
        </p>
      ))}
    </li>
  )
}

/**
 * Os recursos da ficha (`sheet.resources`: Fúria, Chi, Inspiração de Bardo, Cura pelas Mãos, Sortudo,
 * o uso da magia do Iniciado em Magia), com os usos e a recarga. Com mais de uma origem (classe, raça,
 * talento), um bloco por origem, com o título dela. Moram na aba Estado desde a C6: são o que a ficha
 * gasta, e a aba Magia só aparece para quem conjura. Do md para cima, uma origem por coluna.
 */
export function ResourcesSection(view: PlayTabProps) {
  const groups = groupResourcesBySource(view.sheet.resources)
  const labelGroups = resourceGroupsNeedLabels(groups)
  return (
    <div className="grid gap-5 md:grid-cols-2 md:items-start md:gap-x-6">
      {groups.map(g => {
        const key = `${g.source.kind}:${g.source.id}`
        const list = (
          <ul className="divide-y divide-line">
            {g.resources.map(r => <ResourceRow key={r.id} resource={r} view={view} />)}
          </ul>
        )
        return labelGroups ? (
          <Section key={key} level={3} title={resourceSourceLabel(g.source)}>
            {list}
          </Section>
        ) : (
          <div key={key}>{list}</div>
        )
      })}
    </div>
  )
}
