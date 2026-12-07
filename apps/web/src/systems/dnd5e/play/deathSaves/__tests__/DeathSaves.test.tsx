import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'
import { PlayScreen } from '../../PlayScreen'
import { TOAST_GAP } from '../deathSaveScroll'
import { usePlayStore } from '../../../stores/playStore'
import { activateToggle, applyDamage, stabilize, startConcentration } from '@rpg/rules/systems/dnd5e/utils/playState'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { axeViolations } from '../../../../../test/axe'
import { hpValue, liveRegions, openDraft, openHpSheet, openKrusk, resetPlay } from '../../__tests__/openPlay'

beforeEach(resetPlay)
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/** O "Rolar" dos dados do app, com o nome que diz o quê. */
const ROLL = 'Rolar o teste contra a morte'
const DYING_TITLE = 'Morrendo: testes contra a morte'

/** Krusk cai a 0 PV, morrendo. */
function dropToZero() {
  usePlayStore.getState().run((st, sh) => applyDamage(st, sh, { amount: 14 }))
}

function registerNatural(value: string) {
  fireEvent.change(screen.getByLabelText(/d20 que você tirou/), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: 'Registrar' }))
}

/** Os testes contra a morte, montados pela casca no começo do conteúdo. */
const deathSaves = () => document.getElementById('play-death-saves')!

