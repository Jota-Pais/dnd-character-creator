import { PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintTrack } from '../../../../core/ui/print/PrintNumbers'
import { describeInnateSpellUsage } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { ABILITY_LABELS } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import type { PrintSheet } from '../printSheet'

/**
 * As magias da raça: o truque escolhido (o Alto Elfo) e as inatas já liberadas no nível, com o jeito
 * de usar, a bolinha do uso por descanso e o atributo de conjuração que o traço declara.
 */
export function RaceSpellsSection({ sheet }: { sheet: PrintSheet }) {
  const { raceCantrip, innate } = sheet.known
  if (!raceCantrip && innate.length === 0) return null
  return (
    <PrintSection title="Magias Raciais">
      {raceCantrip && <p>{raceCantrip.name} (truque)</p>}
      {innate.map(({ innate: trait, spell }) => {
        const usage = describeInnateSpellUsage(trait, spell.level)
        return (
          <p key={trait.spellId}>
            {spell.name} — {usage.text}
            {usage.limited && (
              <>
                {' '}
                <PrintTrack count={1} label={`Uso de ${spell.name}`} />
              </>
            )}
            {' '}({ABILITY_LABELS[trait.ability].short})
          </p>
        )
      })}
    </PrintSection>
  )
}
