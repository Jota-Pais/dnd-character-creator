// Fotos das telas do app (redesenho Grimório): a entrada, a galeria, cada etapa dos dois criadores, a Ficha
// pronta e as abas do jogo, no celular (390 × 844 e 360 × 640) e no computador (1280 × 800).
//
// Fichas: o Krusk Arcano (bárbaro 2 / mago 1, completo, com magias) para o criador e o jogo do D&D, e a
// Agente Lia (só o nome) para o criador do Ordem, com as Perícias abertas antes da Classe.
//
// Precisa do site e da API locais:
//   npm run dev:api:local
//   npm run dev -- --port 5199 --strictPort
// Uso (da raiz): node node_modules/tsx/dist/cli.mjs scripts/ux/shots.mts
// Saída: .ux/shots/ (fora do git), ou a pasta de UX_SHOTS. Outro endereço: UX_BASE=http://...
// Só alguns tamanhos: UX_DEVICES=cel,pc (cel, cel-pequeno, pc).
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { COMPLETE_DRAFT } from '../../packages/rules/src/test/fixtures'
import { EMPTY_DRAFT } from '../../packages/rules/src/systems/dnd5e/types/character'
import { EMPTY_DRAFT as ORDEM_EMPTY } from '../../packages/rules/src/systems/ordem/types/character'
import { BASE, launch, openPage, signUp, waitSignIn, type Locator, type Page } from './measure.mts'

const OUT = process.env.UX_SHOTS ?? fileURLToPath(new URL('../../.ux/shots/', import.meta.url))
mkdirSync(OUT, { recursive: true })

const ALL_DEVICES = [
  { tag: 'cel', viewport: { width: 390, height: 844 } },
  { tag: 'cel-pequeno', viewport: { width: 360, height: 640 } },
  { tag: 'pc', viewport: { width: 1280, height: 800 } },
]
const wanted = process.env.UX_DEVICES?.split(',').map(tag => tag.trim())
const DEVICES = wanted ? ALL_DEVICES.filter(device => wanted.includes(device.tag)) : ALL_DEVICES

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

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const slug = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z]+/g, '-').replace(/^-|-$/g, '').toLowerCase()
const problems: string[] = []

async function shot(page: Page, name: string, fullPage = false): Promise<void> {
  await page.waitForTimeout(450)
  await page.screenshot({ path: join(OUT, `${name}.png`), fullPage })
  console.log('foto', name)
}

/** A lista de etapas: na lateral (computador) ou na folha do título (celular), que abre aqui. */
async function stepNav(page: Page): Promise<Locator> {
  const side = page.getByRole('navigation', { name: 'Etapas da ficha, ao lado da etapa' })
  if (await side.isVisible()) return side
  await page.getByRole('button', { name: /^Etapas: / }).click()
  const inSheet = page.getByRole('dialog', { name: 'Etapas' }).getByRole('navigation', { name: 'Etapas da ficha', exact: true })
  await inSheet.waitFor()
  return inSheet
}

/** Os nomes das etapas, na ordem ("1. Classe, feita" dá "Classe"). */
async function stepNames(page: Page): Promise<string[]> {
  const nav = await stepNav(page)
  const labels = await nav.getByRole('button').evaluateAll(buttons => buttons.map(b => b.getAttribute('aria-label') ?? ''))
  if (await page.getByRole('dialog', { name: 'Etapas' }).isVisible()) await page.keyboard.press('Escape')
  return labels.map(label => label.match(/^\d+\. ([^,]+)/)?.[1] ?? label)
}

/** Abre a etapa de número `n` (de 1) e espera o título do topo dizer o nome dela. */
async function openStep(page: Page, n: number, name: string): Promise<void> {
  const nav = await stepNav(page)
  await nav.getByRole('button', { name: new RegExp(`^${n}\\. `) }).click()
  await page.getByRole('button', { name: new RegExp(`^Etapas: ${escapeRegExp(name)}, `) }).waitFor({ timeout: 10_000 })
  await page.evaluate(() => window.scrollTo(0, 0))
}

/** Cada etapa do criador aberto, numeradas a partir de `first` ("cel-11-dnd-nome-e-nivel"). */
async function shootSteps(page: Page, tag: string, system: string, first: number): Promise<void> {
  const names = await stepNames(page)
  for (const [i, name] of names.entries()) {
    await openStep(page, i + 1, name)
    await shot(page, `${tag}-${first + i}-${system}-${slug(name)}`)
  }
}