describe('DeathSaves', () => {
  it('consciente não mostra os testes contra a morte', () => {
    openKrusk()
    render(<PlayScreen />)
    expect(screen.queryByText(/testes contra a morte/)).toBeNull()
  })

  it('a 0 PV: registra sucesso e fracasso pelo d20 natural', () => {
    openKrusk()
    dropToZero()
    render(<PlayScreen />)
    expect(screen.getByRole('heading', { level: 2, name: DYING_TITLE })).toBeInTheDocument()
    registerNatural('12')
    expect(screen.getByRole('img', { name: 'Sucessos: 1 de 3' })).toBeInTheDocument()
    registerNatural('1')
    expect(screen.getByRole('img', { name: 'Fracassos: 2 de 3' })).toBeInTheDocument()
  })

  it('valor fora de 1–20 não registra', () => {
    openKrusk()
    dropToZero()
    render(<PlayScreen />)
    expect(screen.queryByText(/Digite o d20 que saiu/)).toBeNull()
    const regions = liveRegions()
    const field = screen.getByLabelText(/d20 que você tirou/)
    fireEvent.change(field, { target: { value: '21' } })
    const register = screen.getByRole('button', { name: 'Registrar' })
    expect(register).toHaveAttribute('aria-disabled', 'true')
    // Apagado, o envio não faz nada: nem a validação do navegador, que levaria o foco ao campo.
    const invalid = vi.fn()
    field.addEventListener('invalid', invalid)
    fireEvent.click(register)
    expect(invalid).not.toHaveBeenCalled()
    expect(usePlayStore.getState().state?.deathSaves).toEqual({ successes: 0, failures: 0 })
    // O campo fica inválido e diz por quê, numa região viva que já existia antes do aviso.
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(field).toHaveAccessibleDescription('Digite o d20 que saiu (1 a 20); o app soma o resto.')
    const hint = screen.getByText('Digite o d20 que saiu (1 a 20); o app soma o resto.')
    expect(regions.some(r => r.contains(hint))).toBe(true)
  })

  it('"Estabilizar" para os testes contra a morte', () => {
    openKrusk()
    dropToZero()
    render(<PlayScreen />)
    const button = screen.getByRole('button', { name: 'Estabilizar' })
    // Quando usar: a ajuda embaixo do botão o descreve.
    expect(button).toHaveAccessibleDescription(/^Use quando alguém te estabilizar: .*Medicina\) CD 10.*\(pág\. 199\)\.$/)
    fireEvent.click(button)
    expect(usePlayStore.getState().state?.lifeState).toBe('stable')
    expect(screen.getByText('Estável, com 0 PV')).toBeInTheDocument()
  })

  it('estável: ensina o 1 PV depois de 1d4 horas e o registra com um toque', () => {
    openKrusk()
    dropToZero()
    usePlayStore.getState().run(st => stabilize(st))
    render(<PlayScreen />)
    expect(screen.getByText('Se ninguém te curar, recupera 1 PV depois de 1d4 horas (pág. 200).')).toBeInTheDocument()
    // Dados do app desligados: nada de rolar.
    expect(screen.queryByRole('button', { name: 'Rolar 1d4' })).toBeNull()
    const regain = screen.getByRole('button', { name: 'Passou o tempo: recuperei 1 PV' })
    expect(regain).toHaveAccessibleDescription('Se ninguém te curar, recupera 1 PV depois de 1d4 horas (pág. 200).')
    fireEvent.click(regain)
    expect(usePlayStore.getState().state?.lifeState).toBe('conscious')
    expect(hpValue()).toHaveTextContent('1')
  })

  it('estável, com os dados do app: rola o 1d4 de horas para o histórico', () => {
    openKrusk()
    usePlayStore.getState().setAppDice(true)
    dropToZero()
    usePlayStore.getState().run(st => stabilize(st))
    render(<PlayScreen />)
    const regions = liveRegions()
    fireEvent.click(screen.getByRole('button', { name: 'Rolar 1d4' }))
    expect(regions.some(r => r.contains(screen.getByText(/^Recupera 1 PV em [1-4] horas?\.$/)))).toBe(true)
    const st = usePlayStore.getState().state!
    expect(st.rolls.at(-1)?.label).toBe('Estável: horas até recuperar 1 PV')
    expect(st.lifeState).toBe('stable')
  })

  it('três fracassos: morto, e "Fui revivido" volta com 1 PV', () => {
    openKrusk()
    dropToZero()
    render(<PlayScreen />)
    registerNatural('1')
    registerNatural('5')
    expect(usePlayStore.getState().state?.lifeState).toBe('dead')
    expect(screen.queryByRole('button', { name: 'Registrar dano' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Fui revivido' }))
    expect(usePlayStore.getState().state?.lifeState).toBe('conscious')
    expect(hpValue()).toHaveTextContent('1')
  })

  it('com os dados do app, "Rolar" preenche o d20 e o teste vai para o histórico', () => {
    openKrusk()
    usePlayStore.getState().setAppDice(true)
    dropToZero()
    render(<PlayScreen />)
    fireEvent.click(screen.getByRole('button', { name: ROLL }))
    const input = screen.getByLabelText(/d20 que você tirou/) as HTMLInputElement
    expect(Number(input.value)).toBeGreaterThanOrEqual(1)
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }))
    const st = usePlayStore.getState().state!
    expect(st.rolls).toHaveLength(1)
    expect(st.rolls[0].label).toBe('Teste contra a morte')
  })

  it('Sortudo: a nota aparece e, com 1 natural dos dados do app, oferece jogar de novo antes de registrar', () => {
    const halfling = structuredClone(COMPLETE_DRAFT)
    halfling.race = 'halfling'
    halfling.subrace = 'lightfoot-halfling'
    openDraft(halfling)
    usePlayStore.getState().setAppDice(true)
    usePlayStore.getState().run((st, sh) => applyDamage(st, sh, { amount: sh.maxHp }))
    render(<PlayScreen />)
    expect(screen.getByText(/Sortudo: tirou 1 natural no d20\?/)).toBeInTheDocument()

    forceD20(1)
    fireEvent.click(screen.getByRole('button', { name: ROLL }))
    forceD20(15)
    fireEvent.click(screen.getByRole('button', { name: 'Rolar de novo (Sortudo)' }))
    expect((screen.getByLabelText(/d20 que você tirou/) as HTMLInputElement).value).toBe('15')
    // O novo resultado vale: sem terceira chance.
    expect(screen.queryByRole('button', { name: 'Rolar de novo (Sortudo)' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }))
    const st = usePlayStore.getState().state!
    expect(st.deathSaves).toEqual({ successes: 1, failures: 0 })
    expect(st.rolls.map(r => r.label)).toEqual(['Teste contra a morte', 'Teste contra a morte — de novo (Sortudo)'])
  })

  it('sem Sortudo, o 1 natural dos dados do app não oferece jogar de novo', () => {
    openKrusk()
    usePlayStore.getState().setAppDice(true)
    dropToZero()
    render(<PlayScreen />)
    forceD20(1)
    fireEvent.click(screen.getByRole('button', { name: ROLL }))
    expect(screen.queryByRole('button', { name: /Rolar de novo/ })).toBeNull()
  })
})

