// O que os roteiros de medida do redesenho têm em comum (docs/ux/jornadas.md): o Edge do sistema
// pelo playwright-core, a conta nova e a contagem de toques, campos digitados, rolagens e telas.
//
// Uma rolagem conta quando o próximo controle não está inteiro à vista antes do toque: fora da tela,
// atrás do topo ou do rodapé presos (o criador, o jogo, a galeria) ou fora da parte à vista de uma
// folha. A conferência é pelo `elementFromPoint` nas bordas de cima e de baixo do controle: quem
// aparece ali é ele, ou algo dentro dele.
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core') as typeof import('playwright-core')
export type Browser = import('playwright-core').Browser
export type Page = import('playwright-core').Page
export type Locator = import('playwright-core').Locator

export const BASE = process.env.UX_BASE ?? 'http://localhost:5199'
/** O celular das medidas. */
export const PHONE = { width: 390, height: 844 }

export function launch(): Promise<Browser> {
  return chromium.launch({ channel: 'msedge', headless: true })
}

/**
 * Uma página nova, num contexto só dela. O movimento reduzido tira as transições do meio da medida:
 * a tela fica igual, e o controle não está a meio caminho quando o roteiro confere se ele está à vista.
 */
export async function openPage(browser: Browser, viewport = PHONE): Promise<Page> {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce' })
  // O tsx injeta __name nas funções que vão ao page.evaluate.
  await context.addInitScript('globalThis.__name = fn => fn')
  return context.newPage()
}

/** A tela de entrar, montada (o "Entrar | Criar conta"). */
export async function waitSignIn(page: Page): Promise<void> {
  await page.getByRole('radiogroup', { name: 'Entrar ou criar conta' }).waitFor()
}

/** Cria uma conta nova e espera os personagens. Não entra na contagem. */
export async function signUp(page: Page, tag: string): Promise<void> {
  await waitSignIn(page)
  await page.getByRole('radio', { name: 'Criar conta' }).click()
  await page.getByLabel('E-mail').fill(`${tag}-${Date.now()}@ficha.dev`)
  await page.getByLabel('Senha').fill('dado-de-vinte')
  await page.locator('button[type="submit"]').click()
  await page.getByRole('heading', { name: 'Personagens', level: 1 }).waitFor()
}

/** Espera o fim das transições que ainda rodam (as infinitas, como um indicador girando, não contam). */
async function settle(page: Page): Promise<void> {
  await page
    .waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running' || a.effect?.getComputedTiming().endTime === Infinity), null, { timeout: 2000 })
    .catch(() => {})
}

/**
 * Por que o controle não está inteiro à vista e por cima do resto, nas bordas de cima e de baixo
 * ("abaixo da tela", "sob o rodapé"…); null quando está.
 */
async function outOfView(target: Locator): Promise<string | null> {
  return target.evaluate(el => {
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) return 'sem tamanho'
    const x = r.left + r.width / 2
    const inset = Math.min(2, r.height / 2)
    if (r.top + inset < 0) return 'acima da tela'
    if (r.bottom - inset > innerHeight) return 'abaixo da tela'
    if (x < 0 || x >= innerWidth) return 'fora da tela, de lado'
    for (const y of [r.top + inset, r.bottom - inset]) {
      const hit = document.elementFromPoint(x, y)
      if (hit && (hit === el || el.contains(hit))) continue
      if (hit?.closest('[role="contentinfo"], footer')) return 'sob o rodapé'
      if (hit?.closest('[role="tablist"]')) return 'sob as abas'
      if (hit?.closest('[role="banner"], header')) return 'sob o topo'
      if (hit?.closest('[role="status"]')) return 'sob um aviso'
      if (hit?.closest('[role="dialog"]') && !el.closest('[role="dialog"]')) return 'sob uma folha'
      return 'fora da parte à vista'
    }
    return null
  })
}

/** Um trecho medido: uma tela do criador, ou uma tarefa da mesa. */
export interface Segment {
  name: string
  /** Conta como tela: as etapas do criador; a galeria, de onde se sai, não. */
  screen: boolean
  taps: number
  typed: number
  scrolls: number
  /** As escolhas: os toques que decidem algo da ficha (não o "Continuar" nem o que abre uma folha). */
  choices: number
  steps: string[]
}

export type TapKind = 'escolha' | 'navegação'

/** A contagem de uma jornada, trecho a trecho. */
export class Journey {
  readonly segments: Segment[] = []
  private readonly marks = new Map<string, number>()
  private readonly page: Page

  constructor(page: Page) {
    this.page = page
  }

  begin(name: string, screen = true): void {
    this.segments.push({ name, screen, taps: 0, typed: 0, scrolls: 0, choices: 0, steps: [] })
  }

  private get current(): Segment {
    if (this.segments.length === 0) this.begin('(início)', false)
    return this.segments[this.segments.length - 1]
  }

  /** Confere se o controle está à vista; se não, conta a rolagem e rola até ele. */
  private async reach(target: Locator, what: string): Promise<void> {
    await target.waitFor({ state: 'visible', timeout: 10_000 })
    await settle(this.page)
    const reason = await outOfView(target)
    if (reason) {
      this.current.scrolls += 1
      this.current.steps.push(`(rolou até ${what}: ${reason})`)
    }
    await target.scrollIntoViewIfNeeded()
  }

  async tap(target: Locator, what: string, kind: TapKind = 'navegação'): Promise<void> {
    await this.reach(target, what)
    await target.click()
    this.current.taps += 1
    if (kind === 'escolha') this.current.choices += 1
    this.current.steps.push(what)
    await this.page.waitForTimeout(250)
  }

  /** Um campo digitado: o toque nele conta, e o campo também. */
  async type(target: Locator, text: string, what: string): Promise<void> {
    await this.reach(target, what)
    await target.click()
    await target.fill(text)
    this.current.taps += 1
    this.current.typed += 1
    this.current.steps.push(`digitou ${what}`)
    await this.page.waitForTimeout(150)
  }

  /** O que se lê sem tocar: só a rolagem conta, quando o texto não está à vista. */
  async look(target: Locator, what: string): Promise<void> {
    await this.reach(target, what)
    this.current.steps.push(`leu ${what}`)
  }

  note(text: string): void {
    this.current.steps.push(`(${text})`)
  }

  /** Guarda as escolhas feitas até aqui com um nome (o fim do básico, na ficha do experiente). */
  mark(name: string): void {
    this.marks.set(name, this.totals().choices)
  }

  marked(name: string): number | undefined {
    return this.marks.get(name)
  }

  totals() {
    const sum = (key: 'taps' | 'typed' | 'scrolls' | 'choices') => this.segments.reduce((total, s) => total + s[key], 0)
    return { taps: sum('taps'), typed: sum('typed'), scrolls: sum('scrolls'), choices: sum('choices'), screens: this.segments.filter(s => s.screen).length }
  }
}

/** Uma célula de tabela em Markdown: a barra vertical do texto não abre coluna. */
export const cell = (text: string | number) => String(text).replace(/\|/g, '\\|')

/** Com UX_DUMP=1, a árvore de acessibilidade da tela onde o roteiro parou: os nomes dos controles. */
export async function dumpIfAsked(page: Page): Promise<void> {
  if (!process.env.UX_DUMP) return
  console.log('\nA tela onde parou (árvore de acessibilidade):')
  console.log(await page.locator('body').ariaSnapshot().catch(error => String(error)))
}
