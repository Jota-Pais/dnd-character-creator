import { describe, it, expect } from 'vitest'
import tailwindTheme from 'tailwindcss/theme.css?raw'
import appCss from '../index.css?raw'
import locksJson from '../../../ui-locks.json?raw'
import { COLOR_UTILITY, classTokens, colorNames, themeBlock } from '../../test/themeCss'

/**
 * As travas do Grimório (DESIGN.md, "Regras de código da tela") no que o ESLint não vê pela árvore:
 * o emoji, a cor fora dos tokens e as fontes. Valem para as pastas que já migraram
 * (apps/web/ui-locks.json, `folders`), menos os arquivos de antes que ainda moram nelas (`legacy`), e
 * na limpeza (C8) para o site todo. O controle cru, o `style` e o tamanho do .tsx são do ESLint
 * (`uiLock`, no eslint.config.js), com as sondas no boundary.test.ts do motor.
 *
 * O emoji e a cor fora dos tokens valem também dentro de core/ui: é lá que os componentes moram, e
 * eles só usam os tokens de função. A fonte de título é a exceção, só de core/ui. O trecho só para o
 * leitor de tela que começa com pontuação também fica de fora, por causa do nome que o navegador
 * calcula (`srOnlyPunctuation`).
 */
interface UiLocks {
  folders: string[]
  legacy: string[]
}
const locks: UiLocks = JSON.parse(locksJson)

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

/** O arquivo casa com o padrão da lista: o caminho exato ou a pasta inteira (`pasta/**`). */
const matches = (file: string, pattern: string) =>
  pattern.endsWith('/**') ? file.startsWith(pattern.slice(0, -2)) : file === pattern
const inFolder = (file: string, folder: string) => file.startsWith(`${folder}/`)
const isLocked = (file: string) =>
  locks.folders.some(folder => inFolder(file, folder)) && !locks.legacy.some(pattern => matches(file, pattern))
const locked = files.filter(({ file }) => isLocked(file))

/**
 * As cores do Grimório: os `--color-*` do `@theme` antes do bloco do legado (gold, parchment,
 * surface-base), que sai na limpeza (C8). Mais as três palavras do Tailwind que não são cor própria.
 */
const legacyStart = themeBlock(appCss).indexOf('Legado')
const GRIMORIO = new Set(['inherit', 'current', 'transparent', ...colorNames(themeBlock(appCss).slice(0, legacyStart))])
/** Toda cor que o código pode escrever: a paleta do Tailwind e o tema inteiro, com o legado. */
const ANY_COLOR = new Set([...colorNames(themeBlock(tailwindTheme)), ...colorNames(themeBlock(appCss))])
const FAMILIES = new Set([...ANY_COLOR].map(name => name.split('-')[0]))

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
 * O título sem a fonte declarada. Até a limpeza (C8), a base do index.css dá a Cinzel ao h1, h2 e h3
 * das telas de antes, e o título do Grimório a herdaria (DESIGN.md, "Durante a construção").
 */
function headingsWithoutFont(source: string): string[] {
  return [...source.matchAll(/<h[1-3]\b[^>]*>/g)].map(m => m[0]).filter(tag => !/\bfont-(?:sans|title)\b/.test(tag))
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
  locked.flatMap(({ file, source }) => check(file, source).map(found => `${file}: ${found}`))

describe('travas do Grimório', () => {
  it('a lista das travas aponta para o que existe', () => {
    const paths = files.map(f => f.file)
    for (const folder of locks.folders) {
      expect(paths.some(file => inFolder(file, folder)), folder).toBe(true)
    }
    // O arquivo de antes que migrou ou saiu deixa a lista junto: a exceção que sobra esconderia o novo.
    for (const pattern of locks.legacy) {
      expect(paths.some(file => matches(file, pattern)), pattern).toBe(true)
      expect(locks.folders.some(folder => inFolder(pattern, folder)), pattern).toBe(true)
    }
    expect(paths).toContain('core/ui/Loading.tsx')
    expect(paths).toContain('app/App.tsx')
    expect(isLocked('core/ui/Loading.tsx')).toBe(false)
    expect(isLocked('core/ui/print/PrintScreen.tsx')).toBe(true)
    expect(isLocked('core/ui/Button.tsx')).toBe(true)
    // A trava lê os arquivos migrados de verdade, não uma lista vazia.
    expect(locked.map(f => f.file)).toContain('core/ui/icons/SealIcon.tsx')
  })

  it('as cores do Grimório são as de antes do legado no @theme', () => {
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
      'className="bg-canvas text-ink hover:bg-accent-hover/80 text-title shadow-sheet border-2 text-red-400 bg-gold-500 border-surface-raised bg-black text-white bg-transparent"',
    )).toEqual(['text-red-400', 'bg-gold-500', 'border-surface-raised', 'bg-black', 'text-white'])
    expect(offTokenColors("fill: '#E4AF4D', a: 'rgb(0 0 0)', b: 'var(--color-gold-500)', c: 'var(--color-canvas)', d: '&#x2026;', e: 'bg-[#123]'"))
      .toEqual(['#E4AF4D', 'rgb(', '#123', 'var(--color-gold-500)'])
    expect(offFonts('core/ui/Button.tsx', 'font-title font-sans font-fantasy var(--font-body)')).toEqual(['font-fantasy', 'font-body'])
    expect(offFonts('features/gallery/Gallery.tsx', 'font-title font-sans')).toEqual(['font-title'])
    expect(headingsWithoutFont('<h2 className="text-heading">A</h2><h3 className="font-sans text-eyebrow">B</h3><h1 className="font-title">C</h1>'))
      .toEqual(['<h2 className="text-heading">'])
    expect(srOnlyPunctuation(
      '<span className="sr-only">,</span> <span className="sr-only">: {a}</span> Alterar <span className="sr-only">{title}</span> <p className="sr-only" id="x">Nível</p>',
    )).toEqual(['className="sr-only">,', 'className="sr-only">:'])
  })

  it('nenhum emoji nas pastas migradas: os ícones são do Lucide e de core/ui/icons', () => {
    expect(report((_, source) => emojis(source))).toEqual([])
  })

  it('nenhuma cor fora dos tokens do Grimório nas pastas migradas', () => {
    expect(report((_, source) => offTokenColors(source))).toEqual([])
  })

  it('nas pastas migradas, só as fontes do Grimório, e a de título só em core/ui', () => {
    expect(report(offFonts)).toEqual([])
  })

  it('todo h1, h2 e h3 das pastas migradas declara a fonte, para não herdar a Cinzel da base de antes', () => {
    expect(report((_, source) => headingsWithoutFont(source))).toEqual([])
  })

  it('nenhum trecho só para o leitor de tela começa com pontuação, que o navegador separaria com espaço', () => {
    expect(report((_, source) => srOnlyPunctuation(source))).toEqual([])
  })
})