const browser = await launch()
try {
  for (const device of DEVICES) {
    const page = await openPage(browser, device.viewport)
    page.on('pageerror', error => problems.push(`${device.tag}: ${error.message}`))
    page.on('console', message => {
      // A sessão conferida antes de entrar responde 401: é o caminho comum, não erro.
      if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) problems.push(`${device.tag} (console): ${message.text()}`)
    })
    const tag = device.tag

    await page.goto(BASE)
    await waitSignIn(page)
    const now = Date.now()
    await page.evaluate(({ dnd, ordem, now }) => {
      localStorage.setItem('dnd-character-library', JSON.stringify({ version: 1, characters: [{ id: 'k2', updatedAt: now - 60_000, step: 'review', draft: dnd }] }))
      localStorage.setItem('ordem-character-library', JSON.stringify({ version: 1, characters: [{ id: 'o1', updatedAt: now - 50_000, step: 'name', draft: ordem }] }))
    }, { dnd: BARBARIAN_WIZARD, ordem: { ...ORDEM_EMPTY, name: 'Agente Lia' }, now })
    await page.reload()
    await waitSignIn(page)
    await shot(page, `${tag}-01-entrar`)

    await signUp(page, `fotos-${tag}`)
    await page.waitForTimeout(1200)
    await shot(page, `${tag}-02-galeria`)
    await shot(page, `${tag}-02-galeria-inteira`, true)
    await page.getByRole('button', { name: 'Novo personagem' }).first().click()
    await page.getByRole('dialog', { name: 'Novo personagem' }).waitFor()
    await shot(page, `${tag}-03-novo-personagem`)
    await page.keyboard.press('Escape')

    // Criador do D&D: a ficha completa, etapa por etapa, e a lista de etapas
    await page.getByRole('button', { name: 'Mais ações: Krusk Arcano' }).click()
    await page.getByRole('menuitem', { name: 'Editar ficha' }).click()
    await page.getByRole('button', { name: /^Etapas: / }).waitFor({ timeout: 30_000 })
    if (!(await page.getByRole('navigation', { name: 'Etapas da ficha, ao lado da etapa' }).isVisible())) {
      await stepNav(page)
      await shot(page, `${tag}-10-dnd-lista-de-etapas`)
      await page.keyboard.press('Escape')
    }
    await shootSteps(page, tag, 'dnd', 11)
    await page.getByRole('contentinfo').getByRole('button', { name: 'Concluir ficha', exact: true }).click()
    await page.getByText('Ficha pronta', { exact: true }).waitFor()
    await shot(page, `${tag}-20-dnd-ficha-pronta`)

    // Jogo, pelo "Jogar" da Ficha pronta
    await page.getByRole('button', { name: 'Jogar', exact: true }).click()
    const tabs = page.getByRole('tablist', { name: 'Seções da ficha' })
    await tabs.waitFor({ timeout: 30_000 })
    const tabNames = (await tabs.getByRole('tab').allTextContents()).map(name => name.trim())
    for (const [i, tab] of tabNames.entries()) {
      await tabs.getByRole('tab', { name: tab, exact: true }).click()
      await page.evaluate(() => window.scrollTo(0, 0))
      await shot(page, `${tag}-${21 + i}-jogo-${slug(tab)}`)
      await shot(page, `${tag}-${21 + i}-jogo-${slug(tab)}-inteira`, true)
    }
    await page.getByRole('button', { name: 'Registrar dano' }).click()
    await page.getByRole('dialog').waitFor()
    await shot(page, `${tag}-27-jogo-folha-de-dano`)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Mais: notas e configurações' }).click()
    await page.getByRole('menuitem', { name: 'Notas da sessão' }).click()
    await page.waitForTimeout(400)
    await shot(page, `${tag}-28-jogo-notas`)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(300)
    await page.getByRole('button', { name: 'Voltar aos personagens' }).click()

    // Criador do Ordem: a agente só com o nome; as Perícias abrem antes da Classe
    await page.getByRole('button', { name: 'Continuar: Agente Lia' }).click()
    await page.getByRole('button', { name: /^Etapas: / }).waitFor({ timeout: 30_000 })
    await shootSteps(page, tag, 'ordem', 31)
    await page.getByRole('button', { name: 'Fechar e voltar aos personagens' }).click()
    await page.getByRole('heading', { name: 'Personagens', level: 1 }).waitFor()
    await page.context().close()
  }
} catch (error) {
  console.log('PAROU:', error instanceof Error ? error.message.split('\n').slice(0, 4).join('\n') : error)
  process.exitCode = 1
} finally {
  await browser.close()
}
console.log(problems.length ? `erros de página: ${JSON.stringify(problems, null, 2)}` : 'sem erros de página')
