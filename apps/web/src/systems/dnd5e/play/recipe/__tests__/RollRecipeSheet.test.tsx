import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, act, within } from '@testing-library/react'
import { PlayScreen } from '../../PlayScreen'
import { usePlayStore } from '../../../stores/playStore'
import { activateToggle, addCondition, setInspiration } from '@rpg/rules/systems/dnd5e/utils/playState'
import { getRollGuide } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { axeViolations } from '../../../../../test/axe'
import { RollRecipeSheet } from '../RollRecipeSheet'
import { openDraft, openKrusk, openPlayTab, resetPlay } from '../../__tests__/openPlay'

beforeEach(resetPlay)
afterEach(() => {
  cleanup()
  // O clipboard de mentira de cada teste: o jsdom não tem um.
  Reflect.deleteProperty(navigator, 'clipboard')
})

/** Abre a receita do Atletismo de Krusk (FOR +3, proficiente: 1d20 + 5) pela aba Testes. */
function openAthletics(): HTMLElement {
  render(<PlayScreen />)
  openPlayTab('Testes')
  fireEvent.click(screen.getByRole('button', { name: 'Atletismo proficiente 1d20 + 5' }))
  return screen.getByRole('dialog', { name: 'Atletismo' })
}

/**
 * O texto à vista na folha, fora das regiões vivas: a troca do modo também é anunciada (o
 * `ChangeAnnouncer` repete a frase, só para o leitor de tela).
 */
const shown = (dialog: HTMLElement, text: string) =>
  within(dialog).queryAllByText(text).filter(el => !el.closest('[aria-live]'))

const tableMode = (dialog: HTMLElement, name: string) =>
  within(within(dialog).getByRole('radiogroup', { name: 'Vantagem ou desvantagem da mesa' })).getByRole('radio', { name })

/** As parcelas do "de onde vem", na ordem, com o total no fim. */
const terms = (dialog: HTMLElement) => within(dialog).getAllByRole('term').map(dt => dt.textContent)

/** Um paladino 2 humano com o Auxílio Divino e a arma dada, com a magia ligada. */
function openDivineFavor(weapon: string): CharacterDraft {
  const paladin: CharacterDraft = {
    ...structuredClone(COMPLETE_DRAFT),
    race: 'human',
    class: 'paladin',
    level: 2,
    classChoices: structuredClone(EMPTY_DRAFT.classChoices),
    spellChoices: { cantrips: [], spells: ['divine-favor'] },
    equipment: { ...structuredClone(COMPLETE_DRAFT.equipment), purchasedItems: [{ itemId: weapon, quantity: 1, source: 'purchased' }] },
  }
  openDraft(paladin)
  usePlayStore.getState().run((st, sh) => activateToggle(st, sh, 'spell:divine-favor', { now: 1 }))
  return paladin
}

describe('RollRecipeSheet — o que rolar', () => {
  it('a fórmula vem primeiro; o aviso do modo só aparece quando ele não é o normal', () => {
    openKrusk()
    const dialog = openAthletics()
    expect(within(dialog).getByRole('heading', { name: 'O que rolar' })).toBeInTheDocument()
    expect(within(dialog).getByTestId('recipe-formula')).toHaveTextContent('1d20 + 5')
    expect(shown(dialog, 'Envenenado: desvantagem.')).toHaveLength(0)
    cleanup()

    resetPlay()
    openKrusk()
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'poisoned'))
    const poisoned = openAthletics()
    expect(shown(poisoned, 'Envenenado: desvantagem.')[0].parentElement).toHaveTextContent('Envenenado: desvantagem. Role 2d20 e use o menor.')
    // O número não muda: o modo muda o jeito de rolar.
    expect(within(poisoned).getByTestId('recipe-formula')).toHaveTextContent('1d20 + 5')
  })
})

