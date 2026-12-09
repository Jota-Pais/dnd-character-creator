import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Sheet, type SheetHandle } from '../../../../core/ui/layers/Sheet'
import type { RecipeStep } from './recipeFormat'
import { RollRecipeBody, type RollRecipeBodyProps } from './RollRecipeBody'

export type { RecipeLink } from './recipeFormat'

/**
 * A folha da "receita" de uma jogada (DESIGN.md, Jogo; o `attack` do `vLayer` no protótipo): o
 * embrulho fino do corpo (`RollRecipeBody`), com o título da jogada. O "de onde vem" do número abre
 * como passo de dentro da mesma folha, nunca como folha nova: o título vira "De onde vem", o "←" do
 * cabeçalho (e o voltar do Android) volta ao que rolar, e o foco vai ao título e, na volta, ao botão
 * que o abriu.
 */
export function RollRecipeSheet({ onClose, onFocusAway, ...body }: RollRecipeBodyProps & {
  onClose: () => void
  /** Quem abriu a folha sumiu com a ação dela (ver `Sheet`). */
  onFocusAway?: () => void
}) {
  const [step, setStep] = useState<RecipeStep>('recipe')
  const sheetRef = useRef<SheetHandle>(null)

  // O botão do "de onde vem" sai com o passo: o foco vai ao título novo.
  function openSource() {
    flushSync(() => setStep('source'))
    sheetRef.current?.focusTitle()
  }

  return (
    <Sheet
      ref={sheetRef}
      title={step === 'source' ? 'De onde vem' : body.entry.label}
      onClose={onClose}
      onBack={step === 'source' ? () => setStep('recipe') : undefined}
      backLabel="Voltar ao que rolar"
      onFocusAway={onFocusAway}
    >
      <RollRecipeBody {...body} step={step} onOpenSource={openSource} onDone={onClose} />
    </Sheet>
  )
}
