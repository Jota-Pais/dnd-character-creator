import { PrintNote, PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintField } from '../../../../core/ui/print/PrintNumbers'
import { getBackground, getBackgroundDetailPrompt, ROLEPLAY_FIELDS } from '@rpg/rules/systems/dnd5e/utils/backgroundUtils'
import type { PrintSheet } from '../printSheet'

/**
 * A interpretação (cap. 4): o app não escolhe nada disso, então ficam as linhas para o lápis, com a
 * tabela de detalhe do antecedente (Tramoia, Especialidade…) quando ele tem uma: as opções do livro
 * na ordem do dado.
 */
export function RoleplaySection({ sheet }: { sheet: PrintSheet }) {
  const background = sheet.draft.background ? getBackground(sheet.draft.background) : undefined
  const detail = getBackgroundDetailPrompt(background)
  return (
    <PrintSection title="Personagem (preencha a lápis)">
      <div className="grid gap-2">
        {ROLEPLAY_FIELDS.map(field => (
          <PrintField key={field.label} label={field.label} lines={field.lines - 1} />
        ))}
        {detail && (
          <div>
            <PrintField label={detail.label} />
            <PrintNote className="mt-0.5">
              ({detail.instruction}) {detail.optionsLine}
            </PrintNote>
          </div>
        )}
      </div>
    </PrintSection>
  )
}