describe('RollRecipeSheet — usar a Inspiração', () => {
  it('sem Inspiração, não há o botão', () => {
    openKrusk()
    const dialog = openAthletics()
    expect(within(dialog).queryByRole('button', { name: /Usar inspiração/ })).toBeNull()
  })

  it('gastar dá vantagem na folha, apaga a estrela e pode ser devolvido', () => {
    openKrusk()
    usePlayStore.getState().run(st => setInspiration(st, true))
    const dialog = openAthletics()
    fireEvent.click(within(dialog).getByRole('button', { name: /Usar inspiração/ }))
    expect(usePlayStore.getState().state!.inspiration).toBe(false)
    expect(shown(dialog, 'Inspiração: vantagem.')[0].parentElement).toHaveTextContent('Inspiração: vantagem. Role 2d20 e use o maior.')
    expect(within(dialog).getByText('Inspiração gasta: role com vantagem (pág. 127).')).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: /Usar inspiração/ })).toBeNull()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Devolver a inspiração' }))
    expect(usePlayStore.getState().state!.inspiration).toBe(true)
    expect(shown(dialog, 'Inspiração: vantagem.')).toHaveLength(0)
    expect(within(dialog).getByRole('button', { name: /Usar inspiração/ })).toBeInTheDocument()
  })

  it('com desvantagem, gastar anula e a folha diz que é um d20 só', () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'poisoned'))
    usePlayStore.getState().run(st => setInspiration(st, true))
    const dialog = openAthletics()
    expect(shown(dialog, 'Envenenado: desvantagem.')).toHaveLength(1)
    fireEvent.click(within(dialog).getByRole('button', { name: /Usar inspiração/ }))
    expect(shown(dialog, 'Envenenado: desvantagem.')).toHaveLength(0)
    expect(shown(dialog, 'Vantagem (Inspiração) e desvantagem (Envenenado) se anulam: role um d20 só.')).toHaveLength(1)
  })

  it('com os dados do app, o "Rolar" depois do gasto rola dois d20', () => {
    usePlayStore.getState().setAppDice(true)
    openKrusk()
    usePlayStore.getState().run(st => setInspiration(st, true))
    const dialog = openAthletics()
    fireEvent.click(within(dialog).getByRole('button', { name: /Usar inspiração/ }))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Rolar' }))
    const record = usePlayStore.getState().state!.rolls.at(-1)!
    expect(record.terms.flatMap(t => t.dice)).toHaveLength(2)
  })

  it('"Usar" e "Devolver" trocam de lugar, e o foco passa de um ao outro', () => {
    openKrusk()
    usePlayStore.getState().run(st => setInspiration(st, true))
    const dialog = openAthletics()
    const use = within(dialog).getByRole('button', { name: /Usar inspiração/ })
    use.focus()
    fireEvent.click(use)
    expect(within(dialog).getByRole('button', { name: 'Devolver a inspiração' })).toHaveFocus()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Devolver a inspiração' }))
    expect(usePlayStore.getState().state!.inspiration).toBe(true)
    expect(within(dialog).getByRole('button', { name: /Usar inspiração/ })).toHaveFocus()
  })

  it('depois de outra ação, o "devolver" some (o desfazer geral continua valendo)', () => {
    openKrusk()
    usePlayStore.getState().run(st => setInspiration(st, true))
    const dialog = openAthletics()
    fireEvent.click(within(dialog).getByRole('button', { name: /Usar inspiração/ }))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Devolver a inspiração' }))
    fireEvent.click(within(dialog).getByRole('button', { name: /Usar inspiração/ }))
    act(() => { usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'prone')) })
    expect(within(dialog).queryByRole('button', { name: 'Devolver a inspiração' })).toBeNull()
  })
})

