import { PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintBlank, PrintTrack } from '../../../../core/ui/print/PrintNumbers'
import {
  groupResourcesBySource, resourceGroupsNeedLabels, resourceSourceLabel, type SheetResource,
} from '@rpg/rules/systems/dnd5e/utils/classResourceUtils'
import { getSheetResources } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { SheetSubheading } from '../sheetParts'
import { resourceLineParts } from '../printText'
import type { PrintSheet } from '../printSheet'

/**
 * Os recursos de cada classe, da raça e dos talentos, com a origem: um bloco por origem, com o nome
 * em cima quando há mais de uma (ou a única não é a classe). Um recurso por linha: o dado, os usos,
 * como marcar a lápis e quando voltam.
 */
export function ResourcesSection({ sheet }: { sheet: PrintSheet }) {
  const groups = groupResourcesBySource(getSheetResources(sheet.draft, sheet.finalScores))
  if (groups.length === 0) return null
  const labeled = resourceGroupsNeedLabels(groups)
  return (
    <PrintSection title="Recursos">
      {groups.map(({ source, resources }) => (
        <div key={`${source.kind}-${source.id}`}>
          {labeled && <SheetSubheading>{resourceSourceLabel(source)}</SheetSubheading>}
          {resources.map(resource => (
            <ResourceLine key={resource.id} resource={resource} />
          ))}
        </div>
      ))}
    </PrintSection>
  )
}

/**
 * "Fúria — 2 usos ○ ○ (recupera em descanso longo)": o nome em negrito, as bolinhas para marcar cada
 * uso ou, no poço grande ou de PV, que se gasta aos poucos, o branco do que sobrou ("___ restantes"),
 * e quando volta, na tinta de apoio.
 */
function ResourceLine({ resource }: { resource: SheetResource }) {
  const { head, body, track, tail } = resourceLineParts(resource)
  return (
    <p>
      <strong className="font-semibold">{head}</strong>
      {body && ` — ${body}`}
      {track?.kind === 'circles' && (
        <>
          {' '}
          <PrintTrack count={track.count} label={resource.name} />
        </>
      )}
      {track?.kind === 'remaining' && (
        <>
          , <PrintBlank /> restantes
        </>
      )}
      {tail && <span className="text-print-muted">{` (${tail})`}</span>}
    </p>
  )
}
