import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { PlayScreen } from '../PlayScreen'
import { useAppStore } from '../../../../core/stores/appStore'
import { useCharacterStore } from '../../stores/characterStore'
import { usePlayStore } from '../../stores/playStore'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { hpValue, openDraft, openKrusk, openMore, openPlayTab, resetPlay } from './openPlay'

beforeEach(resetPlay)
afterEach(() => cleanup())

const tabNames = () => screen.getAllByRole('tab').map(t => t.textContent)
const selectedTab = () => screen.getByRole('tab', { selected: true })
/** Uma bruxa de nível 1: conjura (o espaço de Pacto), então tem a aba Magia. */
const openWarlock = () => openDraft({ ...structuredClone(COMPLETE_DRAFT), name: 'Vesna', class: 'warlock' })

describe('PlayScreen — casca', () => {
  it('o nome no topo e as abas embaixo, pela frequência de uso; o jogo abre em Ações', () => {
    openKrusk()
    render(<PlayScreen />)
    expect(screen.getByRole('heading', { level: 1, name: 'Krusk' })).toBeInTheDocument()
    // O bárbaro não conjura: sem a aba Magia.
    expect(tabNames()).toEqual(['Ações', 'Testes', 'Estado', 'Regras'])
    expect(selectedTab()).toHaveTextContent('Ações')
    // No celular, a barra é horizontal e fica no pé, fora do conteúdo.
    const bar = screen.getByRole('tablist', { name: 'Seções da ficha' })
    expect(bar).toHaveAttribute('aria-orientation', 'horizontal')
    expect(screen.getByRole('main')).not.toContainElement(bar)
  })

  it('quem conjura tem a aba Magia, entre Testes e Estado', () => {
    openWarlock()
    render(<PlayScreen />)
    expect(tabNames()).toEqual(['Ações', 'Testes', 'Magia', 'Estado', 'Regras'])
  })

  it('reabrir o jogo volta à última aba aberta neste aparelho', () => {
    openKrusk()
    const { unmount } = render(<PlayScreen />)
    openPlayTab('Estado')
    expect(usePlayStore.getState().prefs.lastTab).toBe('status')
    unmount()
    render(<PlayScreen />)
    expect(selectedTab()).toHaveTextContent('Estado')
  })

  it('a última aba que a ficha não tem (a Magia, numa ficha que não conjura) abre em Ações', () => {
    openWarlock()
    const { unmount } = render(<PlayScreen />)
    openPlayTab('Magia')
    unmount()
    cleanup()
    resetPlay()
    usePlayStore.getState().setLastTab('magic')
    openKrusk()
    render(<PlayScreen />)
    expect(selectedTab()).toHaveTextContent('Ações')
  })

  it('o "←" sai do modo de jogo para a galeria', () => {
    openKrusk()
    render(<PlayScreen />)
    fireEvent.click(screen.getByRole('button', { name: 'Voltar aos personagens' }))
    expect(useCharacterStore.getState().view).toBe('gallery')
    expect(usePlayStore.getState().state).toBeNull()
    expect(useAppStore.getState().activeSystemId).toBeNull()
  })

  it('o "⋯" abre as configurações, com o "Usar os dados do app" desligado por padrão', () => {
    openKrusk()
    render(<PlayScreen />)
    expect(screen.queryByLabelText(/Usar os dados do app/)).toBeNull()
    const settings = openMore('Configurações do jogo')
    const toggle = within(settings).getByLabelText(/Usar os dados do app/)
    expect(toggle).not.toBeChecked()
    fireEvent.click(toggle)
    expect(usePlayStore.getState().prefs.appDice).toBe(true)
    // Fechada, o foco volta ao "⋯".
    fireEvent.click(within(settings).getByRole('button', { name: 'Fechar' }))
    expect(screen.getByRole('button', { name: 'Mais: notas e configurações' })).toHaveFocus()
  })

  it('o "⋯" abre as notas da sessão numa folha, sem trocar de aba', () => {
    openKrusk()
    render(<PlayScreen />)
    const notes = openMore('Notas da sessão')
    expect(within(notes).getByRole('textbox', { name: 'Anotações' })).toBeInTheDocument()
    expect(selectedTab()).toHaveTextContent('Ações')
  })
})

