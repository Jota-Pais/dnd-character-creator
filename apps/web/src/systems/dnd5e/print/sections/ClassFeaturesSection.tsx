import { PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintFeature } from '../../../../core/ui/print/PrintEntries'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { allClassEntries } from '@rpg/rules/systems/dnd5e/utils/multiclassUtils'
import { getSheetClassFeatures } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { SheetSubheading } from '../sheetParts'
import type { PrintSheet } from '../printSheet'

/**
 * As características de cada classe no nível que o personagem tem nela, com os Incrementos e a
 * escolha que a característica mostra ("Escolha: +2 CAR", "Tipo de dano: fogo"). É o texto de mesa
 * de `class-progression-features.json`, o mesmo da etapa Classe e da Revisão.
 */
export function ClassFeaturesSection({ sheet }: { sheet: PrintSheet }) {
  const blocks = allClassEntries(sheet.draft)
    .map(entry => ({ entry, features: getSheetClassFeatures(entry) }))
    .filter(block => block.features.length > 0)
  if (blocks.length === 0) return null
  return (
    <PrintSection title="Habilidades de Classe" flow columns>
      {blocks.map(({ entry, features }) => (
        <div key={entry.classId} className="space-y-2">
          {sheet.isMulticlass && (
            <SheetSubheading>
              {getClass(entry.classId)?.name} {entry.level}°
            </SheetSubheading>
          )}
          {features.map((feature, i) => (
            <PrintFeature key={`${feature.name}-${i}`} name={feature.name} meta={`nível ${feature.level}`} level={sheet.isMulticlass ? 4 : 3}>
              <p>
                {feature.description}
                {feature.chosen && (
                  <>
                    {' '}
                    <span className="text-print-muted">{feature.chosenLabel ?? 'Escolha'}:</span>{' '}
                    <strong className="font-semibold">{feature.chosen}</strong>
                  </>
                )}
              </p>
            </PrintFeature>
          ))}
        </div>
      ))}
    </PrintSection>
  )
}
