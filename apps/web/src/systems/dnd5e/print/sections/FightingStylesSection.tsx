import { PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { getSheetFightingStyles } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import type { PrintSheet } from '../printSheet'

/** O Estilo de Luta de cada classe que o dá, com o texto: o número (a Arquearia, a Defesa) já está na ficha. */
export function FightingStylesSection({ sheet }: { sheet: PrintSheet }) {
  const styles = getSheetFightingStyles(sheet.draft)
  if (styles.length === 0) return null
  return (
    <PrintSection title="Estilo de Luta">
      <div className="grid gap-1">
        {styles.map(({ classId, style }) => (
          <p key={classId}>
            {sheet.isMulticlass && <span className="text-print-muted">{getClass(classId)?.name}: </span>}
            <strong className="font-semibold">{style.name}.</strong> {style.description}
          </p>
        ))}
      </div>
    </PrintSection>
  )
}
