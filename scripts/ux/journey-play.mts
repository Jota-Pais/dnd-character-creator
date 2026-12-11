// Jornada medida do jogo (redesenho Grimório; a linha de base é a da Fase A, docs/ux/jornadas.md): as tarefas
// mais frequentes da mesa, contando toques, campos digitados e rolagens a partir da tela do jogo, no
// celular (390 × 844). Fechar uma folha que fica aberta não entra na conta, como na linha de base.
//
// Fichas: o Krusk dos testes (meio-orc bárbaro 1) e o Krusk Arcano (bárbaro 2 / mago 1, o caso do
// SpellCastSheet.test.tsx com o grimório completo e o arranjo padrão válido).
//
// Precisa do site e da API locais (npm run dev:api:local; npm run dev -- --port 5199 --strictPort; outro
// endereço: UX_BASE=http://...). Uso (da raiz): node node_modules/tsx/dist/cli.mjs scripts/ux/journey-play.mts
// Com UX_DUMP=1, mostra a árvore de acessibilidade da tela em que parar.
import { COMPLETE_DRAFT } from '../../packages/rules/src/test/fixtures'
import { EMPTY_DRAFT } from '../../packages/rules/src/systems/dnd5e/types/character'
import { BASE, Journey, cell, dumpIfAsked, launch, openPage, signUp, waitSignIn, type Page } from './measure.mts'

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

/** As duas fichas no aparelho, antes da conta: entram na conta nova ao entrar. */
async function seed(page: Page): Promise<void> {
  await page.goto(BASE)
  await waitSignIn(page)
  const now = Date.now()
  await page.evaluate(({ a, b, now }) => {
    localStorage.setItem('dnd-character-library', JSON.stringify({ version: 1, characters: [
      { id: 'k1', updatedAt: now - 60_000, step: 'review', draft: a },
      { id: 'k2', updatedAt: now - 30_000, step: 'review', draft: b },
    ] }))
  }, { a: COMPLETE_DRAFT, b: BARBARIAN_WIZARD, now })
  await page.reload()
  await signUp(page, 'mesa')
}

const tabs = (page: Page) => page.getByRole('tablist', { name: 'Seções da ficha' })

/** Fecha o que estiver aberto por cima do jogo (as folhas), sem contar. */
async function closeSheets(page: Page): Promise<void> {
  for (let tries = 0; tries < 4 && (await page.getByRole('dialog').count()) > 0; tries++) {
    await page.keyboard.press('Escape')
    await page.waitForTimeout(250)
  }
}

async function play(page: Page, j: Journey): Promise<void> {
  const dialog = page.getByRole('dialog')

  j.begin('Abrir o jogo a partir da galeria', false)
  await j.tap(page.getByRole('button', { name: 'Jogar: Krusk', exact: true }), 'Jogar: Krusk')
  await tabs(page).waitFor({ timeout: 30_000 })

  j.begin('Tomar 7 de dano', false)
  await j.tap(page.getByRole('button', { name: 'Registrar dano' }), 'Registrar dano (no topo)')
  await j.type(dialog.getByRole('textbox', { name: 'Quanto de dano' }), '7', '7')
  await j.tap(dialog.getByRole('button', { name: 'Aplicar', exact: true }), 'Aplicar (a folha fecha sozinha)')

  j.begin('Curar 3', false)
  await j.tap(page.getByRole('button', { name: 'Registrar cura' }), 'Registrar cura (no topo)')
  await j.type(dialog.getByRole('textbox', { name: 'Quanto de cura' }), '3', '3')
  await j.tap(dialog.getByRole('button', { name: 'Aplicar', exact: true }), 'Aplicar (a folha fecha sozinha)')

  j.begin('Ver o que rolar num ataque', false)
  const attack = page.getByRole('button', { name: /^Golpe desarmado \+5/ })
  await j.look(attack, 'o +5 na linha do ataque, na aba Ações (a que abre)')
  await j.tap(attack, 'a linha do ataque (a folha com "1d20 + 5")')
  await j.tap(dialog.getByRole('button', { name: /^De onde vem/ }), 'De onde vem o +5')
  await closeSheets(page)

  j.begin('Entrar em fúria (na aba Ações)', false)
  await j.tap(page.getByRole('button', { name: 'Usar: Entrar em fúria' }), 'Usar: Entrar em fúria')

  j.begin('Pôr a condição Caído', false)
  await j.tap(page.getByRole('button', { name: 'Pôr uma condição' }), 'Pôr uma condição (no topo)')
  await j.tap(dialog.getByRole('switch', { name: /^Caído/ }), 'Caído')
  j.note('a folha fica aberta: fechar é mais 1 toque, fora da conta')
  await closeSheets(page)

  j.begin('Descanso curto', false)
  await j.tap(page.getByRole('button', { name: /^Descanso/ }), 'Descanso (no topo)')
  await j.tap(dialog.getByRole('button', { name: /^Descanso curto/ }), 'Descanso curto')
  await j.tap(dialog.getByRole('button', { name: /^Concluir descanso curto/ }), 'Concluir descanso curto')
  await closeSheets(page)

  // A outra ficha, fora da conta: a tarefa começa na tela do jogo dela.
  await page.getByRole('button', { name: 'Voltar aos personagens' }).click()
  await page.getByRole('button', { name: 'Jogar: Krusk Arcano', exact: true }).click()
  await tabs(page).waitFor({ timeout: 30_000 })

  j.begin('Conjurar Mísseis Mágicos (a partir da tela do jogo)', false)
  await j.tap(tabs(page).getByRole('tab', { name: 'Magia' }), 'aba Magia')
  await j.tap(page.getByRole('button', { name: 'Conjurar: Mísseis Mágicos' }), 'Conjurar: Mísseis Mágicos')
  await j.tap(dialog.getByRole('button', { name: /^Conjurar/ }).last(), 'Conjurar (na folha)')
  await page.getByText(/Mísseis Mágicos: gastou um espaço/).first().waitFor({ timeout: 5000 })
  j.note('gastou o espaço de 1º nível')
}

const browser = await launch()
const page = await openPage(browser)
const j = new Journey(page)
let error: unknown = null
try {
  await seed(page)
  await play(page, j)
} catch (caught) {
  error = caught
  process.exitCode = 1
  await dumpIfAsked(page)
} finally {
  console.log('\n## Na mesa (celular, a partir da tela do jogo)\n')
  if (error) console.log(`**PAROU:** ${error instanceof Error ? error.message.split('\n')[0] : String(error)}\n`)
  console.log('| Tarefa | Toques | Campos | Rolagens | O que aconteceu |\n|---|---|---|---|---|')
  for (const s of j.segments) console.log(`| ${cell(s.name)} | ${s.taps} | ${s.typed} | ${s.scrolls} | ${cell(s.steps.join(' → '))} |`)
  await browser.close()
}
