import type { GuideExtraDice } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { LinkButton } from '../../../../core/ui/actions/LinkButton'
import { Pick } from '../../../../core/ui/choice/Pick'
import { Card } from '../../../../core/ui/content/Card'
import { formatExtraDice } from './recipeFormat'

/**
 * A caixa do acerto crítico, na folha de dano aberta como crítico: a regra (pág. 198), o que vale só
 * no crítico e fica fora da fórmula (Ataques Selvagens, Crítico Brutal), os dados a mais que o livro
 * também dobra — com o "desmarcar" de um grupo, só desta folha (item 6 de regras-dano-e-morte.md) — e
 * o "Não foi crítico", que volta ao dano normal.
 */
export function CritBox({ notes, extraDice, undoubled, onToggleDoubled, onLeave }: {
  notes: readonly string[]
  extraDice: readonly GuideExtraDice[]
  /** Os grupos de dados a mais que a mesa tirou do dobro, pelo rótulo. */
  undoubled: readonly string[]
  /** `doubled`: o grupo passa a dobrar. */
  onToggleDoubled: (label: string, doubled: boolean) => void
  onLeave: () => void
}) {
  return (
    <Card className="grid gap-2">
      <p className="text-small text-ink">Acerto crítico: os dados de dano dobram, o modificador não (pág. 198).</p>
      {notes.length > 0 && (
        <ul className="grid list-disc gap-1 pl-5 text-small text-ink-muted">
          {notes.map((n, i) => (
            <li key={i} data-testid="crit-note">{n}</li>
          ))}
        </ul>
      )}
      {extraDice.length > 0 && (
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-small text-ink-muted">
            O livro dobra também os dados a mais (pág. 198); desmarque um só se a mesa decidir diferente:
          </legend>
          <div className="flex flex-wrap gap-2">
            {extraDice.map(d => {
              const undone = undoubled.includes(d.label)
              return (
                <Pick key={d.label} kind="checkbox" checked={!undone} onToggle={() => onToggleDoubled(d.label, undone)}>
                  Dobrar {formatExtraDice(d)} ({d.label})
                </Pick>
              )
            })}
          </div>
        </fieldset>
      )}
      <LinkButton className="justify-self-start" onClick={onLeave}>
        Não foi crítico
      </LinkButton>
    </Card>
  )
}