// O PV sempre alcançável, inclusive a 0 PV (pesquisa, J7): o "−" e o "+" do topo continuam até a
// morte, e o painel diz o que eles fazem ali.
describe('DeathSaves — o dano e a cura a 0 PV', () => {
  it.each([
    ['morrendo', () => {}],
    ['estável', () => { usePlayStore.getState().run(st => stabilize(st)) }],
  ])('%s: o "+" continua no topo, a cura acorda, os testes saem e o foco volta ao "+"', (_, setup) => {
    openKrusk()
    dropToZero()
    setup()
    render(<PlayScreen />)
    expect(deathSaves()).toHaveTextContent(/no − e no \+ do PV, no topo/)
    expect(screen.getByRole('button', { name: 'Registrar dano' })).toBeInTheDocument()
    const plus = screen.getByRole('button', { name: 'Registrar cura' })
    openHpSheet('heal')
    fireEvent.change(screen.getByLabelText('Quanto de cura'), { target: { value: '3' } })
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(usePlayStore.getState().state?.lifeState).toBe('conscious')
    expect(hpValue()).toHaveTextContent('3')
    expect(document.getElementById('play-death-saves')).toBeNull()
    expect(plus).toHaveFocus()
  })

  it('morrendo, a nota diz o que o dano e a cura fazem ali (pág. 199)', () => {
    openKrusk()
    dropToZero()
    render(<PlayScreen />)
    expect(screen.getByText('Dano a 0 PV conta um fracasso (o crítico, dois), e qualquer cura te acorda: registre no − e no + do PV, no topo (pág. 199).')).toBeInTheDocument()
  })
})

