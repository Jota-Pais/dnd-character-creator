import { PrintEntry, PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { getCharacterFeats } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { getFeatManeuverBlock } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { REPEATED_FEAT_MANEUVER_NOTE } from '@rpg/rules/systems/dnd5e/utils/maneuverUtils'
import { LabeledLine, SheetRuleText } from '../sheetParts'
import type { PrintSheet } from '../printSheet'

/**
 * Os talentos, com a origem (a raça, o Incremento de que nível), o texto do livro e a escolha feita
 * neles. As manobras do Adepto Marcial vêm embaixo do talento, com a CD; a que o Mestre de Batalha já
 * conhece sai com o aviso.
 */
export function FeatsSection({ sheet }: { sheet: PrintSheet }) {
  const feats = getCharacterFeats(sheet.draft)
  if (feats.length === 0) return null
  return (
    <PrintSection title="Talentos" flow>
      {feats.map(({ feat, origin, chosen, chosenLabel }) => {
        const maneuvers = getFeatManeuverBlock(sheet.draft, feat.id, sheet.finalScores)
        return (
          <div key={feat.id} className="mt-1.5 first:mt-0">
            <PrintEntry term={`${feat.name}.`} meta={origin} />
            <SheetRuleText text={feat.description} />
            {chosen && (
              <LabeledLine label={chosenLabel ?? 'Escolha'}>
                <strong className="font-semibold">{chosen}</strong>
              </LabeledLine>
            )}
            {maneuvers && (
              <div className="mt-0.5 grid gap-0.5 pl-2">
                <p className="font-semibold">{maneuvers.saveDc}</p>
                {maneuvers.maneuvers.map(maneuver => (
                  <PrintEntry key={maneuver.id} term={`${maneuver.name}.`}>
                    {maneuver.text}
                    {maneuver.repeated && <strong className="font-semibold"> {REPEATED_FEAT_MANEUVER_NOTE}</strong>}
                  </PrintEntry>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </PrintSection>
  )
}
