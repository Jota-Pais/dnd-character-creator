import { PrintGrid } from '../../../../core/ui/print/PrintBlocks'
import { PrintStat } from '../../../../core/ui/print/PrintNumbers'
import {
  ALL_ABILITY_SCORES, ABILITY_LABELS, calculateModifier, formatModifier,
} from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import type { PrintSheet } from '../printSheet'

/** Os seis atributos finais (raça e aprimoramentos), cada um em caixa, com o modificador embaixo. */
export function AbilitiesGrid({ sheet }: { sheet: PrintSheet }) {
  return (
    <PrintGrid cols={6}>
      {ALL_ABILITY_SCORES.map(ability => (
        <PrintStat
          key={ability}
          label={ABILITY_LABELS[ability].long}
          value={sheet.finalScores[ability]}
          note={formatModifier(calculateModifier(sheet.finalScores[ability]))}
        />
      ))}
    </PrintGrid>
  )
}
