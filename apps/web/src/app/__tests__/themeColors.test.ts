import { describe, it, expect } from 'vitest'
import tailwindTheme from 'tailwindcss/theme.css?raw'
import appCss from '../index.css?raw'
import { COLOR_UTILITY, RETIRED_FAMILIES, classTokens, colorNames, themeBlock } from '../../test/themeCss'

/**
 * Classe de cor que o tema não tem não gera CSS e não dá erro: o texto só herda a cor do pai, o
 * fundo some, e o contraste combinado vai junto sem ninguém ver (foi assim com o text-gold-200 da
 * folha da receita e os fundos bg-gold-950 dos selos "Requer", quando a escala gold do app ia de 300
 * a 900). Toda cor de uma família conhecida usada no código do app (fora dos testes) tem de existir na
 * paleta do Tailwind ou nos tokens do `@theme` do index.css. As famílias de antes do Grimório
 * (`RETIRED_FAMILIES`, que saíram na limpeza do redesenho) contam como conhecidas: a classe delas que
 * sobrar é recusada.
 */
const sources = import.meta.glob<string>(
  ['../../**/*.{ts,tsx}', '!../../**/__tests__/**', '!../../**/*.test.{ts,tsx}', '!../../test/**'],
  { query: '?raw', import: 'default', eager: true },
)

const COLORS = new Set([
  'inherit', 'current', 'transparent', ...colorNames(themeBlock(tailwindTheme)), ...colorNames(themeBlock(appCss)),
])
const FAMILIES = new Set([...[...COLORS].map(name => name.split('-')[0]), ...RETIRED_FAMILIES])

/** As classes de cor de família conhecida (ink-strong, parchment-400) que o tema não tem. */
function unknownColors(source: string): string[] {
  return classTokens(source).filter(token => {
    const value = COLOR_UTILITY.exec(token)?.[1]
    return value !== undefined && FAMILIES.has(value.split('-')[0]) && !COLORS.has(value)
  })
}

describe('cores do app', () => {
  it('o tema tem as cores do Grimório e a paleta do Tailwind, e não as de antes', () => {
    for (const name of [
      'canvas', 'surface', 'raised', 'sunken', 'line-strong', 'ink-muted', 'ink-faint', 'accent-soft', 'scrim', 'on-accent',
      'paper', 'print-ink', 'red-950', 'black',
    ]) {
      expect(COLORS.has(name), name).toBe(true)
    }
    for (const name of ['gold-300', 'gold-900', 'parchment-100', 'parchment-950', 'surface-base', 'surface-raised']) {
      expect(COLORS.has(name), name).toBe(false)
    }
    expect(unknownColors(
      'className="mt-1 text-xs text-ink-strong hover:bg-accent-950/40 text-parchment-400 bg-gold-500/40 border-surface-raised text-[11px] border-b-2"',
    )).toEqual(['text-ink-strong', 'hover:bg-accent-950/40', 'text-parchment-400', 'bg-gold-500/40', 'border-surface-raised'])
  })

  it('lê o código de todo o src, dos dois sistemas e do núcleo, sem os testes', () => {
    const files = Object.keys(sources)
    for (const file of [
      '../../systems/dnd5e/play/PlayScreen.tsx',
      '../../systems/dnd5e/creator/CreatorScreen.tsx',
      '../../systems/ordem/creator/CreatorScreen.tsx',
      '../../features/gallery/Gallery.tsx',
    ]) {
      expect(files, file).toContain(file)
    }
    expect(files.some(f => f.includes('__tests__') || /\.test\.tsx?$/.test(f))).toBe(false)
  })

  it('toda classe de cor existe no tema', () => {
    const found = Object.entries(sources).flatMap(([file, source]) => unknownColors(source).map(c => `${file}: ${c}`))
    expect(found).toEqual([])
  })
})
