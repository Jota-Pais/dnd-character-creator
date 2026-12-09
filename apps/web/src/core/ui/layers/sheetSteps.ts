import { createContext, useContext, type ReactNode } from 'react'

/** Um passo dentro da folha: o título dele, o conteúdo e o nome do "←" que volta ao de baixo. */
export type SheetStep = {
  title: ReactNode
  content: ReactNode
  /** O nome do "←", quando ele diz mais que "Voltar" ("Voltar a Conjurar"). */
  backLabel?: string
}

/**
 * A navegação dentro da folha: abrir um passo por cima do que está à vista, voltar ao de baixo e
 * fechar a folha inteira (a tarefa do passo acabou, como o "Falhei: encerrar" da concentração).
 */
export type SheetSteps = {
  push: (step: SheetStep) => void
  pop: () => void
  close: () => void
}

export const SheetStepsContext = createContext<SheetSteps | null>(null)

/**
 * Os passos da folha em volta. Fora de uma folha, `null`: quem abre um detalhe (a receita de uma
 * jogada, o "de onde vem" de um número) o abre como passo quando já está numa folha, e na folha da
 * tela quando não está. Nunca uma folha por cima de outra.
 */
export function useSheetSteps(): SheetSteps | null {
  return useContext(SheetStepsContext)
}
