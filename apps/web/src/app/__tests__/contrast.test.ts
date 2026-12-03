import { describe, it, expect } from 'vitest'
import appCss from '../index.css?raw'
import designMd from '../../../../../DESIGN.md?raw'

/**
 * As cores do Grimório (DESIGN.md, Colors): o tema do app tem os valores que o DESIGN.md documenta,
 * e cada par que as telas usam passa no contraste da WCAG 2.2 — 4,5:1 no texto (1.4.3) e 3:1 na
 * borda de controle, na barra de PV e no emblema (1.4.11). É a mesma conferência que o protótipo
 * faz a cada montagem (scripts/ux/prototipo/cores.mts), agora sobre o @theme do index.css.
 */

/** As cores em hex (`--color-<nome>: #rrggbb`) do primeiro bloco `@theme` do CSS. */
function themeHexColors(css: string): Record<string, string> {
  const open = css.indexOf('{', css.indexOf('@theme'))
  let depth = 0
  let end = open
  for (; end < css.length; end++) {
    if (css[end] === '{') depth++
    else if (css[end] === '}' && --depth === 0) break
  }
  return Object.fromEntries(
    [...css.slice(open, end).matchAll(/--color-([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6});/g)].map(([, name, hex]) => [name, hex.toUpperCase()]),
  )
}

/** As cores em hex do front matter do DESIGN.md (`colors:`), sem os apelidos (`"{colors.accent}"`). */
function designHexColors(md: string): Record<string, string> {
  const block = md.match(/^colors:\r?\n((?: {2}.*\r?\n)+)/m)?.[1] ?? ''
  return Object.fromEntries(
    [...block.matchAll(/^ {2}([a-z0-9-]+): "(#[0-9A-Fa-f]{6})"/gm)].map(([, name, hex]) => [name, hex.toUpperCase()]),
  )
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const hexToRgb = (hex: string) => [0, 2, 4].map(i => parseInt(hex.slice(1 + i, 3 + i), 16) / 255)
const luminance = (hex: string) => {
  const [r, g, b] = hexToRgb(hex).map(toLinear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** A razão de contraste da WCAG entre duas cores opacas. */
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
/** O `-soft` (a cor a 12%, `color-mix` com transparente) pintado sobre a superfície. */
function softOver(fg: string, bg: string): string {
  const f = hexToRgb(fg)
  const b = hexToRgb(bg)
  return '#' + f.map((v, i) => Math.round((v * 0.12 + b[i] * 0.88) * 255).toString(16).padStart(2, '0')).join('')
}

const theme = themeHexColors(appCss)
const design = designHexColors(designMd)

/** [frente, fundo, mínimo, o que é]: os pares do DESIGN.md e do protótipo. */
type Pair = [string, string, number, string]
const TEXT = 4.5
const GRAPHIC = 3
function pairs(t: Record<string, string>): Pair[] {
  const text = (fg: string, bgs: string[]): Pair[] => bgs.map(bg => [t[fg], t[bg], TEXT, `${fg} sobre ${bg}`])
  return [
    ...text('ink', ['canvas', 'surface', 'raised', 'sunken']),
    ...text('ink-muted', ['canvas', 'surface', 'raised']),
    ...text('ink-faint', ['canvas', 'surface', 'raised']),
    ...text('accent', ['canvas', 'surface', 'raised']),
    ...text('warning', ['canvas', 'surface', 'raised']),
    ...text('success', ['canvas', 'surface', 'raised']),
    ...text('danger', ['canvas', 'surface', 'raised']),
    ...text('info', ['canvas', 'surface', 'raised']),
    [t.accent, softOver(t.accent, t.surface), TEXT, 'a Ajuda sobre a faixa dela (accent-soft)'],
    [t.warning, softOver(t.warning, t.surface), TEXT, 'a pendência sobre o fundo dela (warning-soft)'],
    [t.success, softOver(t.success, t.surface), TEXT, 'o feito sobre o fundo dele (success-soft)'],
    [t['on-accent'], t.accent, TEXT, 'o texto do botão principal'],
    [t['on-accent'], t['accent-hover'], TEXT, 'o texto do botão principal sob o ponteiro'],
    [t.canvas, t.ink, TEXT, 'o texto do aviso, que é claro'],
    [t['inverse-accent'], t.ink, TEXT, 'o Desfazer no aviso'],
    [t['line-strong'], t.canvas, GRAPHIC, 'a borda de controle no fundo'],
    [t['line-strong'], t.surface, GRAPHIC, 'a borda de controle no cartão'],
    [t['line-strong'], t.raised, GRAPHIC, 'a borda de controle na folha'],
    [t['line-strong'], t.sunken, GRAPHIC, 'a borda do campo'],
    [t['ink-faint'], t.sunken, GRAPHIC, 'a bolinha da chave desligada'],
    [t.success, t.raised, GRAPHIC, 'a barra de PV'],
    [t.warning, t.raised, GRAPHIC, 'a barra de PV pela metade'],
    [t.danger, t.raised, GRAPHIC, 'a barra de PV baixa'],
    [t.accent, t.raised, GRAPHIC, 'o emblema do D&D'],
    [t.ordem, t.raised, GRAPHIC, 'o emblema do Ordem'],
    [t.ordem, t.canvas, GRAPHIC, 'o emblema do Ordem no fundo'],
  ]
}

describe('as cores do Grimório', () => {
  it('o tema tem cada cor do DESIGN.md, com o mesmo valor', () => {
    expect(Object.keys(design).length).toBeGreaterThanOrEqual(18)
    for (const [name, hex] of Object.entries(design)) expect(theme[name], name).toBe(hex)
  })

  it('cada par passa no contraste: 4,5:1 no texto e 3:1 em borda, barra e emblema', () => {
    const failures = pairs(theme).flatMap(([fg, bg, need, label]) => {
      if (!fg || !bg) return [`${label}: falta um token`]
      const ratio = contrast(fg, bg)
      return ratio < need ? [`${label}: ${ratio.toFixed(2)}:1, abaixo de ${need}:1`] : []
    })
    expect(failures).toEqual([])
  })

  it('a conta é a da WCAG: preto sobre branco dá 21:1, e cor igual dá 1:1', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
    expect(contrast('#111315', '#111315')).toBe(1)
    expect(contrast(theme.ink, theme.canvas)).toBeCloseTo(15.61, 1)
  })
})
