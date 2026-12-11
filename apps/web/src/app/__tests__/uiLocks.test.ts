import { describe, it, expect } from 'vitest'
import tailwindTheme from 'tailwindcss/theme.css?raw'
import appCss from '../index.css?raw'
import { COLOR_UTILITY, RETIRED_FAMILIES, classTokens, colorNames, themeBlock } from '../../test/themeCss'

/**
 * As travas do Grimório (DESIGN.md, "Regras de código da tela") no que o ESLint não vê pela árvore:
 * o emoji, a cor fora dos tokens e as fontes. Valem para o site todo (apps/web/src, sem os testes),
 * desde a limpeza do redesenho (C8). O controle cru, o `style` e o tamanho do .tsx são do ESLint (no
 * eslint.config.js, no bloco de cada camada), com as sondas no boundary.test.ts do motor.
 *
 * O emoji e a cor fora dos tokens valem também dentro de core/ui: é lá que os componentes moram, e
 * eles só usam os tokens de função. A fonte de título é a exceção, só de core/ui. O trecho só para o
 * leitor de tela que começa com pontuação também fica de fora, por causa do nome que o navegador
 * calcula (`srOnlyPunctuation`).
 */
const sources = import.meta.glob<string>(
  ['../../**/*.{ts,tsx}', '!../../**/__tests__/**', '!../../**/*.test.{ts,tsx}', '!../../test/**'],
  { query: '?raw', import: 'default', eager: true },
)
/**
 * Os arquivos do site, pelo caminho a partir de apps/web/src ('core/ui/Loading.tsx'). A chave do glob
 * é relativa a este arquivo: a dos de app/, a pasta dele, sai '../App.tsx'.
 */
const files = Object.entries(sources).map(([key, source]) => ({
  file: key.replace(/^\.\.\/\.\.\//, '').replace(/^\.\.\//, 'app/'),
  source,
}))

const inFolder = (file: string, folder: string) => file.startsWith(`${folder}/`)

/** As cores do Grimório: os `--color-*` do `@theme`, mais as três palavras do Tailwind que não são cor própria. */
const GRIMORIO = new Set(['inherit', 'current', 'transparent', ...colorNames(themeBlock(appCss))])
/** Toda cor que o código pode escrever: a paleta do Tailwind e o tema. */
const ANY_COLOR = new Set([...colorNames(themeBlock(tailwindTheme)), ...colorNames(themeBlock(appCss))])
/** As famílias de cor conhecidas, com as de antes do Grimório, que saíram e são recusadas. */
const FAMILIES = new Set([...[...ANY_COLOR].map(name => name.split('-')[0]), ...RETIRED_FAMILIES])

/** O emoji e o símbolo que vira emoji (⚠, ✔, ℹ), e o seletor de variação que pede a forma de emoji. */
function emojis(source: string): string[] {
  return source.match(/[\p{Extended_Pictographic}\u{FE0F}]/gu) ?? []
}

/** A cor que não é do Grimório: classe de outra cor, hex, `rgb()` e afins, ou token antigo por `var()`. */
function offTokenColors(source: string): string[] {
  const classes = classTokens(source).filter(token => {
    const value = COLOR_UTILITY.exec(token)?.[1]
    return value !== undefined && FAMILIES.has(value.split('-')[0]) && !GRIMORIO.has(value)
  })
  const raw = source.match(/(?<![\w&])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/g) ?? []
  const vars = [...source.matchAll(/var\(--color-([a-z0-9-]+)\)/g)].filter(m => !GRIMORIO.has(m[1])).map(m => m[0])
  return [...classes, ...raw, ...vars]
}

/** As fontes de antes (a Cinzel e a Lora), por classe ou por `var()`, e a de título fora de core/ui. */
function offFonts(file: string, source: string): string[] {
  const legacy = source.match(/\bfont-(?:fantasy|body)\b/g) ?? []
  const title = inFolder(file, 'core/ui') ? [] : source.match(/\bfont-title\b/g) ?? []
  return [...legacy, ...title]
}

/**
 * O trecho só para o leitor de tela (`sr-only`) que começa com pontuação. Ele é posicionado, e o
 * navegador o separa com espaços no nome do controle: "2. Classe , faltam 2", "Resolver : Classe". O
 * jsdom dos testes não vê isso, porque não lê o CSS. O nome com pontuação vai por extenso no
 * `aria-label`, ou o trecho começa por palavra, com o espaço fora dele (`Alterar <span>Classe</span>`).
 */
function srOnlyPunctuation(source: string): string[] {
  return [...source.matchAll(/className="[^"]*\bsr-only\b[^"]*"[^>]*>\s*[,.;:!?)]/g)].map(m => m[0])
}

