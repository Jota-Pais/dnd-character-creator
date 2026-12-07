import { useState } from 'react'
import { joinPt } from '@rpg/rules/core/utils/text'

/** A pergunta antes de uma troca que apaga escolhas, com os verbos do `Dialog`. */
export interface ChangeQuestion {
  title: string
  text: string
  confirmLabel: string
  cancelLabel: string
}

/** A pergunta antes de trocar uma escolha que apaga outras (a subclasse com escolhas feitas). */
export function describeChoiceChange(from: string, to: string, losses: readonly string[]): ChangeQuestion {
  return {
    title: `Trocar ${from} por ${to}?`,
    text: `A troca apaga o que dependia da escolha anterior: ${joinPt(losses)}.`,
    confirmLabel: `Trocar por ${to}`,
    cancelLabel: `Manter ${from}`,
  }
}

/** A troca que espera a resposta do diálogo: a pergunta e o que fazer no confirmar. */
export interface AskedChange {
  question: ChangeQuestion
  apply: () => void
  /** Para onde vai o foco quando a confirmação leva quem abriu o diálogo (o "Remover" do que saiu). */
  focusAway?: () => void
}

export interface ChangeAsking {
  /** A troca com o diálogo aberto (o `ChangeDialog` a mostra). */
  asked: AskedChange | null
  ask: (change: AskedChange) => void
  /** O verbo que confirma ("Trocar por…"): faz a troca e fecha. */
  confirm: () => void
  /** O que mantém ("Manter…"), e também o Esc, a cortina e o voltar do Android: fecha sem trocar. */
  cancel: () => void
}

/**
 * A troca que pergunta antes, uma por vez: quem chama decide se há o que perder e, havendo, pergunta;
 * o `ChangeDialog` mostra a pergunta, e só o "sim" faz a troca. O mesmo nas etapas dos dois sistemas.
 */
export function useAskedChange(): ChangeAsking {
  const [asked, setAsked] = useState<AskedChange | null>(null)
  return {
    asked,
    ask: setAsked,
    confirm: () => {
      asked?.apply()
      setAsked(null)
    },
    cancel: () => setAsked(null),
  }
}
