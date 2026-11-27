// As paletas candidatas do Grimório (passo B5). Em 2026-11-27 o dono aprovou a estrutura do protótipo e
// recusou as cores de base (o marrom quente). Cada candidata é a mesma escada de claridade em OKLCH, em outro
// matiz, convertida para hex. O contraste WCAG é conferido em cada par que o protótipo usa:
// - texto: 4,5:1;
// - bordas de controle, barra de PV e emblema: 3:1.
// O montar.mts injeta as paletas no protótipo e para quando algum par reprova.
//
// Uso (da raiz), para ver os valores e o contraste: node node_modules/tsx/dist/cli.mjs scripts/ux/prototipo/paletas.mts
import { pathToFileURL } from 'node:url'

type Tokens = Record<string, string>
export type Palette = { name: string; mood: string; tokens: Tokens }

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const hexToRgb = (hex: string) => [0, 2, 4].map(i => parseInt(hex.slice(1 + i, 3 + i), 16) / 255)
const rgbToHex = (rgb: number[]) => '#' + rgb.map(v => Math.round(clamp(v) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()

/** OKLCH (claridade 0–1, croma, matiz em graus) para hex sRGB. */
export function oklch(L: number, C: number, h: number): string {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return rgbToHex([
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(v => toGamma(clamp(v))))
}

const luminance = (hex: string) => { const [r, g, b] = hexToRgb(hex).map(toLinear); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
/** A razão de contraste da WCAG 2.2 entre duas cores opacas. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
/** A cor com transparência pintada sobre um fundo: o "-soft" de 12% sobre a superfície. */
const over = (fg: string, alpha: number, bg: string) => { const f = hexToRgb(fg), b = hexToRgb(bg); return rgbToHex(f.map((v, i) => v * alpha + b[i] * (1 - alpha))) }

type BaseSpec = { h: number; c: number; lift?: number; inkC: number; gold: { L: number; C: number; h: number } }
// A escada: o fundo das camadas sobe de claridade (afundado < fundo < superfície < camada), e o texto tem três forças.
// A Ardósia sobe a escada inteira (lift), e o texto secundário sobe metade, para não encostar no principal.
function base({ h, c, lift = 0, inkC, gold }: BaseSpec): Tokens {
  const L = (v: number) => v + lift, T = (v: number) => v + lift * 0.5
  return {
    sunken: oklch(L(0.155), c, h), canvas: oklch(L(0.185), c, h), surface: oklch(L(0.22), c, h), raised: oklch(L(0.255), c * 1.05, h),
    line: oklch(L(0.325), c, h), 'line-strong': oklch(L(0.55), c * 0.9, h),
    ink: oklch(0.94, inkC, h), 'ink-muted': oklch(T(0.775), c * 0.8, h), 'ink-faint': oklch(T(0.68), c * 0.8, h),
    accent: oklch(gold.L, gold.C, gold.h), 'accent-hover': oklch(gold.L + 0.05, gold.C * 0.95, gold.h),
    ordem: oklch(0.6 + lift, 0.15, 27), 'inverse-accent': oklch(0.47, 0.1, 75),
  }
}
const states = (lift: number): Tokens => ({
  danger: oklch(0.7 + lift * 0.3, 0.15, 30), success: oklch(0.76 + lift * 0.3, 0.11, 150),
  warning: oklch(0.74 + lift * 0.3, 0.13, 58), info: oklch(0.76 + lift * 0.3, 0.08, 245),
})
// O texto sobre o destaque (o botão principal, o visto) é o próprio fundo da paleta.
const palette = (name: string, mood: string, tokens: Tokens): Palette => ({ name, mood, tokens: { ...tokens, 'on-accent': tokens.canvas } })

/** Na ordem em que aparecem na barra; a primeira é a recomendada e abre marcada. */
export const PALETTES: Record<string, Palette> = {
  grafite: palette('Grafite', 'Neutro: só o dourado tem cor.', { ...base({ h: 265, c: 0.006, inkC: 0.003, gold: { L: 0.785, C: 0.13, h: 80 } }), ...states(0) }),
  noite: palette('Noite', 'Azul de tinta e dourado.', { ...base({ h: 262, c: 0.036, inkC: 0.008, gold: { L: 0.8, C: 0.13, h: 82 } }), ...states(0) }),
  ardosia: palette('Ardósia', 'Cinza-azulado, mais leve.', { ...base({ h: 255, c: 0.018, lift: 0.06, inkC: 0.006, gold: { L: 0.81, C: 0.125, h: 80 } }), ...states(0.06) }),
  musgo: palette('Musgo', 'Verde de biblioteca antiga.', { ...base({ h: 160, c: 0.022, inkC: 0.006, gold: { L: 0.79, C: 0.12, h: 85 } }), ...states(0) }),
  ameixa: palette('Ameixa', 'Roxo profundo, de magia.', { ...base({ h: 305, c: 0.03, inkC: 0.007, gold: { L: 0.8, C: 0.12, h: 82 } }), ...states(0) }),
  // A do protótipo até a versão 5, para comparar.
  ambar: palette('Âmbar', 'O de agora: marrom e dourado.', {
    sunken: '#100D0A', canvas: '#15120E', surface: '#1E1A14', raised: '#26211A', line: '#3A3226', 'line-strong': '#7A6A52',
    ink: '#EFE6D6', 'ink-muted': '#B5A58C', 'ink-faint': '#988A74', accent: '#D9A441', 'accent-hover': '#E6B45A',
    danger: '#E0705C', success: '#7FB685', warning: '#D9894A', info: '#8FB3D9', ordem: '#C2524A', 'inverse-accent': '#7A5200',
  }),
}

// [frente, fundo, mínimo, o que é]. Frente e fundo são tokens ou uma cor já calculada.
type Pair = [string, string, number, string?]
function pairs(t: Tokens): Pair[] {
  const soft = (k: string) => over(t[k], 0.12, t.surface)
  return [
    ['ink', 'canvas', 4.5], ['ink', 'surface', 4.5], ['ink', 'raised', 4.5], ['ink', 'sunken', 4.5],
    ['ink-muted', 'canvas', 4.5], ['ink-muted', 'surface', 4.5], ['ink-muted', 'raised', 4.5],
    ['ink-faint', 'canvas', 4.5], ['ink-faint', 'surface', 4.5], ['ink-faint', 'raised', 4.5],
    ['accent', 'canvas', 4.5], ['accent', 'surface', 4.5], ['accent', 'raised', 4.5], ['accent', soft('accent'), 4.5, 'destaque sobre o fundo de destaque'],
    ['on-accent', 'accent', 4.5, 'texto do botão principal'], ['on-accent', 'accent-hover', 4.5, 'texto do botão principal no hover'],
    ['warning', 'canvas', 4.5], ['warning', 'surface', 4.5], ['warning', soft('warning'), 4.5, 'pendência sobre o fundo dela'],
    ['success', 'canvas', 4.5], ['success', 'surface', 4.5], ['success', soft('success'), 4.5, 'feito sobre o fundo dele'],
    ['danger', 'canvas', 4.5], ['danger', 'surface', 4.5], ['danger', 'raised', 4.5],
    ['line-strong', 'canvas', 3, 'borda de controle no fundo'], ['line-strong', 'surface', 3, 'borda de controle na superfície'], ['line-strong', 'sunken', 3, 'borda do campo'],
    ['ink-faint', 'sunken', 3, 'botão do switch desligado'],
    ['success', 'raised', 3, 'barra de PV'], ['warning', 'raised', 3, 'barra de PV pela metade'], ['danger', 'raised', 3, 'barra de PV baixa'],
    ['canvas', 'ink', 4.5, 'texto do aviso, que é invertido'], ['inverse-accent', 'ink', 4.5, 'Desfazer no aviso'],
    ['ordem', 'raised', 3, 'emblema do Ordem'], ['ordem', 'canvas', 3, 'emblema do Ordem no fundo'],
  ]
}
const color = (t: Tokens, key: string) => (key.startsWith('#') ? key : t[key])

/** Os pares que reprovam, em texto; vazio quando a paleta passa. */
export function contrastFailures(p: Palette): string[] {
  return pairs(p.tokens).flatMap(([fg, bg, need, label]) => {
    const ratio = contrast(color(p.tokens, fg), color(p.tokens, bg))
    return ratio < need ? [`${p.name}: ${label ?? `${fg} sobre ${bg}`} dá ${ratio.toFixed(2)}:1, abaixo de ${need}:1`] : []
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const p of Object.values(PALETTES)) {
    const t = p.tokens
    const textRatios = pairs(t).filter(([, , need]) => need === 4.5).map(([fg, bg]) => contrast(color(t, fg), color(t, bg)))
    console.log(`\n${p.name}: ${p.mood}`)
    console.log('  ' + Object.entries(t).map(([k, v]) => `${k} ${v}`).join(' · '))
    console.log(`  menor contraste de texto ${Math.min(...textRatios).toFixed(2)}:1 · texto sobre o fundo ${contrast(t.ink, t.canvas).toFixed(1)}:1 · botão ${contrast(t['on-accent'], t.accent).toFixed(1)}:1`)
    const failures = contrastFailures(p)
    console.log(failures.length ? '  ' + failures.join('\n  ') : '  todos os pares passam')
  }
}
