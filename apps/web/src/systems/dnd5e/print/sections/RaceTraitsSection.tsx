import { PrintEntry, PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { getRace, getSubrace, getEffectiveTraitsWithChoices } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import type { PrintSheet } from '../printSheet'

/** Os traços da raça e da sub-raça, com a escolha feita neles (o truque, o idioma). */
export function RaceTraitsSection({ sheet }: { sheet: PrintSheet }) {
  const { draft } = sheet
  const race = draft.race ? getRace(draft.race) : undefined
  const subrace = race && draft.subrace ? getSubrace(race, draft.subrace) ?? null : null
  const traits = race ? getEffectiveTraitsWithChoices(race, subrace, draft.raceChoices) : []
  return (
    <PrintSection title="Traços Raciais" flow>
      <div className="grid gap-1">
        {traits.map(({ trait, chosen }, i) => (
          <PrintEntry key={`${i}-${trait.name}`} term={`${trait.name}.`}>
            {trait.description}
            {chosen && (
              <>
                {' '}
                <span className="text-print-muted">Escolha:</span> <strong className="font-semibold">{chosen}</strong>
              </>
            )}
          </PrintEntry>
        ))}
      </div>
    </PrintSection>
  )
}
