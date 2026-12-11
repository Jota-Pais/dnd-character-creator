import { PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintFeature } from '../../../../core/ui/print/PrintEntries'
import { getBackground } from '@rpg/rules/systems/dnd5e/utils/backgroundUtils'
import type { PrintSheet } from '../printSheet'

/** A característica do antecedente: a regra de mesa que o jogador aciona (Contatos, Refúgio…). */
export function BackgroundSection({ sheet }: { sheet: PrintSheet }) {
  const background = sheet.draft.background ? getBackground(sheet.draft.background) : undefined
  if (!background) return null
  return (
    <PrintSection title="Característica de Antecedente">
      <PrintFeature name={background.feature.name} meta={background.name}>
        <p>{background.feature.description}</p>
      </PrintFeature>
    </PrintSection>
  )
}