/**
 * Um dedo arrastado de `from` até `from + (dx, dy)` sobre `el`: toque, um movimento no meio do
 * caminho (é nele que o gesto escolhe o eixo) e soltar.
 */
function swipe(el: Element, dx: number, dy = 0, from = { x: 200, y: 400 }) {
  fireEvent.touchStart(el, { touches: [{ clientX: from.x, clientY: from.y }] })
  fireEvent.touchMove(el, { touches: [{ clientX: from.x + dx / 2, clientY: from.y + dy / 2 }] })
  fireEvent.touchEnd(el, { touches: [], changedTouches: [{ clientX: from.x + dx, clientY: from.y + dy }] })
}

describe('PlayScreen — deslizar entre as abas', () => {
  it('para a esquerda vai à aba seguinte e para a direita volta, com o foco na aba aberta', () => {
    openKrusk()
    render(<PlayScreen />)
    swipe(within(screen.getByRole('tabpanel')).getAllByRole('heading')[0], -120)
    expect(selectedTab()).toHaveTextContent('Testes')
    expect(screen.getByRole('tab', { name: 'Testes' })).toHaveFocus()
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'play-tab-checks')

    swipe(screen.getByRole('tabpanel'), 120)
    expect(selectedTab()).toHaveTextContent('Ações')
    expect(screen.getByRole('tab', { name: 'Ações' })).toHaveFocus()
  })

  it('começar num botão da aba também vale, e o toque não abre a receita', () => {
    openKrusk()
    render(<PlayScreen />)
    openPlayTab('Testes')
    swipe(screen.getByRole('button', { name: /^Atletismo/ }), -120)
    expect(selectedTab()).toHaveTextContent('Estado')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('deslizar na barra das abas também troca', () => {
    openKrusk()
    render(<PlayScreen />)
    swipe(screen.getByRole('tablist'), -120)
    expect(selectedTab()).toHaveTextContent('Testes')
  })

  it('nas pontas não dá a volta', () => {
    openKrusk()
    render(<PlayScreen />)
    swipe(screen.getByRole('tabpanel'), 120)
    expect(selectedTab()).toHaveTextContent('Ações')
    openPlayTab('Regras')
    swipe(screen.getByRole('tabpanel'), -120)
    expect(selectedTab()).toHaveTextContent('Regras')
  })

  it('curto demais, inclinado demais ou começado na vertical (rolagem) não troca', () => {
    openKrusk()
    render(<PlayScreen />)
    const panel = screen.getByRole('tabpanel')
    swipe(panel, -40)
    swipe(panel, -120, 90)
    // Começa descendo (a página rola) e só depois vai de lado: continua sendo rolagem.
    fireEvent.touchStart(panel, { touches: [{ clientX: 200, clientY: 400 }] })
    fireEvent.touchMove(panel, { touches: [{ clientX: 198, clientY: 380 }] })
    fireEvent.touchMove(panel, { touches: [{ clientX: 60, clientY: 375 }] })
    fireEvent.touchEnd(panel, { touches: [], changedTouches: [{ clientX: 40, clientY: 375 }] })
    expect(selectedTab()).toHaveTextContent('Ações')
  })

  it('dois dedos (pinça) e toque cancelado não trocam', () => {
    openKrusk()
    render(<PlayScreen />)
    const panel = screen.getByRole('tabpanel')
    fireEvent.touchStart(panel, { touches: [{ clientX: 200, clientY: 400 }, { clientX: 260, clientY: 420 }] })
    fireEvent.touchEnd(panel, { touches: [], changedTouches: [{ clientX: 60, clientY: 400 }] })
    fireEvent.touchStart(panel, { touches: [{ clientX: 200, clientY: 400 }] })
    fireEvent.touchMove(panel, { touches: [{ clientX: 150, clientY: 400 }, { clientX: 300, clientY: 400 }] })
    fireEvent.touchEnd(panel, { touches: [], changedTouches: [{ clientX: 60, clientY: 400 }] })
    fireEvent.touchStart(panel, { touches: [{ clientX: 200, clientY: 400 }] })
    fireEvent.touchCancel(panel, { touches: [] })
    fireEvent.touchEnd(panel, { touches: [], changedTouches: [{ clientX: 60, clientY: 400 }] })
    expect(selectedTab()).toHaveTextContent('Ações')
  })

  it('começar num campo de texto ou na folha das notas da sessão não troca de aba', () => {
    openKrusk()
    render(<PlayScreen />)
    openPlayTab('Estado')
    swipe(screen.getByRole('textbox', { name: 'Magia em que vai se concentrar' }), -120)
    expect(selectedTab()).toHaveTextContent('Estado')
    const notes = openMore('Notas da sessão')
    swipe(within(notes).getByRole('textbox', { name: 'Anotações' }), 120)
    expect(selectedTab()).toHaveTextContent('Estado')
  })

  it('com a regra aberta na aba Regras, deslizar na folha não troca de aba', () => {
    openKrusk()
    render(<PlayScreen />)
    openPlayTab('Regras')
    fireEvent.click(screen.getByRole('button', { name: /^Fúria/ }))
    swipe(within(screen.getByRole('dialog')).getByTestId('rule-sheet'), -120)
    expect(selectedTab()).toHaveTextContent('Regras')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    // O fundo escuro em volta da folha também é dela.
    swipe(screen.getByRole('dialog').parentElement!, -120)
    expect(selectedTab()).toHaveTextContent('Regras')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('fora da área de conteúdo (o topo) o gesto não troca de aba', () => {
    openKrusk()
    render(<PlayScreen />)
    swipe(screen.getByTestId('vitals-hp'), -120)
    swipe(screen.getByTestId('vitals-chips'), -120)
    expect(selectedTab()).toHaveTextContent('Ações')
  })

  it('na tela inteira o arrasto de lado nunca é "voltar página"', () => {
    openKrusk()
    const { unmount } = render(<PlayScreen />)
    // Quem rola (chips, lista do aviso) recomeça o touch-action: a página fica sem overscroll de lado.
    expect(document.documentElement).toHaveClass('overscroll-x-none')
    // touch-action se combina com o dos ancestrais: basta a raiz da tela declarar.
    const panY = (el: Element) => el.closest('.touch-pan-y.touch-pinch-zoom') !== null
    expect(panY(screen.getByRole('button', { name: 'Voltar aos personagens' }))).toBe(true)
    expect(panY(screen.getByTestId('vitals-hp'))).toBe(true)
    expect(panY(screen.getByTestId('vitals-chips'))).toBe(true)
    expect(panY(screen.getByRole('status'))).toBe(true)
    expect(panY(screen.getByRole('tabpanel'))).toBe(true)
    expect(panY(screen.getByRole('tablist'))).toBe(true)
    // As folhas também (a do PV, aberta pelo "−").
    fireEvent.click(screen.getByRole('button', { name: 'Registrar dano' }))
    expect(panY(screen.getByRole('dialog', { name: 'Pontos de vida' }))).toBe(true)
    // Fora do jogo (galeria, wizard), a página volta ao normal.
    unmount()
    expect(document.documentElement).not.toHaveClass('overscroll-x-none')
  })
})

describe('PlayScreen — o foco não fica atrás dos vitais fixos', () => {
  afterEach(() => vi.restoreAllMocks())

  it('o scroll-padding do <html> é a altura dos vitais, com a folga; fora do jogo, sai', () => {
    // Layout falso (o jsdom não tem): os vitais fixos medem 180 px.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const height = this.classList.contains('sticky') ? 180 : 0
      return { top: 0, bottom: height, height, left: 0, right: 0, width: 0, x: 0, y: 0, toJSON: () => ({}) } as DOMRect
    })
    openKrusk()
    const { unmount } = render(<PlayScreen />)
    expect(document.documentElement.style.scrollPaddingTop).toBe('188px')
    unmount()
    expect(document.documentElement.style.scrollPaddingTop).toBe('')
  })
})

describe('PlayScreen — teclado na barra de abas', () => {
  const tab = (name: string) => screen.getByRole('tab', { name })

  it('só a aba aberta entra no Tab', () => {
    openKrusk()
    render(<PlayScreen />)
    expect(tab('Ações')).toHaveAttribute('tabindex', '0')
    for (const name of ['Testes', 'Estado', 'Regras']) expect(tab(name)).toHaveAttribute('tabindex', '-1')
    fireEvent.click(tab('Regras'))
    expect(tab('Regras')).toHaveAttribute('tabindex', '0')
    expect(tab('Ações')).toHaveAttribute('tabindex', '-1')
  })

  it('as setas abrem a aba vizinha com o foco nela, dando a volta nas pontas', () => {
    openKrusk()
    render(<PlayScreen />)
    tab('Ações').focus()
    fireEvent.keyDown(tab('Ações'), { key: 'ArrowRight' })
    expect(selectedTab()).toHaveTextContent('Testes')
    expect(tab('Testes')).toHaveFocus()
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'play-tab-checks')

    fireEvent.keyDown(tab('Testes'), { key: 'ArrowLeft' })
    fireEvent.keyDown(tab('Ações'), { key: 'ArrowLeft' })
    expect(selectedTab()).toHaveTextContent('Regras')
    expect(tab('Regras')).toHaveFocus()
    fireEvent.keyDown(tab('Regras'), { key: 'ArrowRight' })
    expect(selectedTab()).toHaveTextContent('Ações')
    expect(tab('Ações')).toHaveFocus()
  })

  it('Home e End vão à primeira e à última aba; outras teclas não trocam', () => {
    openKrusk()
    render(<PlayScreen />)
    fireEvent.click(tab('Estado'))
    fireEvent.keyDown(tab('Estado'), { key: 'End' })
    expect(selectedTab()).toHaveTextContent('Regras')
    expect(tab('Regras')).toHaveFocus()
    fireEvent.keyDown(tab('Regras'), { key: 'Home' })
    expect(selectedTab()).toHaveTextContent('Ações')
    expect(tab('Ações')).toHaveFocus()
    // Para cima e para baixo são da rolagem da página, não da barra (que é horizontal).
    fireEvent.keyDown(tab('Ações'), { key: 'ArrowDown' })
    fireEvent.keyDown(tab('Ações'), { key: 'a' })
    expect(selectedTab()).toHaveTextContent('Ações')
  })
})

