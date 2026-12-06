/**
 * A primeira frase de um texto do livro: o resumo de uma característica ao lado do nome dela, na
 * etapa. A frase acaba no ponto (ou na exclamação, ou na interrogação) seguido de espaço e de
 * maiúscula, então a abreviação no meio dela ("10 + mod. de Destreza") não a corta. O texto inteiro
 * continua na ficha; o teste do criador do D&D confere a primeira frase de toda característica de classe.
 */
export function firstSentence(text: string): string {
  return text.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý])/u)[0] ?? ''
}
