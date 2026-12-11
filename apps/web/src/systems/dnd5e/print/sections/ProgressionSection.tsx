import { PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintFeature } from '../../../../core/ui/print/PrintEntries'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { allClassEntries } from '@rpg/rules/systems/dnd5e/utils/multiclassUtils'
import { formatUnmetPick, getProgressionChoiceBlocks } from '@rpg/rules/systems/dnd5e/utils/progressionOptions'
import { getClassManeuverSaveDc, isManeuverSlot } from '@rpg/rules/systems/dnd5e/utils/maneuverUtils'
import { SheetLabel, SheetSubheading } from '../sheetParts'
import type { PrintSheet } from '../printSheet'

/**
 * As escolhas que se usam na mesa (manobras, invocações, metamagia, totem, terreno, presa), o mesmo
 * bloco da Revisão, com o texto de cada uma. A CD das manobras vem uma vez, no primeiro grupo de
 * manobras da classe. Os Segredos Mágicos saem com as magias do bardo, não aqui.
 */
export function ProgressionSection({ sheet }: { sheet: PrintSheet }) {
  const blocks = getProgressionChoiceBlocks(allClassEntries(sheet.draft))
  if (blocks.length === 0) return null
  const maneuverDc = getClassManeuverSaveDc(sheet.draft, sheet.finalScores)
  return (
    <PrintSection title="Escolhas de Progressão" flow columns>
      {blocks.map(({ entry, slots }) => {
        const firstManeuverSlot = slots.find(({ slot }) => isManeuverSlot(slot))?.slot
        return (
          <div key={entry.classId} className="space-y-2">
            {sheet.isMulticlass && <SheetSubheading>{getClass(entry.classId)?.name}</SheetSubheading>}
            {slots.map(({ slot, picks }) => (
              <div key={slot.id} className="space-y-1.5">
                <SheetLabel>
                  {slot.label}
                  {slot.cumulative ? ` (nv ${slot.level})` : ''}
                </SheetLabel>
                {maneuverDc && slot === firstManeuverSlot && <p className="font-semibold">{maneuverDc}</p>}
                {picks.map(pick => (
                  <PrintFeature key={pick.id} name={pick.name} level={sheet.isMulticlass ? 4 : 3}>
                    <p>
                      {pick.text}
                      {pick.unmet && (
                        <>
                          {' '}
                          <strong className="font-semibold">{formatUnmetPick(pick.unmet)}</strong>
                        </>
                      )}
                    </p>
                  </PrintFeature>
                ))}
              </div>
            ))}
          </div>
        )
      })}
    </PrintSection>
  )
}
