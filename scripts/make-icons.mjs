// Gera os ícones do Grimório: o favicon (apps/web/public/favicon.svg), os do app instalável (manifesto
// e tela de início do iPhone) e os do APK do Android. Todos desenham a marca do app, o livro com o
// losango na capa, com os caminhos do MarkIcon (apps/web/src/core/ui/icons/MarkIcon.tsx) e as cores
// do tema (o accent sobre o canvas, do @theme de apps/web/src/app/index.css): a marca e as cores
// moram num lugar só. O ícone de tela de início é opaco (o iPhone preenche a transparência de preto,
// e o Android, de branco), por isso a marca entra sobre o fundo do app.
//
// Os arquivos ficam versionados em apps/web/public e em apps/mobile/android/app/src/main/res; rode
// de novo quando a marca ou as cores mudarem (só uma das partes: `web` ou `android`):
//   node scripts/make-icons.mjs [web|android]
// Precisa do Edge (ou do Chrome) instalado: o Playwright desenha o SVG no navegador do sistema.
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { chromium } from 'playwright-core'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const webDir = path.resolve(__dirname, '../apps/web')
const publicDir = path.join(webDir, 'public')
const webIconsDir = path.join(publicDir, 'icons')
const androidResDir = path.resolve(__dirname, '../apps/mobile/android/app/src/main/res')

/** Os caminhos da marca, na caixa de 32 do MarkIcon. */
const markSource = fs.readFileSync(path.join(webDir, 'src/core/ui/icons/MarkIcon.tsx'), 'utf8')
const MARK_PATHS = [...markSource.matchAll(/<path d="([^"]+)" \/>/g)].map(match => match[1])
if (MARK_PATHS.length === 0) throw new Error('Não achei os caminhos da marca no MarkIcon.tsx')

/** Uma cor do @theme do site. */
const themeCss = fs.readFileSync(path.join(webDir, 'src/app/index.css'), 'utf8')
function themeColor(name) {
  const value = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6});`).exec(themeCss)?.[1]
  if (!value) throw new Error(`Não achei o --color-${name} no index.css`)
  return value.toLowerCase()
}
const CANVAS = themeColor('canvas')
const RAISED = themeColor('raised')
const ACCENT = themeColor('accent')

/**
 * O traço da marca nos ícones, na caixa de 32: mais grosso que o 1,5 da tela, porque o ícone se vê
 * pequeno (o 48 dp da lista de apps, a aba do navegador).
 */
const ICON_STROKE = 2
/** O favicon se vê com 16 px na aba: o traço engrossa mais. */
const FAVICON_STROKE = 2.5

/** A marca dourada numa caixa quadrada de `side` px em (`x`, `y`). */
function markSvg({ x = 0, y = 0, side, stroke }) {
  const paths = MARK_PATHS.map(d => `<path d="${d}"/>`).join('')
  return `<svg x="${x}" y="${y}" width="${side}" height="${side}" viewBox="0 0 32 32" fill="none" stroke="${ACCENT}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`
}

/**
 * O favicon: a marca sobre um quadrado arredondado do fundo do app, que a separa da aba clara do
 * navegador (o dourado sobre o branco não chega a 3:1).
 */
