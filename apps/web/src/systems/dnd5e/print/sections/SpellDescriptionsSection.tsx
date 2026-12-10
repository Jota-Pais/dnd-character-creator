import { PrintEntry, PrintNote, PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { listKnownSpells } from '@rpg/rules/systems/dnd5e/utils/sheetModel'
import { SheetRuleText } from '../sheetParts'
import { describeSpellFacts, describeSpellKind } from '../printText'
import type { PrintSheet } from '../printSheet'

/**
 * O texto de cada magia que o personagem conhece, uma vez cada, os truques primeiro e depois por
 * nível. Vem no fim, a partir de uma folha nova, porque é a parte que mais cresce: um bardo de nível
 * alto tem dezenas de magias, e elas empurrariam o resto da ficha. A seção continua de uma folha para
 * a outra, mas nenhuma magia se parte no meio.
 */
export function SpellDescriptionsSection({ sheet }: { sheet: PrintSheet }) {
  const spells = listKnownSpells(sheet.known)
  if (spells.length === 0) return null
  return (
    <PrintSection title={`Magias — descrições (${spells.length})`} flow className="break-before-page">
      <div className="grid gap-2.5">
        {spells.map(spell => (
          <article key={spell.id} className="break-inside-avoid">
            <PrintEntry term={spell.name} meta={`— ${describeSpellKind(spell)}`} />
            <PrintNote className="mb-0.5">{describeSpellFacts(spell)}</PrintNote>
            <SheetRuleText text={spell.description} />
          </article>
        ))}
      </div>
    </PrintSection>
  )
}
