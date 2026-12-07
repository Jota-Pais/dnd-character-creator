import type { ResourceUnit } from '@rpg/rules/systems/dnd5e/types/effects'
import {
  describeResource, groupResourcesBySource, resourceGroupsNeedLabels, resourceSourceLabel, type SheetResource,
} from '@rpg/rules/systems/dnd5e/utils/classResourceUtils'
import { getResourceAvailable, recoverResource, spendResource } from '@rpg/rules/systems/dnd5e/utils/playState'
import { RemainingTrack, UsesTrack } from '../UsesTrack'
import type { PlayTabProps } from '../usePlayView'

const UNIT_LABEL: Record<ResourceUnit, string> = { uses: 'usos', points: 'pontos', hp: 'PV', dice: 'dados' }

/** Os textos de `describeResource` são pedaços de linha ("recupera em descanso longo"): aqui viram frase. */
const sentence = (text: string) => `${text[0].toUpperCase()}${text.slice(1)}${/[.!?]$/.test(text) ? '' : '.'}`

/** Um recurso: nome, dado e grandeza, os usos (bolinhas ou "restam X de Y") e a recarga escrita. */
function ResourceRow({ resource, view }: { resource: SheetResource; view: PlayTabProps }) {
  const { state, sheet, run } = view
  const d = describeResource(resource)
  const available = getResourceAvailable(state, sheet, resource.id)
  const head = [d.die, d.amount].filter(Boolean).join(' · ')
  const spend = (amount: number) => run((st, sh) => spendResource(st, sh, resource.id, amount))
  const recover = (amount: number) => run((st, sh) => recoverResource(st, sh, resource.id, amount))

  return (
    <li className="py-2">
      <p className="text-sm text-parchment-100">
        {d.name}
        {head && <span className="ml-1.5 text-parchment-400">{head}</span>}
      </p>
      {typeof resource.uses === 'number' && typeof available === 'number' && d.track?.kind === 'circles' && (
        <UsesTrack
          label={d.name}
          total={resource.uses}
          available={available}
          onSpend={() => spend(1)}
          onRecover={() => recover(1)}
        />
      )}
      {typeof resource.uses === 'number' && typeof available === 'number' && d.track?.kind === 'remaining' && (
        <RemainingTrack
          label={d.name}
          unitLabel={UNIT_LABEL[resource.unit]}
          total={resource.uses}
          available={available}
          amountInput={resource.unit === 'hp'}
          onSpend={spend}
          onRecover={recover}
        />
      )}
      {resource.uses === 'unlimited' && <p className="text-xs text-parchment-400">Usos ilimitados.</p>}
      {d.recharge && <p className="text-[11px] text-parchment-500">{sentence(d.recharge)}</p>}
      {d.notes.map((n, i) => <p key={i} className="text-[11px] text-parchment-500 leading-snug">{sentence(n)}</p>)}
    </li>
  )
}

/**
 * Os recursos da ficha (`sheet.resources`: Fúria, Chi, Inspiração de Bardo, Cura pelas Mãos, Sortudo,
 * o uso da magia do Iniciado em Magia), com os usos e a recarga, um bloco por origem (classe, raça,
 * talento). Moram na aba Estado desde a C6: são o que a ficha gasta, e a aba Magia só aparece para quem
 * conjura. Do md para cima, uma origem por coluna.
 */
export function ResourcesSection(view: PlayTabProps) {
  const groups = groupResourcesBySource(view.sheet.resources)
  const labelGroups = resourceGroupsNeedLabels(groups)
  return (
    <div className="space-y-3 md:space-y-0 md:grid md:grid-cols-2 md:items-start md:gap-x-6 md:gap-y-3">
      {groups.map(g => (
        <div key={`${g.source.kind}:${g.source.id}`}>
          {labelGroups && <p className="font-fantasy text-sm text-gold-400">{resourceSourceLabel(g.source)}</p>}
          <ul className="divide-y divide-parchment-900">
            {g.resources.map(r => <ResourceRow key={r.id} resource={r} view={view} />)}
          </ul>
        </div>
      ))}
    </div>
  )
}
