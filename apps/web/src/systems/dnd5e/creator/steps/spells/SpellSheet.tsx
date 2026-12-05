import { getSpell } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { GainList } from '../../../../../core/ui/content/GainList'
import { Sheet } from '../../../../../core/ui/layers/Sheet'
import { RuleText } from '../../../ui/RuleText'
import { describeSpellKind, describeSpellRows } from './spellText'

/**
 * O texto inteiro da magia, numa folha (DESIGN.md, Camadas): o tipo, o tempo, o alcance, os
 * componentes, a duração e a descrição do livro. É só leitura: quem marca é a lista, e a folha
 * fecha com o foco de volta no "Ler" que a abriu.
 */
export function SpellSheet({ spellId, onClose }: { spellId: string; onClose: () => void }) {
  const spell = getSpell(spellId)
  if (!spell) return null
  return (
    <Sheet title={spell.name} onClose={onClose}>
      <div className="grid gap-4 font-sans">
        <p className="text-small text-ink-muted">{describeSpellKind(spell)}</p>
        <GainList items={describeSpellRows(spell)} />
        <RuleText text={spell.description} className="text-small text-ink-muted" headingClassName="mt-2.5 text-eyebrow text-ink-faint uppercase first:mt-0" />
      </div>
    </Sheet>
  )
}