// Controle que some (ou se desabilita) com a própria ação não larga o foco no body: estável e morto
// trocam o painel (o foco vai ao título dele), e acordar o tira da tela (o foco vai ao painel de PV).
describe('DeathSaves — o foco depois de cada botão', () => {
  function registerFocused(value: string) {
    fireEvent.change(screen.getByLabelText(/d20 que você tirou/), { target: { value } })
    const register = screen.getByRole('button', { name: 'Registrar' })
    register.focus()
    fireEvent.click(register)
    return register
  }

  it('"Registrar" ainda morrendo: o campo esvazia e o foco fica no botão, apagado', () => {
    openKrusk()
    dropToZero()
    render(<PlayScreen />)
    const register = registerFocused('12')
    expect(usePlayStore.getState().state?.deathSaves.successes).toBe(1)
    expect(register).not.toBeDisabled()
    expect(register).toHaveAttribute('aria-disabled', 'true')
    expect(register).toHaveFocus()
  })

  it('o 3º sucesso e o "Estabilizar" levam ao título "Estável"; o 3º fracasso, ao "Morto"', () => {
    openKrusk()
    dropToZero()
    render(<PlayScreen />)
    registerFocused('12')
    registerFocused('12')
    registerFocused('12')
    expect(usePlayStore.getState().state?.lifeState).toBe('stable')
    const stable = screen.getByRole('heading', { name: 'Estável, com 0 PV' })
    expect(stable).toHaveAttribute('tabindex', '-1')
    expect(stable).toHaveFocus()

    cleanup()
    resetPlay()
    openKrusk()
    dropToZero()
    render(<PlayScreen />)
    const stabilizeButton = screen.getByRole('button', { name: 'Estabilizar' })
    stabilizeButton.focus()
    fireEvent.click(stabilizeButton)
    expect(screen.getByRole('heading', { name: 'Estável, com 0 PV' })).toHaveFocus()

    cleanup()
    resetPlay()
    openKrusk()
    dropToZero()
    render(<PlayScreen />)
    registerFocused('1')
    registerFocused('5')
    expect(usePlayStore.getState().state?.lifeState).toBe('dead')
    // O título do painel, não o "Morto" dos vitais.
    expect(screen.getByRole('heading', { name: 'Morto' })).toHaveFocus()
  })

  it('o 20 natural, "recuperei 1 PV" e "Fui revivido" tiram os testes da tela: o foco vai ao "−" do PV', () => {
    openKrusk()
    dropToZero()
    render(<PlayScreen />)
    registerFocused('20')
    expect(usePlayStore.getState().state?.lifeState).toBe('conscious')
    expect(screen.getByRole('button', { name: 'Registrar dano' })).toHaveFocus()

    cleanup()
    resetPlay()
    openKrusk()
    dropToZero()
    usePlayStore.getState().run(st => stabilize(st))
    render(<PlayScreen />)
    const regain = screen.getByRole('button', { name: 'Passou o tempo: recuperei 1 PV' })
    regain.focus()
    fireEvent.click(regain)
    expect(screen.getByRole('button', { name: 'Registrar dano' })).toHaveFocus()

    cleanup()
    resetPlay()
    openKrusk()
    dropToZero()
    render(<PlayScreen />)
    registerFocused('1')
    registerFocused('5')
    const revive = screen.getByRole('button', { name: 'Fui revivido' })
    revive.focus()
    fireEvent.click(revive)
    expect(usePlayStore.getState().state?.lifeState).toBe('conscious')
    expect(screen.getByRole('button', { name: 'Registrar dano' })).toHaveFocus()
  })

  it('"Rolar de novo (Sortudo)" some, e o foco vai ao "Registrar"', () => {
    const halfling = structuredClone(COMPLETE_DRAFT)
    halfling.race = 'halfling'
    halfling.subrace = 'lightfoot-halfling'
    openDraft(halfling)
    usePlayStore.getState().setAppDice(true)
    usePlayStore.getState().run((st, sh) => applyDamage(st, sh, { amount: sh.maxHp }))
    render(<PlayScreen />)
    forceD20(1)
    fireEvent.click(screen.getByRole('button', { name: ROLL }))
    forceD20(15)
    const luck = screen.getByRole('button', { name: 'Rolar de novo (Sortudo)' })
    luck.focus()
    fireEvent.click(luck)
    expect(screen.queryByRole('button', { name: 'Rolar de novo (Sortudo)' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Registrar' })).toHaveFocus()
  })
})

describe('DeathSaves — a queda rola o d20 para cima do aviso', () => {
  // Layout falso (o jsdom não tem): o aviso do pé cresce 150 px por linha; o cartão do teste e o
  // formulário do d20 ficam em posições fixas, numa tela de 768 px.
  const PANEL = { top: 900, height: 300 }
  const FORM = { top: 1080, height: 40 }
  const LINE_HEIGHT = 150
  const rect = ({ top, height }: { top: number; height: number }) =>
    ({ top, bottom: top + height, height, left: 0, right: 0, width: 0, x: 0, y: top, toJSON: () => ({}) }) as DOMRect
  const toastHeight = () => document.querySelectorAll('[role=status] li').length * LINE_HEIGHT
  /** A seção "Morrendo", com o título dela. */
  const isDyingSection = (el: Element | null) => el?.tagName === 'SECTION' && el.querySelector('h2')?.textContent === DYING_TITLE
  let frames: FrameRequestCallback[] = []
  const scrollBy = () => vi.mocked(window.scrollBy)

  beforeEach(() => {
    frames = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
    vi.stubGlobal('cancelAnimationFrame', () => {})
    vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.firstElementChild?.getAttribute('role') === 'status') {
        return rect({ top: window.innerHeight - toastHeight(), height: toastHeight() })
      }
      // O cartão do teste embrulha a seção; o formulário do d20 mora nela.
      if (isDyingSection(this.firstElementChild)) return rect(PANEL)
      if (this.tagName === 'FORM' && isDyingSection(this.closest('section'))) return rect(FORM)
      return rect({ top: 0, height: 0 })
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  /** O dano pela folha de PV, aberta pelo "−" do topo. */
  function hit(amount: number) {
    openHpSheet('damage')
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: String(amount) } })
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
  }

  it('o aviso já aberto (teste de concentração) cresce na queda: rola com a altura nova', () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => startConcentration(st, sh, { label: 'Bênção' }, 0))
    render(<PlayScreen />)
    hit(3)
    expect(screen.getByRole('status')).toHaveTextContent(/precisa de 10 ou mais/)
    const before = toastHeight()

    // Krusk tinha 11 PV: cai a 0, e o aviso ganha a queda e a Resistência Implacável.
    hit(11)
    expect(usePlayStore.getState().state?.lifeState).toBe('dying')
    const inset = toastHeight()
    expect(inset).toBeGreaterThan(before)
    act(() => frames.splice(0).forEach(frame => frame(0)))

    expect(scrollBy()).toHaveBeenCalledTimes(1)
    const { top } = scrollBy().mock.calls[0][0] as ScrollToOptions
    // O "Registrar" termina acima do aviso, com a folga.
    expect(FORM.top + FORM.height - top!).toBe(window.innerHeight - inset - TOAST_GAP)
  })

  it('anima a rolagem; com prefers-reduced-motion, pula sem animar', () => {
    openKrusk()
    render(<PlayScreen />)
    hit(14)
    act(() => frames.splice(0).forEach(frame => frame(0)))
    expect(scrollBy()).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'smooth' }))

    cleanup()
    resetPlay()
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(prefers-reduced-motion: reduce)' }))
    openKrusk()
    render(<PlayScreen />)
    hit(14)
    act(() => frames.splice(0).forEach(frame => frame(0)))
    expect(scrollBy()).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'auto' }))
  })

  it('o foco que sai do d20 logo depois da queda interrompe a rolagem suave antes de mover', () => {
    const order: string[] = []
    vi.spyOn(window, 'scrollTo').mockImplementation(() => { order.push('parar a rolagem') })
    openKrusk()
    render(<PlayScreen />)
    hit(14)
    act(() => frames.splice(0).forEach(frame => frame(0)))
    expect(scrollBy()).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'smooth' }))
    // O jogador vai ao d20: a folha de PV, fechada, devolveu o foco ao "−" do topo.
    screen.getByLabelText(/d20 que você tirou/).focus()
    const onFocus = (e: FocusEvent) => order.push(`foco: ${(e.target as HTMLElement).textContent}`)
    document.addEventListener('focusin', onFocus)

    // O 20 natural tira os testes da tela: a rolagem para, e só então o foco vai ao painel de PV.
    registerNatural('20')
    document.removeEventListener('focusin', onFocus)
    expect(usePlayStore.getState().state?.lifeState).toBe('conscious')
    expect(order[0]).toBe('parar a rolagem')
    expect(order[1]).toMatch(/^foco: /)
    expect(window.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: window.scrollY, behavior: 'instant' }))
  })

  it('com prefers-reduced-motion a rolagem já pulou: nada a interromper', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(prefers-reduced-motion: reduce)' }))
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    openKrusk()
    render(<PlayScreen />)
    hit(14)
    act(() => frames.splice(0).forEach(frame => frame(0)))
    registerNatural('20')
    expect(usePlayStore.getState().state?.lifeState).toBe('conscious')
    expect(scrollTo).not.toHaveBeenCalled()
  })
})

