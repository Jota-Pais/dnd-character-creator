// Jornada medida do criador (redesenho, Fase A, passo A1): cria um guerreiro humano de nível 1 do zero, pela
// tela, no celular (390 × 844), pelo caminho mais curto, e conta toques, campos digitados, rolagens até o
// próximo controle e telas. É a linha de base que o redesenho tem de bater (docs/ux/jornadas.md).
//
// Segue a Construção Rápida do guerreiro (PHB p. 84: Força, depois Constituição; antecedente Soldado), como
// um iniciante que leu a sugestão do livro. O tempo que o roteiro leva é de máquina, sem valor de pesquisa:
// o tempo de gente aparece no teste do dono sobre o protótipo (Fase B).
//
// Precisa do site e da API locais (npm run dev:api:local; npm run dev -- --port 5199 --strictPort).
// Uso (da raiz): node node_modules/tsx/dist/cli.mjs scripts/ux/journey-creator.mts
// Com UX_DUMP=1, lista os controles da tela em que parar (para ajustar o roteiro depois de uma mudança de tela).
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core') as typeof import('playwright-core')
type Page = import('playwright-core').Page
type Locator = import('playwright-core').Locator

const BASE = process.env.UX_BASE ?? 'http://localhost:5199'
const VIEWPORT = { width: 390, height: 844 }
/** A faixa de baixo que o rodapé fixo do criador cobre: alvo atrás dele também pede rolagem. */
const FOOTER = 96

const metrics = { taps: 0, typed: 0, scrolls: 0, screens: [] as string[], log: [] as string[] }

async function tap(page: Page, target: Locator, what: string) {
  await target.waitFor({ state: 'attached', timeout: 8000 })
  // Mede ANTES de rolar: alvo fora da tela (ou atrás do rodapé fixo) conta uma rolagem.
  const box = await target.boundingBox()
  const inFixedBar = await target.evaluate(el => {
    for (let n: Element | null = el; n; n = n.parentElement) if (getComputedStyle(n).position === 'fixed') return true
    return false
  })
  if (box && !inFixedBar && (box.y < 0 || box.y + box.height > VIEWPORT.height - FOOTER)) {
    metrics.scrolls += 1
    metrics.log.push(`  (rolou até "${what}")`)
  }
  await target.scrollIntoViewIfNeeded()
  await target.click()
  metrics.taps += 1
  metrics.log.push(`toque: ${what}`)
  await page.waitForTimeout(250)
}

async function type(page: Page, target: Locator, text: string, what: string) {
  await target.click()
  await target.fill(text)
  metrics.taps += 1
  metrics.typed += 1
  metrics.log.push(`digitou: ${what}`)
  await page.waitForTimeout(150)
}

/** O select nativo, no celular, pede um toque para abrir e outro para escolher. */
async function choose(target: Locator, value: string, what: string) {
  await target.scrollIntoViewIfNeeded()
  await target.selectOption(value)
  metrics.taps += 2
  metrics.log.push(`select: ${what} (2 toques)`)
}

async function screen(page: Page) {
  const label = await page.locator('main p').filter({ hasText: /^Etapa \d+ de \d+/ }).first().textContent().catch(() => null)
  const name = label ?? (await page.title())
  metrics.screens.push(name)
  metrics.log.push(`— tela: ${name}`)
  return name
}

async function dump(page: Page) {
  const items = await page.locator('main').first().evaluate(root =>
    Array.from(root.querySelectorAll('button, [role="button"], [role="radio"], [role="checkbox"], input, select, textarea')).map(el => {
      const e = el as HTMLElement
      const name = (e.getAttribute('aria-label') || e.textContent || (e as HTMLInputElement).placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 90)
      const off = (e as HTMLButtonElement).disabled || e.getAttribute('aria-disabled') === 'true' ? ' (desabilitado)' : ''
      return `${e.tagName.toLowerCase()} "${name}"${off}`
    }))
  console.log(`\nControles da tela:\n${items.join('\n')}`)
}

