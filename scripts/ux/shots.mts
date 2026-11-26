// Fotos das telas do app (redesenho, Fase A): a galeria, cada etapa dos dois criadores e as seis abas do
// jogo, no celular (390 × 844, e 360 × 640 com UX_SMALL=1) e no computador (1280 × 800).
//
// Precisa do site e da API locais:
//   npm run dev:api:local
//   npm run dev -- --port 5199 --strictPort
// Uso (da raiz): node node_modules/tsx/dist/cli.mjs scripts/ux/shots.mts
// Saída: .ux/shots/ (fora do git). Outro endereço: UX_BASE=http://...
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { COMPLETE_DRAFT } from '../../packages/rules/src/test/fixtures'
import { EMPTY_DRAFT as ORDEM_EMPTY } from '../../packages/rules/src/systems/ordem/types/character'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core') as typeof import('playwright-core')
type Page = import('playwright-core').Page

const BASE = process.env.UX_BASE ?? 'http://localhost:5199'
const OUT = fileURLToPath(new URL('../../.ux/shots/', import.meta.url))
mkdirSync(OUT, { recursive: true })

const DEVICES = [
  { tag: 'cel', viewport: { width: 390, height: 844 } },
  ...(process.env.UX_SMALL ? [{ tag: 'cel-pequeno', viewport: { width: 360, height: 640 } }] : []),
  { tag: 'pc', viewport: { width: 1280, height: 800 } },
]
const DND_STEPS = ['Nome', 'Raça', 'Classe', 'Atributos', 'Aprimoramentos', 'Magias', 'Antecedente', 'Equipamento', 'Revisão']
const ORDEM_STEPS = ['Origem', 'Classe', 'Atributos', 'Perícias']
const PLAY_TABS = ['Testes', 'Ações', 'Magia', 'Regras', 'Estado', 'Notas']

const slug = (text: string) => text.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase()
const problems: string[] = []

async function shot(page: Page, name: string, fullPage = false) {
  await page.waitForTimeout(450)
  await page.screenshot({ path: `${OUT}${name}.png`, fullPage })
  console.log('foto', name)
}

/** O botão da etapa existe no topo (celular) e na barra lateral (computador): só o que está à vista. */
async function openStep(page: Page, label: string) {
  const button = page.locator(`button[title="Revisar ${label}"]:visible, button[title="Preencher ${label}"]:visible`)
  if (await button.count() === 0) return false
  await button.first().click({ timeout: 5000 })
  await page.waitForTimeout(300)
  return true
}

async function backToGallery(page: Page) {
  await page.evaluate(() => localStorage.removeItem('dnd-play-open'))
  await page.goto(BASE)
  await page.getByText('MEUS PERSONAGENS').waitFor()
}

const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  for (const device of DEVICES) {
    const context = await browser.newContext({ viewport: device.viewport })
    await context.addInitScript('globalThis.__name = fn => fn')
    const page = await context.newPage()
    page.on('pageerror', error => problems.push(`${device.tag}: ${error.message}`))

    await page.goto(BASE)
    await page.getByRole('heading', { name: 'Entrar' }).waitFor()
    const now = Date.now()
    await page.evaluate(({ dnd, ordem, now }) => {
      localStorage.setItem('dnd-character-library', JSON.stringify({ version: 1, characters: [{ id: 'k1', updatedAt: now - 60_000, step: 'review', draft: dnd }] }))
      localStorage.setItem('ordem-character-library', JSON.stringify({ version: 1, characters: [{ id: 'o1', updatedAt: now - 50_000, step: 'name', draft: ordem }] }))
    }, { dnd: COMPLETE_DRAFT, ordem: { ...ORDEM_EMPTY, name: 'Agente Lia' }, now })
    await page.reload()
    await page.getByRole('heading', { name: 'Entrar' }).waitFor()
    await shot(page, `${device.tag}-01-entrar`)

    await page.getByRole('button', { name: 'Criar conta' }).click()
    await page.getByLabel('E-mail').fill(`fotos-${device.tag}-${now}@ficha.dev`)
    await page.getByLabel('Senha').fill('dado-de-vinte')
    await page.locator('button[type="submit"]').click()
    await page.getByText('MEUS PERSONAGENS').waitFor()
    await page.waitForTimeout(1200)
    await shot(page, `${device.tag}-02-galeria`)
    await shot(page, `${device.tag}-02-galeria-inteira`, true)
    await page.getByRole('button', { name: /Novo personagem/i }).first().click()
    await shot(page, `${device.tag}-03-novo-personagem`)
    await page.keyboard.press('Escape')

    // Criador do D&D: a ficha completa, etapa por etapa (o "Abrir" da linha do D&D)
    await page.getByText('Krusk', { exact: true }).locator('xpath=ancestor::div[.//button[starts-with(normalize-space(), "Abrir")]][1]')
      .getByRole('button', { name: /^Abrir/ }).click()
    await page.waitForTimeout(600)
    for (const [i, label] of DND_STEPS.entries()) {
      if (await openStep(page, label)) await shot(page, `${device.tag}-1${i}-dnd-${slug(label)}`)
    }

    // Jogo
    await backToGallery(page)
    await page.getByRole('button', { name: 'Jogar' }).first().click()
    await page.getByRole('tablist', { name: 'Seções da ficha' }).waitFor()
    for (const [i, tab] of PLAY_TABS.entries()) {
      await page.getByRole('tab', { name: tab }).click()
      await shot(page, `${device.tag}-2${i}-jogo-${slug(tab)}`)
      await shot(page, `${device.tag}-2${i}-jogo-${slug(tab)}-inteira`, true)
    }

    // Criador do Ordem
    await backToGallery(page)
    await page.getByText('Agente Lia', { exact: true }).locator('xpath=ancestor::div[.//button[starts-with(normalize-space(), "Abrir")]][1]')
      .getByRole('button', { name: /^Abrir/ }).click()
    await page.waitForTimeout(900)
    await shot(page, `${device.tag}-30-ordem-nome`)
    for (const [i, label] of ORDEM_STEPS.entries()) {
      if (await openStep(page, label)) await shot(page, `${device.tag}-3${i + 1}-ordem-${slug(label)}`)
    }
    await context.close()
  }
} catch (error) {
  console.log('PAROU:', error instanceof Error ? error.message.split('\n').slice(0, 4).join('\n') : error)
  process.exitCode = 1
} finally {
  await browser.close()
}
console.log(problems.length ? `erros de página: ${JSON.stringify(problems)}` : 'sem erros de página')
