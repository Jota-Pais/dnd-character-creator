// Jornada medida do jogo (redesenho, Fase A, passo A1): as tarefas mais frequentes da mesa, contando toques,
// campos digitados e rolagens a partir da tela do jogo, no celular (390 × 844). Linha de base do redesenho
// (docs/ux/jornadas.md), comparada com o que os melhores apps pedem.
//
// Fichas: o Krusk dos testes (meio-orc bárbaro 1) e o Krusk Arcano (bárbaro 2 / mago 1, o caso do
// SpellCastSheet.test.tsx com o grimório completo e o arranjo padrão válido).
//
// Precisa do site e da API locais (npm run dev:api:local; npm run dev -- --port 5199 --strictPort).
// Uso (da raiz): node node_modules/tsx/dist/cli.mjs scripts/ux/journey-play.mts
import { createRequire } from 'node:module'
import { COMPLETE_DRAFT } from '../../packages/rules/src/test/fixtures'
import { EMPTY_DRAFT } from '../../packages/rules/src/systems/dnd5e/types/character'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core') as typeof import('playwright-core')
type Page = import('playwright-core').Page
type Locator = import('playwright-core').Locator

const BASE = process.env.UX_BASE ?? 'http://localhost:5199'
const VIEWPORT = { width: 390, height: 844 }

type Task = { task: string; taps: number; typed: number; scrolls: number; steps: string[] }
const results: Task[] = []
let current: Task = { task: '', taps: 0, typed: 0, scrolls: 0, steps: [] }

function begin(task: string) {
  current = { task, taps: 0, typed: 0, scrolls: 0, steps: [] }
  results.push(current)
}

async function tap(page: Page, target: Locator, what: string) {
  await target.waitFor({ state: 'attached', timeout: 8000 })
  const box = await target.boundingBox()
  const pinned = await target.evaluate(el => {
    for (let n: Element | null = el; n; n = n.parentElement) {
      const position = getComputedStyle(n).position
      if (position === 'fixed' || position === 'sticky') return true
    }
    return false
  })
  if (box && !pinned && (box.y < 0 || box.y + box.height > VIEWPORT.height - 80)) {
    current.scrolls += 1
    current.steps.push(`(rolou até ${what})`)
  }
  await target.scrollIntoViewIfNeeded()
  await target.click()
  current.taps += 1
  current.steps.push(what)
  await page.waitForTimeout(300)
}

async function type(target: Locator, text: string, what: string) {
  await target.click()
  await target.fill(text)
  current.taps += 1
  current.typed += 1
  current.steps.push(`digita ${what}`)
}

/** O "Jogar" da linha de uma ficha na galeria, pelo nome dela. */
const playButton = (page: Page, name: string) =>
  page.getByText(name, { exact: true }).locator('xpath=ancestor::div[.//button[normalize-space()="Jogar"]][1]').getByRole('button', { name: 'Jogar' })

const BARBARIAN_WIZARD = {
  ...structuredClone(COMPLETE_DRAFT),
  name: 'Krusk Arcano',
  level: 3,
  abilityScores: { STR: 15, DEX: 12, CON: 14, INT: 13, WIS: 10, CHA: 8 },
  additionalClasses: [{
    classId: 'wizard', level: 1, classChoices: structuredClone(EMPTY_DRAFT.classChoices),
    spellChoices: { cantrips: ['fire-bolt', 'light', 'mage-hand'], spells: ['shield', 'magic-missile', 'mage-armor', 'burning-hands', 'feather-fall', 'sleep'] },
    asiChoices: [], hpRolls: [],
  }],
  multiclass: true,
}