describe('PlayScreen — no computador', () => {
  afterEach(() => vi.unstubAllGlobals())

  /** A tela na largura do `md` (ou não), com o aviso de mudança que o navegador dá ao girar o tablet. */
  function screenWidth(wide: boolean) {
    const state = { wide }
    const listeners = new Set<() => void>()
    vi.stubGlobal('matchMedia', (query: string) => ({
      get matches() {
        return state.wide && query === '(min-width: 48rem)'
      },
      media: query,
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    }))
    return (next: boolean) => {
      state.wide = next
      act(() => listeners.forEach(listener => listener()))
    }
  }

  it('as abas ficam na lateral, antes da página na ordem do Tab, e andam pelas setas para cima e para baixo', () => {
    screenWidth(true)
    openKrusk()
    render(<PlayScreen />)
    const bar = screen.getByRole('tablist', { name: 'Seções da ficha' })
    expect(bar).toHaveAttribute('aria-orientation', 'vertical')
    expect(screen.getByRole('main')).toContainElement(bar)
    expect(bar.compareDocumentPosition(screen.getByRole('tabpanel')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    const actions = screen.getByRole('tab', { name: 'Ações' })
    actions.focus()
    fireEvent.keyDown(actions, { key: 'ArrowDown' })
    expect(selectedTab()).toHaveTextContent('Testes')
    expect(screen.getByRole('tab', { name: 'Testes' })).toHaveFocus()
  })

  it('girar o tablet leva as abas do pé à lateral e de volta, com a mesma aba aberta', () => {
    const resize = screenWidth(false)
    openKrusk()
    render(<PlayScreen />)
    openPlayTab('Estado')
    expect(screen.getByRole('tablist')).toHaveAttribute('aria-orientation', 'horizontal')
    resize(true)
    expect(screen.getByRole('tablist')).toHaveAttribute('aria-orientation', 'vertical')
    expect(selectedTab()).toHaveTextContent('Estado')
    resize(false)
    expect(screen.getByRole('tablist')).toHaveAttribute('aria-orientation', 'horizontal')
    expect(selectedTab()).toHaveTextContent('Estado')
  })
})

describe('PlayScreen — vitais e receita', () => {
  it('mostra PV, CA, deslocamento, iniciativa e Percepção passiva da ficha', () => {
    openKrusk()
    render(<PlayScreen />)
    const top = within(screen.getByRole('banner'))
    // Bárbaro 1 (d12) com CON 14: 12 + 2 = 14 PV.
    expect(hpValue()).toHaveTextContent('14')
    expect(screen.getByTestId('vitals-hp')).toHaveTextContent('/ 14')
    expect(top.getByRole('button', { name: /^Classe de Armadura \d+: de onde vem$/ })).toBeInTheDocument()
    expect(top.getByText('9 m')).toBeInTheDocument()
    expect(top.getByRole('button', { name: 'Iniciativa +2: ver o que rolar' })).toBeInTheDocument()
    expect(top.getByRole('button', { name: /^Percepção passiva \d+: de onde vem$/ })).toBeInTheDocument()
  })

  it('a iniciativa abre a receita; sem os dados do app, não há "Rolar"', () => {
    openKrusk()
    render(<PlayScreen />)
    fireEvent.click(screen.getByRole('button', { name: 'Iniciativa +2: ver o que rolar' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByTestId('recipe-formula')).toHaveTextContent('1d20 + 2')
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'De onde vem o +2' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Rolar' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('a folha recebe o foco, prende o Tab e devolve o foco a quem a abriu', () => {
    openKrusk()
    usePlayStore.getState().setAppDice(true)
    render(<PlayScreen />)
    const opener = screen.getByRole('button', { name: 'Iniciativa +2: ver o que rolar' })
    opener.focus()
    fireEvent.click(opener)
    const dialog = screen.getByRole('dialog')
    const close = within(dialog).getByRole('button', { name: 'Fechar' })
    const rollButton = within(dialog).getByRole('button', { name: 'Rolar' })
    expect(close).toHaveFocus()

    // Shift+Tab no primeiro vai ao último; Tab no último volta ao primeiro.
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(rollButton).toHaveFocus()
    fireEvent.keyDown(rollButton, { key: 'Tab' })
    expect(close).toHaveFocus()

    fireEvent.click(close)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('no Safari o toque não dá foco ao botão: a folha devolve o foco a quem foi tocado, não ao body', () => {
    openKrusk()
    render(<PlayScreen />)
    const opener = screen.getByRole('button', { name: 'Iniciativa +2: ver o que rolar' })
    // O toque do WebKit: o ponteiro desce e o clique vem, sem o botão receber o foco.
    expect(opener).not.toHaveFocus()
    fireEvent.pointerDown(opener)
    fireEvent.click(opener)
    expect(document.activeElement).not.toBe(opener)
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('com os dados do app, "Rolar" mostra o total e grava no histórico', () => {
    openKrusk()
    usePlayStore.getState().setAppDice(true)
    render(<PlayScreen />)
    fireEvent.click(screen.getByRole('button', { name: 'Iniciativa +2: ver o que rolar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Rolar' }))
    const rolls = usePlayStore.getState().state!.rolls
    expect(rolls).toHaveLength(1)
    expect(rolls[0].label).toBe('Iniciativa')
    expect(screen.getByTestId('roll-total')).toHaveTextContent(String(rolls[0].total))
  })
})