/** `arquivo: o que achou`, para o erro dizer onde está. */
const report = (check: (file: string, source: string) => string[]) =>
  files.flatMap(({ file, source }) => check(file, source).map(found => `${file}: ${found}`))

describe('travas do Grimório', () => {
  it('a trava lê o site todo, das pontas às camadas, sem os testes', () => {
    const paths = files.map(f => f.file)
    for (const file of [
      'main.tsx', 'app/App.tsx', 'core/ui/Loading.tsx', 'core/ui/icons/SealIcon.tsx', 'core/pwa/serviceWorker.ts',
      'features/gallery/Gallery.tsx', 'systems/registry.ts', 'systems/dnd5e/Dnd5eApp.tsx', 'systems/dnd5e/ui/RuleText.tsx',
      'systems/ordem/OrdemApp.tsx',
    ]) {
      expect(paths, file).toContain(file)
    }
    expect(paths.some(file => file.includes('__tests__') || /\.test\.tsx?$/.test(file) || file.startsWith('test/'))).toBe(false)
  })

  it('as cores do Grimório são as do @theme, sem as de antes', () => {
    for (const name of ['canvas', 'surface', 'raised', 'sunken', 'line-strong', 'ink-faint', 'accent-soft', 'on-accent', 'scrim', 'ordem']) {
      expect(GRIMORIO.has(name), name).toBe(true)
    }
    for (const name of ['gold-500', 'parchment-100', 'surface-base', 'surface-raised', 'black', 'white', 'red-400']) {
      expect(GRIMORIO.has(name), name).toBe(false)
    }
  })

  it('os detectores pegam o que a trava proíbe e deixam o resto', () => {
    expect(emojis('🎲 Jogar ⚠ ✔ ℹ ✓ ✕ → ↶ ★ ◆ · − ±')).toEqual(['🎲', '⚠', '✔', 'ℹ'])
    expect(offTokenColors(
      'className="bg-canvas text-ink hover:bg-accent-hover/80 text-title shadow-sheet border-2 text-red-400 bg-gold-500 border-surface-raised bg-black text-white bg-transparent text-parchment-400"',
    )).toEqual(['text-red-400', 'bg-gold-500', 'border-surface-raised', 'bg-black', 'text-white', 'text-parchment-400'])
    expect(offTokenColors("fill: '#E4AF4D', a: 'rgb(0 0 0)', b: 'var(--color-gold-500)', c: 'var(--color-canvas)', d: '&#x2026;', e: 'bg-[#123]'"))
      .toEqual(['#E4AF4D', 'rgb(', '#123', 'var(--color-gold-500)'])
    expect(offFonts('core/ui/Button.tsx', 'font-title font-sans font-fantasy var(--font-body)')).toEqual(['font-fantasy', 'font-body'])
    expect(offFonts('features/gallery/Gallery.tsx', 'font-title font-sans')).toEqual(['font-title'])
    expect(srOnlyPunctuation(
      '<span className="sr-only">,</span> <span className="sr-only">: {a}</span> Alterar <span className="sr-only">{title}</span> <p className="sr-only" id="x">Nível</p>',
    )).toEqual(['className="sr-only">,', 'className="sr-only">:'])
  })

  it('nenhum emoji no site: os ícones são do Lucide e de core/ui/icons', () => {
    expect(report((_, source) => emojis(source))).toEqual([])
  })

  it('nenhuma cor fora dos tokens do Grimório no site', () => {
    expect(report((_, source) => offTokenColors(source))).toEqual([])
  })

  it('no site, só as fontes do Grimório, e a de título só em core/ui', () => {
    expect(report(offFonts)).toEqual([])
  })

  it('nenhum trecho só para o leitor de tela começa com pontuação, que o navegador separaria com espaço', () => {
    expect(report((_, source) => srOnlyPunctuation(source))).toEqual([])
  })
})
