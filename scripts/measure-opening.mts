// Mede a abertura do site, antes e depois de uma mudança no JS (docs/app-instalavel.md, seção 5): o
// Edge do sistema a 390 × 844 com toque, a CPU 4× mais lenta e os perfis "Fast 4G" e "Slow 4G" do
// DevTools, pelo CDP, com 3 fichas no aparelho (2 do D&D completas e 1 do Ordem).
//
// Mede, em cada rodada e nas duas versões, uma logo depois da outra (a ordem alterna a cada rodada):
// - "galeria": o título "Personagens" e um "Jogar" na tela, com o React montado;
// - "fontes": o `document.fonts.ready`, no quadro seguinte ao da galeria;
// - "repetida": a mesma abertura, fechando e abrindo de novo no mesmo navegador (a página sai do SW);
// - "Jogar": o toque no "Jogar", dado pela própria página no instante em que a galeria aparece, até a
//   mesa na tela, na primeira visita e (contado a partir da galeria) numa abertura repetida.
//
// O resumo traz a mediana de cada versão e, a que vale com a máquina em uso, a mediana da diferença
// de cada rodada: as duas versões medidas em seguida sofrem a mesma carga.
//
// Uso (da raiz), com os dois builds servidos em 127.0.0.1, nunca em localhost (seção 5):
//   npm run build && cp -r apps/web/dist <pasta-antes>   (e o mesmo para a versão de depois)
//   npm run preview -- --host 127.0.0.1 --port 4301 --strictPort --outDir <pasta-antes>
//   npm run preview -- --host 127.0.0.1 --port 4302 --strictPort --outDir <pasta-depois>
//   node node_modules/tsx/dist/cli.mjs scripts/measure-opening.mts
// Outros endereços: BEFORE=http://... AFTER=http://...; rodadas: ROUNDS=5 (o padrão).
import { createRequire } from 'node:module'
import { COMPLETE_DRAFT } from '../packages/rules/src/test/fixtures'
import { EMPTY_DRAFT as ORDEM_EMPTY } from '../packages/rules/src/systems/ordem/types/character'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core') as typeof import('playwright-core')
type Browser = import('playwright-core').Browser
type Page = import('playwright-core').Page

const VERSIONS = [
  { name: 'antes', base: process.env.BEFORE ?? 'http://127.0.0.1:4301' },
  { name: 'depois', base: process.env.AFTER ?? 'http://127.0.0.1:4302' },
] as const
type Version = (typeof VERSIONS)[number]['name']
const ROUNDS = Number(process.env.ROUNDS ?? 5)

// Os perfis do DevTools do Chrome (front_end/core/sdk/NetworkManager.ts).
const PROFILES = {
  'Fast 4G': { latency: 60 * 2.75, downloadThroughput: ((9 * 1000 * 1000) / 8) * 0.9, uploadThroughput: ((1.5 * 1000 * 1000) / 8) * 0.9 },
  'Slow 4G': { latency: 150 * 3.75, downloadThroughput: ((1.6 * 1000 * 1000) / 8) * 0.9, uploadThroughput: ((750 * 1000) / 8) * 0.9 },
} as const
type Profile = keyof typeof PROFILES

const AGENT = {
  ...ORDEM_EMPTY,
  name: 'Bianca',
  attributes: { agility: 2, strength: 2, intellect: 2, presence: 2, vigor: 1 },
  origin: 'academic',
  class: 'combatant',
}
const dnd = (name: string) => ({ ...structuredClone(COMPLETE_DRAFT), name })
const now = Date.now()
const SEED = {
  account: { version: 1, user: { id: 'u-medida', email: 'voce@exemplo.com' }, signOutPending: false },
  dnd: { version: 1, characters: [dnd('Krusk'), dnd('Lia')].map((draft, i) => ({ id: `d${i}`, updatedAt: now - i * 60_000, step: 'review', draft })) },
  ordem: { version: 1, characters: [{ id: 'o0', updatedAt: now - 30_000, step: 'name', draft: AGENT }] },
}

/**
 * Antes de qualquer script da página: semeia o aparelho (a conta e as fichas) e marca os tempos. Com
 * `#jogar` no endereço, toca o "Jogar" da primeira ficha no instante em que a galeria aparece.
 */
function initScript(): string {
  return `(() => {
    globalThis.__name = fn => fn
    const seed = ${JSON.stringify(SEED)}
    localStorage.setItem('app-account', JSON.stringify(seed.account))
    localStorage.setItem('dnd-character-library', JSON.stringify(seed.dnd))
    localStorage.setItem('ordem-character-library', JSON.stringify(seed.ordem))
    const t = (window.__t = {})
    const check = () => {
      const h1 = document.querySelector('h1')
      const title = h1 ? h1.textContent.trim() : ''
      if (!t.gallery) {
        const play = document.querySelector('button[aria-label^="Jogar: "]')
        if (title === 'Personagens' && play) {
          t.gallery = performance.now()
          requestAnimationFrame(() => setTimeout(() => document.fonts.ready.then(() => { t.fonts = performance.now() }), 0))
          if (location.hash === '#jogar') { t.tapped = performance.now(); play.click() }
        }
      }
      if (t.tapped && !t.play && document.querySelector('[role="tablist"]') && title === 'Krusk') t.play = performance.now()
      if (t.tapped && !t.loading && document.body && document.body.textContent.includes('Carregando…')) t.loading = performance.now()
    }
    new MutationObserver(check).observe(document, { subtree: true, childList: true, characterData: true })
  })()`
}

async function throttle(page: Page, profile: Profile) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', { offline: false, ...PROFILES[profile] })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
}