describe('RollRecipeSheet — Normal / Vantagem / Desvantagem da mesa', () => {
  it('abre em Normal; Vantagem muda o modo e o motivo, não o número', () => {
    openKrusk()
    const dialog = openAthletics()
    expect(tableMode(dialog, 'Normal')).toHaveAttribute('aria-checked', 'true')
    expect(shown(dialog, 'Circunstância da mesa: vantagem.')).toHaveLength(0)
    fireEvent.click(tableMode(dialog, 'Vantagem'))
    expect(tableMode(dialog, 'Vantagem')).toHaveAttribute('aria-checked', 'true')
    expect(tableMode(dialog, 'Normal')).toHaveAttribute('aria-checked', 'false')
    expect(shown(dialog, 'Circunstância da mesa: vantagem.')[0].parentElement).toHaveTextContent('Circunstância da mesa: vantagem. Role 2d20 e use o maior.')
    expect(within(dialog).getByTestId('recipe-formula')).toHaveTextContent('1d20 + 5')
    fireEvent.click(tableMode(dialog, 'Normal'))
    expect(shown(dialog, 'Circunstância da mesa: vantagem.')).toHaveLength(0)
  })

  it('a troca do modo é anunciada numa região que já existia; abrir não anuncia nada', () => {
    openKrusk()
    const dialog = openAthletics()
    const regions = [...dialog.querySelectorAll('[aria-live]')]
    expect(regions.map(r => r.textContent)).toEqual(regions.map(() => ''))
    fireEvent.click(tableMode(dialog, 'Desvantagem'))
    expect(regions.map(r => r.textContent)).toContain('Circunstância da mesa: desvantagem. Role 2d20 e use o menor.')
    fireEvent.click(tableMode(dialog, 'Normal'))
    expect(regions.map(r => r.textContent)).toContain('Sem vantagem nem desvantagem: role um d20.')
  })

  it('com Envenenado, a vantagem da mesa anula a desvantagem (pág. 175)', () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'poisoned'))
    const dialog = openAthletics()
    expect(shown(dialog, 'Envenenado: desvantagem.')).toHaveLength(1)
    fireEvent.click(tableMode(dialog, 'Vantagem'))
    expect(shown(dialog, 'Envenenado: desvantagem.')).toHaveLength(0)
    expect(shown(dialog, 'Vantagem (Circunstância da mesa) e desvantagem (Envenenado) se anulam: role um d20 só.')).toHaveLength(1)
    expect(within(dialog).getByText('Vantagem da mesa: anula a desvantagem: role um d20 só (pág. 175).')).toBeInTheDocument()
  })

  it('com os dados do app, "Rolar" usa o modo que resultou; trocar a escolha tira o resultado antigo', () => {
    usePlayStore.getState().setAppDice(true)
    openKrusk()
    const dialog = openAthletics()
    fireEvent.click(tableMode(dialog, 'Desvantagem'))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Rolar' }))
    const record = usePlayStore.getState().state!.rolls.at(-1)!
    expect(record.notation).toBe('2d20kl1+5')
    expect(record.terms.flatMap(t => t.dice)).toHaveLength(2)
    expect(within(dialog).getByTestId('roll-total')).toBeInTheDocument()
    fireEvent.click(tableMode(dialog, 'Normal'))
    expect(within(dialog).queryByTestId('roll-total')).toBeNull()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Rolar' }))
    expect(usePlayStore.getState().state!.rolls.at(-1)!.notation).toBe('1d20+5')
  })

  it('a escolha vale só para a folha aberta: reabrir volta ao Normal, e o estado de jogo não muda', () => {
    openKrusk()
    const dialog = openAthletics()
    const before = usePlayStore.getState().state
    fireEvent.click(tableMode(dialog, 'Vantagem'))
    expect(usePlayStore.getState().state).toBe(before)
    expect(usePlayStore.getState().undoStack).toHaveLength(0)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Fechar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Atletismo proficiente 1d20 + 5' }))
    const again = screen.getByRole('dialog', { name: 'Atletismo' })
    expect(tableMode(again, 'Normal')).toHaveAttribute('aria-checked', 'true')
    expect(shown(again, 'Circunstância da mesa: vantagem.')).toHaveLength(0)
  })

  it('jogada que não é d20 (dano) não tem o seletor nem o "Atacar"', () => {
    openKrusk()
    render(<PlayScreen />)
    openPlayTab('Ações')
    // O dano do ataque se abre pela receita dele.
    fireEvent.click(screen.getByRole('button', { name: /^Golpe desarmado / }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Dano: / }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).queryByRole('radiogroup')).toBeNull()
    expect(within(dialog).queryByRole('heading', { name: 'Vantagem e desvantagem' })).toBeNull()
    expect(within(dialog).queryByRole('heading', { name: 'Neste turno' })).toBeNull()
  })
})

describe('RollRecipeSheet — resultado dos dados do app', () => {
  it('o resultado nasce dentro de uma região viva que já existia antes de rolar, e a folha não é status', () => {
    usePlayStore.getState().setAppDice(true)
    openKrusk()
    const dialog = openAthletics()
    const before = [...dialog.querySelectorAll('[aria-live]')]
    expect(before.map(r => r.textContent)).toEqual(before.map(() => ''))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Rolar' }))
    expect(before).toContain(within(dialog).getByTestId('roll-total').closest('[aria-live]'))
    // O status da tela é o aviso do pé, atrás da folha.
    expect(within(dialog).queryByRole('status')).toBeNull()
  })

  it('"Copiar resultado" leva o rótulo, a fórmula com o modo da mesa e as faces', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    usePlayStore.getState().setAppDice(true)
    openKrusk()
    const dialog = openAthletics()
    fireEvent.click(tableMode(dialog, 'Vantagem'))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Rolar' }))
    const record = usePlayStore.getState().state!.rolls.at(-1)!
    const [a, b] = record.terms[0].dice
    const faces = [a, b].map(d => (d.kept ? String(d.value) : `${d.value} descartado`)).join(', ')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Copiar resultado' }))
    expect(writeText).toHaveBeenCalledWith(`Atletismo: ${record.total} (1d20 + 5, com vantagem; dados: ${faces})`)
    expect(await within(dialog).findByText('Copiado.')).toBeInTheDocument()
  })
})

