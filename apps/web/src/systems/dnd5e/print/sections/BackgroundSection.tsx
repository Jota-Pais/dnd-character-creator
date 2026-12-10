import { PrintEntry, PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { getBackground } from '@rpg/rules/systems/dnd5e/utils/backgroundUtils'
import type { PrintSheet } from '../printSheet'

/** A característica do antecedente: a regra de mesa que o jogador aciona (Contatos, Refúgio…). */
export function BackgroundSection({ sheet }: { sheet: PrintSheet }) {
  const background = sheet.draft.background ? getBackground(sheet.draft.background) : undefined
  if (!background) return null
  return (
    <PrintSection title="Característica de Antecedente">
      <PrintEntry term={`${background.feature.name}.`}>{background.feature.description}</PrintEntry>
    </PrintSection>
  )
}
