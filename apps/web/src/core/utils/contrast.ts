/**
 * A conta de contraste da WCAG 2.2 (critérios 1.4.3 e 1.4.11) entre cores opacas em hex (`#rrggbb`).
 * É a do teste das cores do tema (app/__tests__/contrast.test.ts) e a do catálogo (`/?catalogo`), a
 * mesma do protótipo (scripts/ux/prototipo/cores.mts).
 */

/** A cor é um hex opaco de seis dígitos, o único formato que a conta lê. */
export function isOpaqueHex(color: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(color)
}

const channels = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)

/** A luminância relativa da WCAG. */
function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map(linear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** A razão de contraste entre duas cores opacas: de 1 (iguais) a 21 (preto sobre branco). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/**
 * A cor a uma fração (de 0 a 1) pintada sobre um fundo opaco. Os `-soft` do tema são a cor de estado
 * a 12% sobre transparente (`color-mix`): na tela, é isso sobre a superfície embaixo.
 */
export function mixOver(color: string, background: string, amount: number): string {
  const c = channels(color)
  const b = channels(background)
  return '#' + c.map((v, i) => Math.round((v * amount + b[i] * (1 - amount)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()
}

/** A razão escrita como no DESIGN.md: "15,6:1". */
export function formatRatio(ratio: number): string {
  return `${ratio.toFixed(1).replace('.', ',')}:1`
}
