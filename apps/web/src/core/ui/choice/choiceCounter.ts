/** Quantas foram escolhidas e quantas a escolha pede. */
export interface ChoiceCounter {
  chosen: number
  total: number
}

/**
 * O estado da escolha: falta (`pending`), passou do limite (`over`, a ficha antiga), cheia com o que
 * trocar (`change`: a opção sem o pré-requisito, o estilo repetido) ou feita (`done`).
 */
export type ChoiceState = 'pending' | 'over' | 'change' | 'done'

/**
 * O contador da escolha em palavras (DESIGN.md, Escolha): "escolha 2" e "desmarque 1" em `warning`,
 * "trocar" quando, cheia, uma marcada não vale, e "feito" em `success`.
 */
export function describeChoiceCounter({ chosen, total }: ChoiceCounter, needsChange = false): { text: string; state: ChoiceState } {
  if (chosen < total) return { text: `escolha ${total - chosen}`, state: 'pending' }
  if (chosen > total) return { text: `desmarque ${chosen - total}`, state: 'over' }
  if (needsChange) return { text: 'trocar', state: 'change' }
  return { text: 'feito', state: 'done' }
}
