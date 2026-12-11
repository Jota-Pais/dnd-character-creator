import { PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintRuleEntry, PrintRuleParagraph } from '../../../../core/ui/print/PrintEntries'
import { listKnownSpells } from '@rpg/rules/systems/dnd5e/utils/sheetModel'
import { SheetRuleText } from '../SheetRuleText'
import { describeSpellKind, getSpellFacts, splitSpellText } from '../printText'
import type { PrintSheet } from '../printSheet'

/**
 * O texto de cada magia que o personagem conhece, uma vez cada, os truques primeiro e depois por
 * nível, como no livro: o nome, o nível e a escola em itálico, os fatos com o rótulo e o texto, com o
 * "Em níveis superiores" no parágrafo dele. Vem no fim, a partir de uma folha nova, porque é a parte
 * que mais cresce: um bardo de nível alto tem dezenas de magias, e elas empurrariam o resto da ficha.
 * Corre em duas colunas, de uma folha para a outra; o cabeçalho da magia não fica sozinho no pé.
 */
export function SpellDescriptionsSection({ sheet }: { sheet: PrintSheet }) {
  const spells = listKnownSpells(sheet.known)
  if (spells.length === 0) return null
  return (
    <PrintSection title={`Magias — descrições (${spells.length})`} flow columns className="break-before-page">
      {spells.map(spell => {
        const text = splitSpellText(spell.description)
        return (
          <PrintRuleEntry key={spell.id} title={spell.name} subtitle={describeSpellKind(spell)} facts={getSpellFacts(spell)}>
            <SheetRuleText text={text.body} />
            {text.higherLevels && <PrintRuleParagraph label="Em níveis superiores.">{text.higherLevels}</PrintRuleParagraph>}
          </PrintRuleEntry>
        )
      })}
    </PrintSection>
  )
}