describe('RollRecipeSheet — o resultado à vista', () => {
  const scrollIntoView = vi.fn()
  beforeEach(() => {
    scrollIntoView.mockClear()
    Element.prototype.scrollIntoView = scrollIntoView
  })
  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
    Reflect.deleteProperty(window, 'matchMedia')
  })

  it('cada rolagem leva a folha até o fim dela (o resultado e o dano), e abrir não rola', () => {
    usePlayStore.getState().setAppDice(true)
    openKrusk()
    render(<PlayScreen />)
    openPlayTab('Ações')
    fireEvent.click(screen.getByRole('button', { name: /^Golpe desarmado / }))
    expect(scrollIntoView).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Rolar' }))
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', behavior: 'smooth' })
    // A folha rola até o último elemento dela: depois do resultado e do dano (quando não errou).
    expect(scrollIntoView.mock.contexts[0]).toBe([...screen.getByRole('dialog').querySelectorAll('*')].at(-1))

    fireEvent.click(screen.getByRole('button', { name: 'Rolar' }))
    expect(scrollIntoView).toHaveBeenCalledTimes(2)
  })

  it('com prefers-reduced-motion, a folha pula sem animar', () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({ matches: query === '(prefers-reduced-motion: reduce)' }),
    })
    usePlayStore.getState().setAppDice(true)
    openKrusk()
    const dialog = openAthletics()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Rolar' }))
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', behavior: 'auto' })
  })
})

describe('RollRecipeSheet — o "de onde vem", um passo da mesma folha', () => {
  it('abre como passo por cima do que rolar: o título muda e recebe o foco; o "←" volta ao botão que o abriu', () => {
    openKrusk()
    const dialog = openAthletics()
    const source = within(dialog).getByRole('button', { name: 'De onde vem o +5' })
    source.focus()
    fireEvent.click(source)
    expect(screen.getAllByRole('dialog')).toEqual([dialog])
    expect(dialog).toHaveAccessibleName('De onde vem')
    expect(within(dialog).getByRole('heading', { name: 'De onde vem' })).toHaveFocus()
    expect(terms(dialog)).toEqual(['Dado', 'Força', 'Proficiência', 'Total'])
    // O que rolar fica montado embaixo, escondido: a mesa e o crítico continuam lá na volta.
    expect(within(dialog).getByTestId('recipe-formula')).not.toBeVisible()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Voltar ao que rolar' }))
    expect(dialog).toHaveAccessibleName('Atletismo')
    expect(within(dialog).getByRole('button', { name: 'De onde vem o +5' })).toHaveFocus()
    expect(within(dialog).queryByRole('button', { name: 'Voltar ao que rolar' })).toBeNull()
  })

  it('o modo não entra na conta: a nota diz que ele muda o jeito de rolar', () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'poisoned'))
    const dialog = openAthletics()
    fireEvent.click(within(dialog).getByRole('button', { name: 'De onde vem o +5' }))
    expect(within(dialog).getByText('Envenenado não muda o número: muda o jeito de rolar (desvantagem).')).toBeInTheDocument()
  })

  it('a circunstância da mesa entra na nota e continua marcada ao voltar', () => {
    openKrusk()
    const dialog = openAthletics()
    fireEvent.click(tableMode(dialog, 'Vantagem'))
    fireEvent.click(within(dialog).getByRole('button', { name: 'De onde vem o +5' }))
    expect(within(dialog).getByText('Circunstância da mesa não muda o número: muda o jeito de rolar (vantagem).')).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Voltar ao que rolar' }))
    expect(tableMode(dialog, 'Vantagem')).toHaveAttribute('aria-checked', 'true')
  })
})

