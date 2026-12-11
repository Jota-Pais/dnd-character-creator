/** O bônus com o sinal: "+5", "+0". O negativo fica como o número o escreve. */
export function formatBonus(value: number): string {
  return value >= 0 ? `+${value}` : String(value)
}