const browser = await chromium.launch({ channel: 'msedge', headless: true })
const context = await browser.newContext({ viewport: VIEWPORT })
await context.addInitScript('globalThis.__name = fn => fn')
const page = await context.newPage()
try {
  await page.goto(BASE)
  await page.getByRole('heading', { name: 'Entrar' }).waitFor()
  const now = Date.now()
  await page.evaluate(({ a, b, now }) => {
    localStorage.setItem('dnd-character-library', JSON.stringify({ version: 1, characters: [
      { id: 'k1', updatedAt: now - 60_000, step: 'review', draft: a },
      { id: 'k2', updatedAt: now - 30_000, step: 'review', draft: b },
    ] }))
  }, { a: COMPLETE_DRAFT, b: BARBARIAN_WIZARD, now })
  await page.reload()
  await page.getByRole('button', { name: 'Criar conta' }).click()
  await page.getByLabel('E-mail').fill(`mesa-${now}@ficha.dev`)
  await page.getByLabel('Senha').fill('dado-de-vinte')
  await page.locator('button[type="submit"]').click()
  await page.getByText('MEUS PERSONAGENS').waitFor()
  await page.waitForTimeout(800)

  begin('Abrir o jogo a partir da galeria')
  await tap(page, playButton(page, 'Krusk'), 'Jogar')
  await page.getByRole('tablist', { name: 'Seções da ficha' }).waitFor()

  begin('Tomar 7 de dano')
  await tap(page, page.getByRole('button', { name: /Dano/ }).first(), '− Dano')
  await type(page.getByRole('textbox').first(), '7', '7')
  await tap(page, page.getByRole('button', { name: /^Aplicar/ }), 'Aplicar')

  begin('Curar 3')
  await tap(page, page.getByRole('button', { name: /Cura/ }).first(), '+ Cura')
  await type(page.getByRole('textbox').first(), '3', '3')
  await tap(page, page.getByRole('button', { name: /^Aplicar/ }), 'Aplicar')

  begin('Ver o que rolar num ataque')
  await tap(page, page.getByRole('tab', { name: 'Ações' }), 'aba Ações')
  current.steps.push('(a fórmula já está na linha: "— ataque: 1d20 + 5")')
  await tap(page, page.getByRole('button', { name: /— ataque:/ }).first(), 'linha do ataque (abre o "de onde vem")')
  await page.getByRole('dialog').first().waitFor()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)

  begin('Entrar em fúria (com a aba Ações aberta)')
  await tap(page, page.getByRole('button', { name: /Usar: Entrar em fúria/ }).first(), 'Usar: Entrar em fúria')

  begin('Pôr a condição Caído')
  await tap(page, page.getByRole('tab', { name: 'Estado' }), 'aba Estado')
  await tap(page, page.getByRole('switch', { name: /Caído/ }).first(), 'Caído')

  begin('Descanso curto (com a aba Estado aberta)')
  await tap(page, page.getByRole('button', { name: /^Descanso curto/ }).first(), 'Descanso curto')
  await tap(page, page.getByRole('button', { name: /^Concluir descanso curto/ }).first(), 'Concluir descanso curto')

  begin('Conjurar Mísseis Mágicos (a partir da tela do jogo)')
  await page.getByRole('button', { name: /Personagens/ }).first().click()
  await page.getByText('MEUS PERSONAGENS').waitFor()
  await playButton(page, 'Krusk Arcano').click()
  await page.getByRole('tablist', { name: 'Seções da ficha' }).waitFor()
  await tap(page, page.getByRole('tab', { name: 'Magia' }), 'aba Magia')
  await tap(page, page.getByRole('button', { name: /Conjurar.*M[íi]sseis M[áa]gicos/ }).first(), 'Conjurar: Mísseis Mágicos')
  await tap(page, page.getByRole('dialog').getByRole('button', { name: /^Conjurar/ }).last(), 'Conjurar (na folha)')
} catch (error) {
  console.log('PAROU em', current.task, '—', error instanceof Error ? error.message.split('\n')[0] : error)
  process.exitCode = 1
} finally {
  console.log('\nTarefa | toques | campos digitados | rolagens | caminho')
  for (const r of results) console.log(`${r.task} | ${r.taps} | ${r.typed} | ${r.scrolls} | ${r.steps.join(' → ')}`)
  await browser.close()
}
