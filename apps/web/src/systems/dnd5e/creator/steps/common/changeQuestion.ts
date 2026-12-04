import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'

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
