// A conferência de contraste das cores do Grimório (passo B5). Em 2026-11-27 o dono escolheu a paleta Grafite
// entre seis candidatas: o cinza neutro em que só o dourado tem cor. Os valores moram no :root do template.html,
// e esta conferência os lê de lá e calcula o contraste WCAG de cada par que o protótipo usa:
// - texto: 4,5:1;
// - bordas de controle, barra de PV e emblema: 3:1.
// O montar.mts para quando algum par reprova.
//
// Uso (da raiz), para ver os valores e o contraste: node node_modules/tsx/dist/cli.mjs scripts/ux/prototipo/cores.mts
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export type Tokens = Record<string, string>

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const hexToRgb = (hex: string) => [0, 2, 4].map(i => parseInt(hex.slice(1 + i, 3 + i), 16) / 255)
const rgbToHex = (rgb: number[]) => '#' + rgb.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase()
const luminance = (hex: string) => { const [r, g, b] = hexToRgb(hex).map(toLinear); return 0.2126 * r + 0.7152 * g + 0.0722 * b }

/** A razão de contraste da WCAG 2.2 entre duas cores opacas. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
/** A cor com transparência pintada sobre um fundo: o "-soft" de 12% sobre a superfície. */
const over = (fg: string, alpha: number, bg: string) => { const f = hexToRgb(fg), b = hexToRgb(bg); return rgbToHex(f.map((v, i) => v * alpha + b[i] * (1 - alpha))) }

/** Os tokens de cor em hex do primeiro bloco :root do template. */
export function readTokens(html: string): Tokens {
  const root = html.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1]
  if (!root) throw new Error('bloco :root não encontrado no template')
  return Object.fromEntries([...root.matchAll(/--([a-z-]+):\s*(#[0-9A-Fa-f]{6})\b/g)].map(([, k, v]) => [k, v.toUpperCase()]))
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
    ['info', 'canvas', 4.5], ['info', 'surface', 4.5],
    ['line-strong', 'canvas', 3, 'borda de controle no fundo'], ['line-strong', 'surface', 3, 'borda de controle na superfície'], ['line-strong', 'sunken', 3, 'borda do campo'],
    ['ink-faint', 'sunken', 3, 'botão do switch desligado'],
    ['success', 'raised', 3, 'barra de PV'], ['warning', 'raised', 3, 'barra de PV pela metade'], ['danger', 'raised', 3, 'barra de PV baixa'],
    ['canvas', 'ink', 4.5, 'texto do aviso, que é invertido'], ['inverse-accent', 'ink', 4.5, 'Desfazer no aviso'],
    ['ordem', 'raised', 3, 'emblema do Ordem'], ['ordem', 'canvas', 3, 'emblema do Ordem no fundo'],
  ]
}

/** Os pares que reprovam (ou o token que falta), em texto; vazio quando tudo passa. */
export function contrastFailures(t: Tokens): string[] {
  return pairs(t).flatMap(([fg, bg, need, label]) => {
    const a = fg.startsWith('#') ? fg : t[fg], b = bg.startsWith('#') ? bg : t[bg]
    if (!a || !b) return [`falta o token ${!a ? fg : bg}`]
    const ratio = contrast(a, b)
    return ratio < need ? [`${label ?? `${fg} sobre ${bg}`} dá ${ratio.toFixed(2)}:1, abaixo de ${need}:1`] : []
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const t = readTokens(readFileSync(new URL('./template.html', import.meta.url), 'utf8'))
  console.log(Object.entries(t).map(([k, v]) => `${k} ${v}`).join(' · '))
  const text = pairs(t).filter(([, , need]) => need === 4.5).map(([fg, bg]) => contrast(fg.startsWith('#') ? fg : t[fg], bg.startsWith('#') ? bg : t[bg]))
  console.log(`menor contraste de texto ${Math.min(...text).toFixed(2)}:1 · texto sobre o fundo ${contrast(t.ink, t.canvas).toFixed(1)}:1 · botão ${contrast(t['on-accent'], t.accent).toFixed(1)}:1`)
  const failures = contrastFailures(t)
  console.log(failures.length ? failures.join('\n') : 'todos os pares passam')
}