async function newContext(browser: Browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 })
  await context.addInitScript(initScript())
  return context
}

type Times = { gallery?: number; fonts?: number; play?: number; tapped?: number; loading?: number }

async function timesOf(page: Page, key: keyof Times): Promise<Times> {
  await page.waitForFunction(k => !!(window as unknown as { __t: Record<string, number> }).__t?.[k], key, { timeout: 90_000, polling: 100 })
  return page.evaluate(() => ({ ...(window as unknown as { __t: Times }).__t }))
}

async function open(page: Page, url: string, profile: Profile, until: keyof Times) {
  await throttle(page, profile)
  await page.goto(url, { waitUntil: 'commit' })
  return timesOf(page, until)
}

/** A primeira abertura, a repetida e o "Jogar" numa abertura repetida, no mesmo navegador. */
async function measureOpenings(browser: Browser, base: string, profile: Profile) {
  const context = await newContext(browser)
  try {
    const firstPage = await context.newPage()
    const first = await open(firstPage, base, profile, 'fonts')
    // O SW ativo e os pedaços descidos antes de fechar: as aberturas seguintes saem dele.
    await firstPage.evaluate(async () => { await navigator.serviceWorker.ready })
    await firstPage.waitForLoadState('networkidle')
    await firstPage.waitForTimeout(1000)
    await firstPage.close()

    const againPage = await context.newPage()
    const again = await open(againPage, base, profile, 'fonts')
    const fromSw = await againPage.evaluate(() => !!navigator.serviceWorker.controller)
    await againPage.waitForLoadState('networkidle')
    await againPage.waitForTimeout(500)
    await againPage.close()

    const playAgain = await open(await context.newPage(), `${base}/#jogar`, profile, 'play')
    return { first, again, fromSw, playAgain }
  } finally {
    await context.close()
  }
}

/** O "Jogar" na primeira visita. */
async function measureFirstPlay(browser: Browser, base: string, profile: Profile) {
  const context = await newContext(browser)
  try {
    return await open(await context.newPage(), `${base}/#jogar`, profile, 'play')
  } finally {
    await context.close()
  }
}

const METRICS = {
  gallery: 'galeria, 1ª abertura',
  fonts: 'fontes, 1ª abertura',
  againGallery: 'galeria, abertura repetida',
  againFonts: 'fontes, abertura repetida',
  play: '"Jogar" na 1ª abertura (até a mesa)',
  playAgain: '"Jogar" na repetida (da galeria à mesa)',
} as const
type Metric = keyof typeof METRICS
type Sample = Record<Metric, number> & { loading: boolean; loadingAgain: boolean; fromSw: boolean }

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}
const s = (ms: number) => `${(ms / 1000).toFixed(2).replace('.', ',')} s`
const signed = (ms: number) => (ms > 0 ? '+' : ms < 0 ? '−' : '') + s(Math.abs(ms))

/** samples[perfil][rodada][versão] */
const samples = new Map<Profile, Record<Version, Sample>[]>()

const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  for (let round = 1; round <= ROUNDS; round++) {
    const order = round % 2 === 1 ? VERSIONS : [...VERSIONS].reverse()
    for (const profile of Object.keys(PROFILES) as Profile[]) {
      const byVersion = {} as Record<Version, Sample>
      for (const version of order) {
        const openings = await measureOpenings(browser, version.base, profile)
        const firstPlay = await measureFirstPlay(browser, version.base, profile)
        const sample: Sample = {
          gallery: openings.first.gallery!,
          fonts: openings.first.fonts!,
          againGallery: openings.again.gallery!,
          againFonts: openings.again.fonts!,
          play: firstPlay.play!,
          playAgain: openings.playAgain.play! - openings.playAgain.gallery!,
          loading: !!firstPlay.loading,
          loadingAgain: !!openings.playAgain.loading,
          fromSw: openings.fromSw,
        }
        byVersion[version.name] = sample
        console.log(
          `rodada ${round} · ${profile} · ${version.name}: ` +
          (Object.keys(METRICS) as Metric[]).map(m => `${METRICS[m]} ${s(sample[m])}`).join(' | ') +
          (sample.loading ? ' | "Carregando…" na 1ª' : '') +
          (sample.loadingAgain ? ' | "Carregando…" na repetida' : '') +
          (sample.fromSw ? '' : ' | a repetida NÃO saiu do SW'),
        )
      }
      samples.set(profile, [...(samples.get(profile) ?? []), byVersion])
    }
  }
} finally {
  await browser.close()
}

for (const [profile, rounds] of samples) {
  console.log(`\n${profile} (${rounds.length} rodadas): antes → depois, nas medianas de cada versão; e a mediana da diferença de cada rodada, com a menor e a maior`)
  for (const metric of Object.keys(METRICS) as Metric[]) {
    const before = rounds.map(r => r.antes[metric])
    const after = rounds.map(r => r.depois[metric])
    const diffs = rounds.map(r => r.depois[metric] - r.antes[metric])
    console.log(`  ${METRICS[metric]}: ${s(median(before))} → ${s(median(after))} · diferença ${signed(median(diffs))} (de ${signed(Math.min(...diffs))} a ${signed(Math.max(...diffs))})`)
  }
  const count = (version: Version, key: 'loading' | 'loadingAgain') => rounds.filter(r => r[version][key]).length
  console.log(`  "Carregando…" no "Jogar": antes ${count('antes', 'loading')}/${rounds.length} na 1ª e ${count('antes', 'loadingAgain')}/${rounds.length} na repetida; depois ${count('depois', 'loading')}/${rounds.length} e ${count('depois', 'loadingAgain')}/${rounds.length}`)
}