describe('RollRecipeSheet — os dados a mais dos efeitos ligados', () => {
  it('a Bênção: a fórmula leva o 1d4, e o "de onde vem" diz de quem é', () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => activateToggle(st, sh, 'spell:bless', { now: 1 }))
    render(<PlayScreen />)
    openPlayTab('Testes')
    fireEvent.click(screen.getByRole('button', { name: /^TR de Força proficiente 1d20 \+ \d+ \+ 1d4$/ }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByTestId('recipe-formula').textContent).toMatch(/^1d20 \+ \d+ \+ 1d4$/)
    fireEvent.click(within(dialog).getByRole('button', { name: /^De onde vem o \+\d+$/ }))
    const blessRow = within(dialog).getByText('Bênção', { selector: 'dt' }).closest('div')!
    expect(within(blessRow).getByText('+1d4')).toBeInTheDocument()
  })

  it('no crítico, o dado a mais dobra; desmarcado, volta a 1d4 e o "Rolar" segue a conta', () => {
    usePlayStore.getState().setAppDice(true)
    const paladin = openDivineFavor('longsword')
    const damage = getRollGuide(paladin, usePlayStore.getState().state!).attacks[0].damage!
    render(<RollRecipeSheet entry={damage} appDice crit onClose={() => {}} />)
    expect(screen.getByTestId('recipe-formula').textContent).toMatch(/^2d8 \+ \d cortante \+ 2d4 radiante$/)
    fireEvent.click(screen.getByRole('button', { name: /^De onde vem o \+\d$/ }))
    const row = screen.getByText('Auxílio Divino', { selector: 'dt' }).closest('div')!
    expect(within(row).getByText('+2d4 radiante')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao que rolar' }))

    const box = screen.getByRole('checkbox', { name: 'Dobrar 1d4 radiante (Auxílio Divino)' })
    expect(box).toBeChecked()
    fireEvent.click(box)
    expect(box).not.toBeChecked()
    expect(screen.getByTestId('recipe-formula').textContent).toMatch(/^2d8 \+ \d cortante \+ 1d4 radiante$/)
    fireEvent.click(screen.getByRole('button', { name: 'Rolar' }))
    const last = usePlayStore.getState().state!.rolls.at(-1)!
    expect(last.terms.map(t => `${t.term.count}d${t.term.sides}`)).toEqual(['2d8', '1d4'])
  })

  it('"Não foi crítico" volta ao dano normal, e o foco vai à fórmula', () => {
    const paladin = openDivineFavor('longsword')
    const damage = getRollGuide(paladin, usePlayStore.getState().state!).attacks[0].damage!
    render(<RollRecipeSheet entry={damage} appDice={false} crit onClose={() => {}} />)
    const leave = screen.getByRole('button', { name: 'Não foi crítico' })
    leave.focus()
    fireEvent.click(leave)
    expect(screen.getByTestId('recipe-formula').textContent).toMatch(/^1d8 \+ \d cortante \+ 1d4 radiante$/)
    expect(screen.getByTestId('recipe-formula')).toHaveFocus()
    expect(screen.queryByRole('checkbox')).toBeNull()
  })

  // A Rede acerta sem causar dano (pág. 150); com o Auxílio Divino, o acerto causa o 1d4 radiante
  // (decisão de 2026-10-30): sem parcela de modificador, o "de onde vem" diz de quem é o dado.
  it('a Rede com o Auxílio Divino: o dano é o 1d4 radiante, com a origem no "de onde vem", e rola só ele', () => {
    usePlayStore.getState().setAppDice(true)
    const paladin = openDivineFavor('net')
    const damage = getRollGuide(paladin, usePlayStore.getState().state!).attacks.find(a => a.key === 'net')!.damage!
    render(<RollRecipeSheet entry={damage} appDice onClose={() => {}} />)
    expect(screen.getByTestId('recipe-formula')).toHaveTextContent('1d4 radiante')
    fireEvent.click(screen.getByRole('button', { name: 'De onde vem' }))
    const row = screen.getByText('Auxílio Divino', { selector: 'dt' }).closest('div')!
    expect(within(row).getByText('+1d4 radiante')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao que rolar' }))
    // A receita de dano não marca o turno: o "Atacar" é só do ataque.
    expect(screen.queryByRole('button', { name: 'Atacar' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Rolar' }))
    const last = usePlayStore.getState().state!.rolls.at(-1)!
    expect(last.terms.map(t => `${t.term.count}d${t.term.sides}`)).toEqual(['1d4'])
  })
})

describe('RollRecipeSheet — acessibilidade', () => {
  it('sem violações do axe: a receita com o modo, a Inspiração e o resultado, e o "de onde vem"', async () => {
    usePlayStore.getState().setAppDice(true)
    openKrusk()
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'poisoned'))
    usePlayStore.getState().run(st => setInspiration(st, true))
    const dialog = openAthletics()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Rolar' }))
    expect(await axeViolations(dialog)).toEqual([])
    fireEvent.click(within(dialog).getByRole('button', { name: 'De onde vem o +5' }))
    expect(await axeViolations(dialog)).toEqual([])
  })

  it('sem violações do axe: o dano no crítico, com os dados a mais para desmarcar', async () => {
    const paladin = openDivineFavor('longsword')
    const damage = getRollGuide(paladin, usePlayStore.getState().state!).attacks[0].damage!
    render(<RollRecipeSheet entry={damage} appDice crit onClose={() => {}} />)
    expect(await axeViolations(screen.getByRole('dialog'))).toEqual([])
  })
})
