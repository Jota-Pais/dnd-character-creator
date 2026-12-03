/**
 * O número com o sinal à frente, para a tela: "+3", "−2" e "+0". O menos é o tipográfico (U+2212),
 * da largura do mais nos algarismos tabulares, como o protótipo do Grimório escreve. O texto que sai
 * do app (copiar, exportar) segue com o hífen das regras.
 */
export function formatSigned(value: number): string {
  return `${value < 0 ? '−' : '+'}${Math.abs(value)}`
}
