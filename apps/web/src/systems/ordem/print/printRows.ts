/**
 * As linhas em branco que completam uma tabela da ficha para o lápis (os ataques e o inventário têm
 * pelo menos três linhas). A primeira célula leva um espaço que não quebra: sem texto, a linha da
 * tabela teria só o recuo, e não caberia a letra de quem escreve.
 */
export function blankRows(count: number, columns: number): string[][] {
  return Array.from({ length: Math.max(0, count) }, () => [' ', ...Array<string>(columns - 1).fill('')])
}

/** O bônus com o sinal: "+5", "+0". O negativo fica como o número o escreve. */
export function formatBonus(value: number): string {
  return value >= 0 ? `+${value}` : String(value)
}
