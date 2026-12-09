import { formatModifier } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import type { RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { BreakdownList, type BreakdownItem } from '../../../../core/ui/content/BreakdownList'
import { Note } from '../../../../core/ui/content/Note'
import { describeModeOnNumber, formatExtraDice, type ShownRoll } from './recipeFormat'

/**
 * O "de onde vem" da jogada, o passo de dentro da folha da receita (o `from` do protótipo): o dado, os
 * dados a mais com o nome de quem os dá (a Bênção, o Auxílio Divino; no crítico, dobrados, menos os
 * que a mesa tirou do dobro) e cada parcela do modificador, com a fórmula inteira no total. O modo não
 * entra na conta: a nota diz que ele muda o jeito de rolar.
 */
export function RecipeSource({ entry, shown, critMode, undoubled }: {
  /** A jogada com a mesa e a Inspiração já somadas ao modo. */
  entry: RollGuideEntry
  shown: ShownRoll
  critMode: boolean
  undoubled: readonly string[]
}) {
  const items: BreakdownItem[] = [
    ...(shown.dice ? [{ label: 'Dado', value: shown.dice }] : []),
    ...(entry.extraDice ?? []).map(d => ({
      label: d.label,
      value: formatExtraDice(d, critMode && !undoubled.includes(d.label) ? 2 : 1, true),
    })),
    ...entry.breakdown.map(b => ({ label: b.label, value: formatModifier(b.value) })),
  ]
  const mode = describeModeOnNumber(entry)
  return (
    <div className="grid gap-3">
      <p className="text-body text-ink">
        <strong className="font-semibold">{entry.label}</strong>
        {critMode && ' (crítico)'}: <span className="tabular-nums lining-nums">{shown.formula}</span>
      </p>
      <BreakdownList items={items} total={{ label: 'Total', value: shown.formula }} />
      {mode && <Note>{mode}</Note>}
    </div>
  )
}