function faviconSvg() {
  const paths = MARK_PATHS.map(d => `    <path d="${d}"/>`).join('\n')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <!-- A marca do Grimório (MarkIcon) sobre o fundo do app. Gerado por scripts/make-icons.mjs: mude lá. -->
  <rect width="32" height="32" rx="7" fill="${CANVAS}"/>
  <g fill="none" stroke="${ACCENT}" stroke-width="${FAVICON_STROKE}" stroke-linecap="round" stroke-linejoin="round">
${paths}
  </g>
</svg>
`
}

/**
 * `scale`: o lado da caixa de 32 da marca sobre o lado do ícone. O ponto da marca mais afastado do
 * centro (as quinas do livro, com o traço) fica a 47,5% do lado da caixa; no maskable, ele precisa
 * caber no círculo de 40% (a zona segura, que todo recorte do Android preserva): 0,72 × 47,5% = 34%.
 * `background`: o brilho do tema por trás (`glow`) ou nada (`none`, a camada da frente do ícone
 * adaptável do Android). `shape`: o recorte do ícone (o legado do Android já vem com a forma).
 */
const WEB_ICONS = [
  { file: 'icon-192.png', size: 192, scale: 0.86 },
  { file: 'icon-512.png', size: 512, scale: 0.86 },
  { file: 'icon-maskable-192.png', size: 192, scale: 0.72 },
  { file: 'icon-maskable-512.png', size: 512, scale: 0.72 },
  // O iPhone arredonda os cantos sozinho; a margem acompanha a dos ícones do sistema.
  { file: 'apple-touch-icon.png', size: 180, scale: 0.78 },
].map(icon => ({ ...icon, dir: webIconsDir, background: 'glow', shape: 'square' }))

/** As densidades do Android: o multiplicador de dp para px. */
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 }

/**
 * O APK: o ícone adaptável (Android 8+) é a camada da frente sobre a de trás, 108 dp, das quais o
 * aparelho mostra os 72 do meio com a forma dele (círculo, gota, quadrado). A marca fica com 47,5% ×
 * 0,5 × 108 = 25,7 dp de raio, folgada no círculo de 33 dp que toda forma preserva, e o livro com
 * pouco mais da metade da altura dos 72 dp à vista. A mesma camada é a da abertura do app (o tema de splash). Os
 * legados (48 dp, Android 7) já vêm com a forma: quadrado arredondado e redondo.
 */
const ANDROID_ICONS = Object.entries(DENSITIES).flatMap(([density, factor]) => {
  const dir = path.join(androidResDir, `mipmap-${density}`)
  return [
    { dir, file: 'ic_launcher_foreground.png', size: 108 * factor, scale: 0.5, background: 'none', shape: 'square' },
    { dir, file: 'ic_launcher_background.png', size: 108 * factor, scale: 0, background: 'glow', shape: 'square' },
    { dir, file: 'ic_launcher.png', size: 48 * factor, scale: 0.8, background: 'glow', shape: 'rounded' },
    { dir, file: 'ic_launcher_round.png', size: 48 * factor, scale: 0.72, background: 'glow', shape: 'circle' },
  ]
})

function iconHtml({ size, scale, background, shape }) {
  const side = Math.round(size * scale)
  const offset = Math.round((size - side) / 2)
  const mark = scale > 0 ? markSvg({ x: offset, y: offset, side, stroke: ICON_STROKE }) : ''
  const clip = shape === 'circle'
    ? `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}"/>`
    : `<rect width="${size}" height="${size}" rx="${shape === 'rounded' ? size * 0.16 : 0}"/>`
  const fill = background === 'glow' ? `<rect width="${size}" height="${size}" fill="url(#glow)"/>` : ''
  return `<!doctype html><html><body style="margin:0;background:transparent">
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <radialGradient id="glow" cx="50%" cy="45%" r="60%">
      <stop offset="0%" stop-color="${RAISED}"/>
      <stop offset="100%" stop-color="${CANVAS}"/>
    </radialGradient>
    <clipPath id="shape">${clip}</clipPath>
  </defs>
  <g clip-path="url(#shape)">
    ${fill}
    ${mark}
  </g>
</svg></body></html>`
}

const only = process.argv[2]
if (only && only !== 'web' && only !== 'android') {
  console.error('Uso: node scripts/make-icons.mjs [web|android]')
  process.exit(1)
}

if (only !== 'android') {
  fs.writeFileSync(path.join(publicDir, 'favicon.svg'), faviconSvg())
  console.log('apps/web/public/favicon.svg')
}

const icons = [...(only !== 'android' ? WEB_ICONS : []), ...(only !== 'web' ? ANDROID_ICONS : [])]
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  for (const icon of icons) {
    fs.mkdirSync(icon.dir, { recursive: true })
    const page = await browser.newPage({ viewport: { width: icon.size, height: icon.size }, deviceScaleFactor: 1 })
    await page.setContent(iconHtml(icon))
    // Fundo transparente: a camada da frente e os cantos dos legados não podem sair brancos.
    await page.locator('svg').first().screenshot({ path: path.join(icon.dir, icon.file), omitBackground: true })
    await page.close()
    console.log(`${path.relative(path.resolve(__dirname, '..'), path.join(icon.dir, icon.file))} (${icon.size}×${icon.size})`)
  }
} finally {
  await browser.close()
}
