// Jornadas medidas do criador (redesenho Grimório; a linha de base é a da Fase A, docs/ux/jornadas.md): cria
// fichas do zero, pela tela, no celular (390 × 844), pelo caminho mais curto, e conta toques, campos
// digitados, rolagens até o próximo controle, telas e escolhas (os toques que decidem algo da ficha).
//
// As jornadas (UX_JOURNEY escolhe, separadas por vírgula; sem ela, todas):
// - guerreiro: o guerreiro humano de nível 1, do iniciante que segue a Construção Rápida do livro (PHB
//   p. 84: Força, depois Constituição; antecedente Soldado), com a Ajuda desligada, como ela começa;
// - guerreiro-ajuda: o mesmo, com o iniciante que liga a Ajuda na Classe, como a tela convida ("Primeira
//   vez jogando? Toque em Ajuda, no topo"), e usa a sugestão do livro nos Atributos;
// - experiente: Bardo 4 do Colégio do Conhecimento / Ladino 1, Humano Variante, Charlatão (o relato F34),
//   com as escolhas contadas até o fim do básico e depois dele;
// - ordem: um agente do Ordem Paranormal do zero, Combatente Militar no NEX 5%, com arma, munição e
//   proteção.
//
// O tempo que o roteiro leva é de máquina, sem valor de pesquisa. Precisa do site e da API locais
// (npm run dev:api:local; npm run dev -- --port 5199 --strictPort; outro endereço: UX_BASE=http://...).
// Uso (da raiz): node node_modules/tsx/dist/cli.mjs scripts/ux/journey-creator.mts
// Com UX_DUMP=1, mostra a árvore de acessibilidade da tela em que parar (os nomes novos dos controles).
import { BASE, Journey, cell, dumpIfAsked, launch, openPage, signUp, type Browser, type Locator, type Page } from './measure.mts'

const JOURNEYS = ['guerreiro', 'guerreiro-ajuda', 'experiente', 'ordem'] as const
type JourneyId = (typeof JOURNEYS)[number]

/**
 * O nome de uma opção. Com a Ajuda ligada, o nome ganha o número da conta ("Percepção +3") ou quem fala
 * o idioma ("Élfico · Elfos"); "Humano" continua sem pegar o "Humano (Variante)".
 */