const browser = await chromium.launch({ channel: 'msedge', headless: true })
const context = await browser.newContext({ viewport: VIEWPORT })
await context.addInitScript('globalThis.__name = fn => fn')
const page = await context.newPage()
try {
  await page.goto(BASE)
  await page.getByRole('button', { name: 'Criar conta' }).click()
  await page.getByLabel('E-mail').fill(`jornada-${Date.now()}@ficha.dev`)
  await page.getByLabel('Senha').fill('dado-de-vinte')
  await page.locator('button[type="submit"]').click()
  await page.getByText('MEUS PERSONAGENS').waitFor()
  metrics.log.push('(conta criada; a contagem começa na galeria vazia)')

  await tap(page, page.getByRole('button', { name: /Novo personagem/ }), 'Novo personagem')
  await tap(page, page.getByRole('button', { name: /D&D 5e/ }), 'D&D 5e')

  // 1. Nome
  await screen(page)
  await type(page, page.getByRole('textbox', { name: /Thalindra/ }), 'Borin', 'nome')
  await tap(page, page.getByRole('button', { name: /Iniciar a Aventura/ }), 'Iniciar a Aventura')

  // 2. Raça (o idioma extra do humano fica mais abaixo, no painel de detalhes, e passa despercebido)
  await screen(page)
  await tap(page, page.getByRole('button', { name: /Humano/ }).first(), 'Humano')
  await tap(page, page.getByRole('button', { name: /^Continuar/ }), 'Continuar')

  // 3. Classe
  await screen(page)
  await tap(page, page.getByRole('button', { name: /Guerreiro/ }).first(), 'Guerreiro')
  await tap(page, page.getByRole('button', { name: 'Atletismo', exact: true }), 'perícia Atletismo')
  await tap(page, page.getByRole('button', { name: 'Percepção', exact: true }), 'perícia Percepção')
  await tap(page, page.getByRole('button', { name: /^Defesa\b/ }), 'estilo Defesa')
  await tap(page, page.getByRole('button', { name: /^Continuar/ }), 'Continuar')

  // 4. Atributos: arranjo padrão, FOR, DES, CON, INT, SAB, CAR na ordem da tela
  await screen(page)
  await tap(page, page.getByRole('button', { name: /Array Padrão/ }), 'Array Padrão')
  for (const [i, value] of ['15', '13', '14', '10', '12', '8'].entries()) await choose(page.locator('main select').nth(i), value, `atributo ${i + 1} = ${value}`)
  await tap(page, page.getByRole('button', { name: /^Continuar/ }), 'Continuar')

  // 5 e 6. Aprimoramentos e Magias: nada a fazer no guerreiro de nível 1, mas as telas aparecem
  for (let guard = 0; guard < 3; guard++) {
    const name = await screen(page)
    if (/Antecedente/.test(name)) break
    await tap(page, page.getByRole('button', { name: /^Continuar/ }), `Continuar (${name}: nada a fazer)`)
  }

  // 7. Antecedente: o Soldado repete o Atletismo escolhido na classe, e o app manda trocar lá
  await tap(page, page.getByRole('button', { name: /Soldado/ }).first(), 'Soldado')
  await tap(page, page.getByRole('button', { name: 'Conjunto de Dados', exact: true }), 'ferramenta Conjunto de Dados')
  await tap(page, page.getByRole('button', { name: 'Dados de Osso', exact: true }), 'item Dados de Osso')
  await tap(page, page.getByRole('button', { name: /Trocar em Classe/ }), 'Trocar em Classe →')
  await screen(page)
  await tap(page, page.getByRole('button', { name: /^⚠ Atletismo$/ }), 'desmarca ⚠ Atletismo')
  await tap(page, page.getByRole('button', { name: 'Sobrevivência', exact: true }), 'perícia Sobrevivência')
  await tap(page, page.locator('button[title="Revisar Antecedente"]:visible, button[title="Preencher Antecedente"]:visible').first(), 'etapa Antecedente no indicador')
  await screen(page)
  await tap(page, page.getByRole('button', { name: /^Continuar/ }), 'Continuar')

  // 8. Equipamento
  await screen(page)
  await tap(page, page.getByRole('button', { name: /Equipamento Padrão/ }), 'Equipamento Padrão')
  await tap(page, page.getByRole('button', { name: /^1\.Cota de Malha/ }), 'Cota de Malha')
  await tap(page, page.getByRole('button', { name: /^1\.Qualquer arma marcial \+ Escudo/ }), 'arma marcial + Escudo')
  await tap(page, page.getByRole('button', { name: /^Espada Longa/ }), 'Espada Longa (entre 23 armas marciais)')
  await tap(page, page.getByRole('button', { name: /^1\.Besta Leve/ }), 'Besta Leve + Virotes')
  await tap(page, page.getByRole('button', { name: /^1\.Pacote de Aventureiro/ }), 'Pacote de Aventureiro')
  await tap(page, page.getByRole('button', { name: /^Continuar/ }), 'Continuar')

  // 9. Revisão: o idioma do humano ficou pendente e só aparece aqui
  await screen(page)
  const finish = page.getByRole('button', { name: /^Concluir/ }).first()
  const blocked = await finish.evaluate(el => (el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true')
  if (blocked) {
    metrics.log.push('Concluir BLOQUEADO na primeira chegada à Revisão')
    await tap(page, page.getByRole('button', { name: /Preencher/ }).first(), 'Preencher →')
    await screen(page)
    await tap(page, page.getByRole('button', { name: /Detalhes/ }).first(), 'Detalhes ▼ (o painel volta fechado no celular)')
    await tap(page, page.getByRole('button', { name: 'Élfico', exact: true }), 'idioma Élfico')
    await tap(page, page.locator('button[title="Revisar Revisão"]:visible, button[title="Preencher Revisão"]:visible').first(), 'etapa Revisão no indicador')
    await screen(page)
  }
  await tap(page, finish, 'Concluir')
  await page.getByText('MEUS PERSONAGENS').waitFor({ timeout: 10_000 })
  metrics.log.push('— de volta à galeria, com a ficha pronta')
} catch (error) {
  console.log('PAROU:', error instanceof Error ? error.message.split('\n')[0] : error)
  if (process.env.UX_DUMP) await dump(page)
  process.exitCode = 1
} finally {
  console.log(`\nToques: ${metrics.taps} (campos digitados: ${metrics.typed}) · rolagens: ${metrics.scrolls} · telas: ${metrics.screens.length}`)
  console.log(metrics.log.join('\n'))
  await browser.close()
}
