import { Sheet } from '../../../../core/ui/layers/Sheet'
import { RollRecipeBody, type RollRecipeBodyProps } from './RollRecipeBody'

export type { RecipeLink } from './recipeFormat'

/**
 * A folha da "receita" de uma jogada (DESIGN.md, Jogo; o `attack` do `vLayer` no protótipo): o
 * embrulho fino do corpo (`RollRecipeBody`), com o título da jogada. O "de onde vem" do número e o
 * dano do ataque abrem como passo dentro dela, nunca como folha nova (`useSheetSteps`).
 */
export function RollRecipeSheet({ onClose, onFocusAway, ...body }: RollRecipeBodyProps & {
  onClose: () => void
  /** Quem abriu a folha sumiu com a ação dela (ver `Sheet`). */
  onFocusAway?: () => void
}) {
  return (
    <Sheet title={body.entry.label} onClose={onClose} onFocusAway={onFocusAway}>
      <RollRecipeBody {...body} onDone={onClose} />
    </Sheet>
  )
}
