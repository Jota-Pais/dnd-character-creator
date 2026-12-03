/**
 * O toque como o criador o trata, para os exemplos do catálogo (o `toggleChoice` do motor, que o
 * núcleo não importa): marcada sai; na escolha de 1, a nova troca a marcada; na de N, a nova para no
 * limite.
 */
export function toggleDemo(current: readonly string[], value: string, max: number): string[] {
  if (current.includes(value)) return current.filter(item => item !== value)
  if (max === 1) return [value]
  return current.length >= max ? [...current] : [...current, value]
}