/** Faz o próximo d20 dos dados do app (Web Crypto) sair com a face dada. */
function forceD20(face: number) {
  vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation(<T extends ArrayBufferView | null>(array: T): T => {
    (array as unknown as Uint32Array)[0] = Math.floor(((face - 0.5) / 20) * 2 ** 32)
    return array
  })
}

// A Bênção vale no teste contra a morte (decisão 22, pelo Sortudo): o total é d20 + 1d4, e o app
// pede o d4; o 1 e o 20 naturais decidem sozinhos (pág. 199).
describe('DeathSaves — com a Bênção', () => {
  function blessedAtZero() {
    openKrusk()
    dropToZero()
    usePlayStore.getState().run((st, sh) => activateToggle(st, sh, 'spell:bless', { now: 1 }))
    render(<PlayScreen />)
  }

  it('pede o d4 e soma: 8 + 2 é sucesso', () => {
    blessedAtZero()
    const regions = liveRegions()
    expect(screen.getByText(/role 1d20 \+ 1d4/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/d20 que você tirou/), { target: { value: '8' } })
    const register = screen.getByRole('button', { name: 'Registrar' })
    expect(register).toHaveAttribute('aria-disabled', 'true')
    const hint = screen.getByText('Falta o 1d4 de Bênção (1 a 4); o app soma o resto.')
    expect(regions.some(r => r.contains(hint))).toBe(true)
    // O que falta descreve o botão apagado e o campo do d4, que não fica inválido: só está vazio.
    expect(register).toHaveAccessibleDescription('Falta o 1d4 de Bênção (1 a 4); o app soma o resto.')
    const d4 = screen.getByLabelText('1d4 de Bênção (1 a 4), somado ao d20')
    expect(d4).toHaveAccessibleDescription('Falta o 1d4 de Bênção (1 a 4); o app soma o resto.')
    expect(d4).not.toHaveAttribute('aria-invalid')
    fireEvent.change(d4, { target: { value: '2' } })
    fireEvent.click(register)
    expect(screen.getByRole('img', { name: 'Sucessos: 1 de 3' })).toBeInTheDocument()
  })

  it('o d4 fora de 1 a 4 deixa o campo dele inválido, e o "Registrar" apagado', () => {
    blessedAtZero()
    const regions = liveRegions()
    fireEvent.change(screen.getByLabelText(/d20 que você tirou/), { target: { value: '8' } })
    const d4 = screen.getByLabelText(/1d4 de Bênção/, { selector: 'input' })
    fireEvent.change(d4, { target: { value: '7' } })
    expect(d4).toHaveAttribute('aria-invalid', 'true')
    const error = screen.getByText('Digite o 1d4 que saiu (1 a 4).')
    expect(regions.some(r => r.contains(error))).toBe(true)
    expect(screen.queryByText(/^Falta o 1d4/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }))
    expect(usePlayStore.getState().state?.deathSaves).toEqual({ successes: 0, failures: 0 })
  })

  it('o 20 natural registra sem o d4', () => {
    blessedAtZero()
    registerNatural('20')
    expect(usePlayStore.getState().state!.lifeState).toBe('conscious')
  })

  it('com os dados do app, rolar preenche o d20 e o d4', () => {
    usePlayStore.getState().setAppDice(true)
    blessedAtZero()
    fireEvent.click(screen.getByRole('button', { name: ROLL }))
    expect(screen.getByLabelText(/d20 que você tirou/)).not.toHaveValue('')
    expect(Number((screen.getByLabelText(/1d4 de Bênção/, { selector: 'input' }) as HTMLInputElement).value)).toBeGreaterThanOrEqual(1)
  })
})

describe('DeathSaves — axe', () => {
  it('morrendo, com a Bênção, os dados do app e o d20 inválido, passa no axe', async () => {
    openKrusk()
    usePlayStore.getState().setAppDice(true)
    dropToZero()
    usePlayStore.getState().run((st, sh) => activateToggle(st, sh, 'spell:bless', { now: 1 }))
    render(<PlayScreen />)
    fireEvent.change(screen.getByLabelText(/d20 que você tirou/), { target: { value: '30' } })
    expect(await axeViolations(deathSaves())).toEqual([])
  })

  it('estável, com o 1d4 de horas rolado, passa no axe', async () => {
    openKrusk()
    usePlayStore.getState().setAppDice(true)
    dropToZero()
    usePlayStore.getState().run(st => stabilize(st))
    render(<PlayScreen />)
    fireEvent.click(screen.getByRole('button', { name: 'Rolar 1d4' }))
    expect(await axeViolations(deathSaves())).toEqual([])
  })

  it('morto passa no axe', async () => {
    openKrusk()
    dropToZero()
    render(<PlayScreen />)
    registerNatural('1')
    registerNatural('5')
    expect(await axeViolations(deathSaves())).toEqual([])
  })
})