function named(name: string): RegExp {
  return new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|\\s[+−-]\\d|\\s·)`)
}

/** O título do topo do criador diz a etapa ("Etapas: Classe, 2 de 8"): "Classe (2 de 8)". */
async function stepName(page: Page): Promise<string> {
  const label = await page.getByRole('button', { name: /^Etapas: / }).first().getAttribute('aria-label', { timeout: 30_000 })
  const match = label?.match(/^Etapas: (.*), (\d+ de \d+)$/)
  return match ? `${match[1]} (${match[2]})` : (label ?? '?')
}

/** O criador sobre a contagem: as telas, o "Continuar" do rodapé e o "Concluir ficha". */
class Creator {
  readonly page: Page
  readonly j: Journey

  constructor(page: Page, journey: Journey) {
    this.page = page
    this.j = journey
  }

  async screen(): Promise<void> {
    this.j.begin(await stepName(this.page))
  }

  /** O "Continuar": a etapa seguinte. A folha "Falta nesta etapa" no lugar dela para o roteiro. */
  async next(): Promise<void> {
    const before = await stepName(this.page)
    await this.j.tap(this.page.getByRole('contentinfo').getByRole('button', { name: 'Continuar', exact: true }), 'Continuar')
    const pending = this.page.getByRole('dialog', { name: 'Falta nesta etapa' })
    for (let wait = 0; wait < 40; wait++) {
      if (await pending.isVisible()) throw new Error(`o "Continuar" abriu "Falta nesta etapa": ${(await pending.getByRole('listitem').allTextContents()).join('; ')}`)
      if ((await stepName(this.page)) !== before) return this.screen()
      await this.page.waitForTimeout(100)
    }
    throw new Error(`o "Continuar" não saiu de ${before}`)
  }

  async conclude(): Promise<void> {
    await this.j.tap(this.page.getByRole('contentinfo').getByRole('button', { name: 'Concluir ficha', exact: true }), 'Concluir ficha')
    await this.page.getByText('Ficha pronta', { exact: true }).waitFor({ timeout: 10_000 })
    const play = await this.page.getByRole('button', { name: 'Jogar', exact: true }).isVisible()
    this.j.note(play ? 'a Ficha pronta, com o "Jogar"' : 'a Ficha pronta')
  }

  radio(name: string, within?: Locator): Locator {
    return (within ?? this.page).getByRole('radio', { name: named(name) })
  }

  checkbox(name: string, within?: Locator): Locator {
    return (within ?? this.page).getByRole('checkbox', { name: named(name) })
  }

  async pick(target: Locator, what: string): Promise<void> {
    await this.j.tap(target, what, 'escolha')
  }

  /**
   * Várias escolhas de um grupo, de cima para baixo, como quem percorre a lista: a ordem da tela, não a
   * do roteiro, para a rolagem de volta não entrar na conta.
   */
  async pickAll(role: 'radio' | 'checkbox', names: readonly string[], within: Locator, what: (name: string) => string): Promise<void> {
    const placed = await Promise.all(names.map(async name => ({ name, box: await this[role](name, within).boundingBox() })))
    placed.sort((a, b) => (a.box?.y ?? 0) - (b.box?.y ?? 0))
    for (const { name } of placed) await this.pick(this[role](name, within), what(name))
  }

  /**
   * Os atributos por toque (o arranjo padrão já vem marcado): do mais importante ao menos, cada toque dá o
   * maior valor que sobrou, e o último atributo recebe o último valor sozinho.
   */
  async assign(order: readonly string[]): Promise<void> {
    for (const ability of order) {
      const row = this.page.getByRole('button', { name: ability, exact: true })
      if ((await row.getAttribute('aria-pressed')) === 'true') {
        this.j.note(`${ability} recebeu o último valor sozinho`)
        continue
      }
      await this.pick(row, ability)
    }
  }
}

/** Abre o criador de um sistema a partir da galeria vazia. */
async function startCreator(page: Page, j: Journey, system: 'D&D 5e' | 'Ordem Paranormal'): Promise<Creator> {
  j.begin('Galeria', false)
  await j.tap(page.getByRole('button', { name: 'Criar meu primeiro personagem' }), 'Criar meu primeiro personagem')
  await j.tap(page.getByRole('dialog', { name: 'Novo personagem' }).getByRole('button', { name: system }), system)
  const creator = new Creator(page, j)
  await creator.screen()
  return creator
}

async function warrior(page: Page, j: Journey, help: boolean): Promise<void> {
  const c = await startCreator(page, j, 'D&D 5e')

  // 1. Nome e nível: o nível 1 já vem marcado
  await j.type(page.getByRole('textbox', { name: 'Nome' }), 'Borin', 'o nome')
  await c.next()

  // 2. Classe
  if (help) await j.tap(page.getByRole('button', { name: 'Ajuda', exact: true }), 'Ajuda (liga)')
  await c.pick(c.radio('Guerreiro'), 'Guerreiro')
  await c.pick(c.radio('Defesa'), 'estilo Defesa')
  await c.next()

  // 3. Raça: o Humano (Padrão) já vem marcado
  await c.pick(c.radio('Humano'), 'Humano')
  await c.next()

  // 4. Antecedente
  await c.pick(c.radio('Soldado'), 'Soldado')
  await c.next()

  // 5. Atributos: Força, depois Constituição (PHB p. 84); o resto do maior para o menor
  if (help) {
    await c.pick(page.getByRole('button', { name: /^Pôr 15 em Força e 14 em Constituição/ }), 'a sugestão do livro: 15 em Força e 14 em Constituição')
    await c.assign(['Destreza', 'Sabedoria', 'Inteligência', 'Carisma'])
  } else {
    await c.assign(['Força', 'Constituição', 'Destreza', 'Sabedoria', 'Inteligência', 'Carisma'])
  }
  await c.next()

  // 6. Perícias e idiomas: o Atletismo e a Intimidação já vêm do Soldado
  await c.pickAll('checkbox', ['Percepção', 'Sobrevivência'], page.getByRole('group', { name: 'Perícias da classe', exact: true }), skill => `perícia ${skill}`)
  await c.pick(c.radio('Élfico'), 'idioma Élfico')
  await c.pick(c.radio('Conjunto de Dados'), 'ferramenta Conjunto de Dados')
  await c.next()

  // 7. Equipamento: o equipamento inicial já vem marcado
  await c.pick(c.radio('Cota de Malha'), 'Cota de Malha')
  await c.pick(page.getByRole('radio', { name: /^Qualquer arma marcial \+ Escudo/ }), 'arma marcial + Escudo')
  await c.pick(c.radio('Espada Longa'), 'Espada Longa')
  await c.pick(page.getByRole('radio', { name: /^Besta Leve/ }), 'Besta Leve + Virotes')
  await c.pick(c.radio('Pacote de Aventureiro'), 'Pacote de Aventureiro')
  await c.pick(c.radio('Dados de Osso'), 'item Dados de Osso')
  await c.next()

  // 8. Revisão
  await c.conclude()
}

async function experienced(page: Page, j: Journey): Promise<void> {
  const c = await startCreator(page, j, 'D&D 5e')
  const group = (name: string) => page.getByRole('group', { name, exact: true })
  const radios = (name: string) => page.getByRole('radiogroup', { name, exact: true })

  // 1. Nome e nível: o 5º nível são quatro toques no "+"
  await j.type(page.getByRole('textbox', { name: 'Nome' }), 'Lobo Mau', 'o nome')
  for (let level = 2; level <= 5; level++) await j.tap(page.getByRole('button', { name: 'Aumentar o nível' }), `nível ${level}`, level === 2 ? 'escolha' : 'navegação')
  await c.next()

  // 2. Classe: Bardo 4 do Colégio do Conhecimento e Ladino 1 (a classe nova começa com 1 nível)
  await c.pick(c.radio('Bardo'), 'Bardo')
  await c.pick(c.radio('Colégio do Conhecimento'), 'Colégio do Conhecimento')
  await j.tap(page.getByRole('button', { name: 'Adicionar classe' }), 'Adicionar classe')
  await c.pick(page.getByRole('dialog', { name: 'Adicionar classe' }).getByRole('button', { name: /^Ladino/ }), 'Ladino (1 nível, tirado do Bardo)')
  await c.next()

  // 3. Raça
  await c.pick(c.radio('Humano'), 'Humano')
  await c.pick(c.radio('Humano (Variante)'), 'Humano (Variante)')
  await c.next()

  // 4. Antecedente
  await c.pick(c.radio('Charlatão'), 'Charlatão')
  await c.next()

  // 5. Atributos: o arranjo padrão, Carisma primeiro; o básico termina aqui
  await c.assign(['Carisma', 'Destreza', 'Constituição', 'Sabedoria', 'Inteligência', 'Força'])
  j.mark('básico')
  await c.pickAll('checkbox', ['Carisma', 'Destreza'], group('Bônus da raça: +1 em 2 atributos'), ability => `bônus da raça: ${ability}`)
  await c.pick(c.radio('Sortudo', radios('Talentos')), 'talento Sortudo')
  await c.pick(c.radio('+2 em um', radios('O que o incremento dá')), 'incremento do 4º nível: +2 em um')
  await c.pick(c.radio('Carisma', radios('Atributo que ganha +2')), '+2 em Carisma')
  await c.next()

  // 6. Perícias e idiomas
  await c.pickAll('checkbox', ['Persuasão', 'Atuação', 'Intuição'], group('Perícias da classe'), skill => `perícia do Bardo: ${skill}`)
  await c.pickAll('checkbox', ['Alaúde', 'Flauta', 'Lira'], group('Ferramentas da classe'), tool => `instrumento: ${tool}`)
  await c.pickAll('checkbox', ['Arcanismo', 'História', 'Investigação'], group('Perícias da subclasse'), skill => `perícia do Conhecimento: ${skill}`)
  await c.pickAll('checkbox', ['Persuasão', 'Enganação'], group('Aptidão'), skill => `Aptidão: ${skill}`)
  await c.pick(c.radio('Furtividade', radios('Perícias da classe')), 'perícia do Ladino: Furtividade')
  await c.pickAll('checkbox', ['Prestidigitação', 'Ferramentas de Ladrão'], group('Especialização'), skill => `Especialização: ${skill}`)
  await c.pick(c.radio('Percepção', radios('Perícias da raça')), 'perícia da raça: Percepção')
  await c.pick(c.radio('Élfico', radios('Idiomas da raça')), 'idioma Élfico')
  await c.next()

  // 7. Magias: 3 truques e 7 magias do Bardo 4
  await c.pickAll('checkbox', ['Zombaria Viciosa', 'Mãos Mágicas', 'Mensagem'], group('Truques de Bardo'), spell => `truque ${spell}`)
  const spells = ['Palavra Curativa', 'Sussurros Dissonantes', 'Enfeitiçar Pessoa', 'Sono', 'Disfarçar-se', 'Invisibilidade', 'Sugestão']
  await c.pickAll('checkbox', spells, group('Magias conhecidas de Bardo'), spell => `magia ${spell}`)
  await c.next()

  // 8. Equipamento: o equipamento inicial já vem marcado
  await c.pick(c.radio('Rapieira'), 'Rapieira')
  await c.pick(c.radio('Pacote de Artista'), 'Pacote de Artista')
  await c.pick(c.radio('Alaúde'), 'Alaúde')
  await c.pick(c.radio('Baralho de Cartas Marcadas'), 'ferramenta de trapaça: Baralho de Cartas Marcadas')
  await c.next()

  // 9. Revisão
  await c.conclude()
}

async function agent(page: Page, j: Journey): Promise<void> {
  const c = await startCreator(page, j, 'Ordem Paranormal')

  // 1. Nome e NEX: o NEX 5% já vem marcado
  await j.type(page.getByRole('textbox', { name: 'Nome' }), 'Lia', 'o nome')
  await c.next()

  // 2. Atributos: os 4 pontos, um toque cada
  for (const attribute of ['Força', 'Força', 'Agilidade', 'Vigor']) await c.pick(page.getByRole('button', { name: `Aumentar ${attribute}` }), `+1 em ${attribute}`)
  await c.next()

  // 3. Origem
  await c.pick(c.radio('Militar'), 'Militar')
  await c.next()

  // 4. Classe
  await c.pick(c.radio('Combatente'), 'Combatente')
  await c.next()

  // 5. Perícias: a Pontaria e a Tática já vêm do Militar
  await c.pick(c.radio('Luta'), 'Luta')
  await c.pick(c.radio('Reflexos'), 'Reflexos')
  await c.pickAll('checkbox', ['Iniciativa', 'Percepção'], page.locator('main'), skill => `perícia livre: ${skill}`)
  await c.next()

  // 6. Equipamento e patente: a patente Recruta já vem marcada
  await j.tap(page.getByRole('button', { name: 'Adicionar item' }), 'Adicionar item')
  const sheet = page.getByRole('dialog')
  await c.pick(sheet.getByRole('button', { name: /^Adicionar Pistola/ }), 'Pistola')
  await j.tap(c.radio('Munições', sheet), 'tipo Munições')
  await c.pick(sheet.getByRole('button', { name: /^Adicionar Balas Curtas/ }), 'Balas Curtas')
  await j.tap(c.radio('Proteções', sheet), 'tipo Proteções')
  await c.pick(sheet.getByRole('button', { name: /^Adicionar Proteção Leve/ }), 'Proteção Leve')
  await j.tap(sheet.getByRole('button', { name: 'Fechar', exact: true }), 'Fechar a folha')
  await c.next()

  // 7. Revisão
  await c.conclude()
}

const TITLES: Record<JourneyId, string> = {
  guerreiro: 'Criar um guerreiro humano de nível 1 (o iniciante, com a Ajuda desligada)',
  'guerreiro-ajuda': 'Criar um guerreiro humano de nível 1 (o iniciante que liga a Ajuda)',
  experiente: 'Ficha de jogador experiente: Bardo 4 (Colégio do Conhecimento) / Ladino 1, Humano Variante, Charlatão',
  ordem: 'Criar um agente do Ordem Paranormal (Combatente Militar, NEX 5%)',
}

function report(id: JourneyId, j: Journey, error: unknown): void {
  const t = j.totals()
  console.log(`\n## ${TITLES[id]}\n`)
  if (error) console.log(`**PAROU:** ${error instanceof Error ? error.message.split('\n')[0] : String(error)}\n`)
  console.log(`**Total: ${t.taps} toques (campos digitados: ${t.typed}), ${t.scrolls} rolagens, ${t.screens} telas e ${t.choices} escolhas.**`)
  const basic = j.marked('básico')
  if (basic !== undefined) console.log(`Escolhas até o fim do básico: ${basic}; depois dele: ${t.choices - basic}.`)
  console.log('\n| Tela | Toques | Rolagens | Escolhas | O que aconteceu |\n|---|---|---|---|---|')
  for (const s of j.segments) console.log(`| ${cell(s.name)} | ${s.taps} | ${s.scrolls} | ${s.choices} | ${cell(s.steps.join(' → '))} |`)
}

async function run(browser: Browser, id: JourneyId): Promise<void> {
  const page = await openPage(browser)
  const j = new Journey(page)
  let error: unknown = null
  try {
    await page.goto(BASE)
    await signUp(page, `jornada-${id}`)
    if (id === 'guerreiro' || id === 'guerreiro-ajuda') await warrior(page, j, id === 'guerreiro-ajuda')
    else if (id === 'experiente') await experienced(page, j)
    else await agent(page, j)
  } catch (caught) {
    error = caught
    process.exitCode = 1
    await dumpIfAsked(page)
  } finally {
    report(id, j, error)
    await page.context().close()
  }
}

const wanted = process.env.UX_JOURNEY?.split(',').map(id => id.trim()) ?? [...JOURNEYS]
const unknown = wanted.filter(id => !(JOURNEYS as readonly string[]).includes(id))
if (unknown.length > 0) {
  console.log(`Jornada desconhecida: ${unknown.join(', ')}. As que existem: ${JOURNEYS.join(', ')}.`)
  process.exit(1)
}

const browser = await launch()
try {
  for (const id of JOURNEYS) if (wanted.includes(id)) await run(browser, id)
} finally {
  await browser.close()
}
