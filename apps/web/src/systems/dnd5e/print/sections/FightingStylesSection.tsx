import { PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintFeature } from '../../../../core/ui/print/PrintEntries'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { getSheetFightingStyles } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import type { PrintSheet } from '../printSheet'

/** O Estilo de Luta de cada classe que o dá, com o texto: o número (a Arquearia, a Defesa) já está na ficha. */
export function FightingStylesSection({ sheet }: { sheet: PrintSheet }) {
  const styles = getSheetFightingStyles(sheet.draft)
  if (styles.length === 0) return null
  return (
    <PrintSection title="Estilo de Luta">
      <div className="space-y-2">
        {styles.map(({ classId, style }) => (
          <PrintFeature key={classId} name={style.name} meta={sheet.isMulticlass ? getClass(classId)?.name : undefined}>
            <p>{style.description}</p>
          </PrintFeature>
        ))}
      </div>
    </PrintSection>
  )
}
