import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, render, screen, cleanup, fireEvent, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PlayScreen } from '../../PlayScreen'
import { usePlayStore } from '../../../stores/playStore'
import { addCondition, applyDamage, applyHealing, completeLongRest, grantTempHp, setExhaustion, startConcentration } from '@rpg/rules/systems/dnd5e/utils/playState'
import { EMPTY_DRAFT } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { HP_FLASH_MS } from '../hpVitals'
import { COMPACT_MARGIN, EXPAND_BELOW } from '../useCompactHeader'
import { hpValue, liveRegions, openDraft, openKrusk, resetPlay } from '../../__tests__/openPlay'

beforeEach(resetPlay)
afterEach(() => cleanup())

const damage = (amount: number) =>
  act(() => { usePlayStore.getState().run((st, sh) => applyDamage(st, sh, { amount })) })

describe('PlayHeader — leitor de tela', () => {
  const heard = (text: string) => liveRegions().some(r => r.textContent === text)

  it('anuncia o PV quando ele muda, venha de onde vier; abrir a ficha não anuncia', () => {
    openKrusk()
    render(<PlayScreen />)
    expect(liveRegions().some(r => r.textContent?.includes('PV 14 de 14'))).toBe(false)
    damage(5)
    expect(heard('PV 9 de 14')).toBe(true)
    act(() => { usePlayStore.getState().run(st => grantTempHp(st, 4)) })
    expect(heard('PV 9 de 14, mais 4 temporários')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer a última mudança' }))
    expect(heard('PV 9 de 14')).toBe(true)
  })
})

describe('PlayHeader — barra de PV', () => {
  const bar = () => screen.getByRole('meter', { name: 'Pontos de vida' })

  it('a barra acompanha o PV atual sobre o máximo e muda de cor por faixa', () => {
    openKrusk()
    render(<PlayScreen />)
    expect(bar()).toHaveAttribute('aria-valuenow', '14')
    expect(bar()).toHaveAttribute('aria-valuemax', '14')
    expect(bar()).toHaveAttribute('aria-valuetext', '14 de 14 PV')
    expect(bar()).toHaveAttribute('data-band', 'ok')

    damage(7) // 7 de 14: metade
    expect(bar()).toHaveAttribute('aria-valuenow', '7')
    expect(bar()).toHaveAttribute('data-band', 'mid')
    expect(screen.queryByText('PV baixo')).toBeNull()

    damage(4) // 3 de 14: até 1/4
    expect(bar()).toHaveAttribute('data-band', 'low')
    expect(screen.getByTestId('vitals-hp')).toHaveTextContent('PV baixo')
  })

  it('a 0 PV o "PV baixo" some: quem assume são os testes contra a morte', () => {
    openKrusk()
    render(<PlayScreen />)
    damage(14)
    expect(bar()).toHaveAttribute('aria-valuenow', '0')
    expect(bar()).toHaveAttribute('data-band', 'low')
    expect(screen.queryByText('PV baixo')).toBeNull()
    expect(screen.getByTestId('vitals-hp')).toHaveTextContent('Morrendo')
  })

  it('os PV temporários ficam à parte: não enchem a barra', () => {
    openKrusk()
    render(<PlayScreen />)
    damage(7)
    act(() => { usePlayStore.getState().run(st => grantTempHp(st, 5)) })
    expect(bar()).toHaveAttribute('aria-valuenow', '7')
    expect(screen.getByTestId('vitals-hp')).toHaveTextContent('+5 temp.')
  })
})

describe('PlayHeader — Dados de Vida e Descanso', () => {
  const restButton = () => screen.getByRole('button', { name: /^Descanso\. Dados de Vida disponíveis/ })

  it('o bloco fixo mostra os Dados de Vida que restam', () => {
    openKrusk()
    render(<PlayScreen />)
    expect(screen.getByTestId('vitals-hit-dice-d12')).toHaveTextContent('1d12')
    expect(restButton()).toHaveAccessibleName('Descanso. Dados de Vida disponíveis: 1 de 1 d12. Abre os descansos curto e longo')
    act(() => { usePlayStore.getState().run(st => ({ state: { ...st, hitDiceSpent: { 12: 1 } }, notices: [] })) })
    expect(screen.getByTestId('vitals-hit-dice-d12')).toHaveTextContent('0d12')
  })

  it('na multiclasse, um tipo por linha', () => {
    // Bruxo 3 / mago 2: 3d8 e 2d6.
    openDraft({
      ...structuredClone(COMPLETE_DRAFT),
      race: 'human',
      class: 'warlock',
      level: 5,
      additionalClasses: [{
        classId: 'wizard', level: 2, classChoices: structuredClone(EMPTY_DRAFT.classChoices),
        spellChoices: { cantrips: [], spells: [] }, asiChoices: [], hpRolls: [],
      }],
      multiclass: true,
    })
    usePlayStore.getState().run(st => ({ state: { ...st, hitDiceSpent: { 8: 1 } }, notices: [] }))
    render(<PlayScreen />)
    expect(screen.getByTestId('vitals-hit-dice-d8')).toHaveTextContent('2d8')
    expect(screen.getByTestId('vitals-hit-dice-d6')).toHaveTextContent('2d6')
    expect(restButton()).toHaveAccessibleName(/2 de 3 d8 e 2 de 2 d6/)
  })

  it('"Descanso" abre a folha dos descansos sem sair da aba, e o foco volta ao chip ao fechar', async () => {
    openKrusk()
    render(<PlayScreen />)
    const chip = restButton()
    await userEvent.click(chip)
    expect(screen.getByRole('dialog', { name: 'Descanso' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Ações' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(chip).toHaveFocus()
  })
})

describe('PlayHeader — os chips', () => {
  it('o "encerrar" some com a concentração, e o foco vai à inspiração, na mesma faixa', () => {
    openKrusk()
    act(() => { usePlayStore.getState().run((st, sh) => startConcentration(st, sh, { label: 'Bênção' }, 0)) })
    render(<PlayScreen />)
    const chips = screen.getByTestId('vitals-chips')
    const end = within(chips).getByRole('button', { name: 'Encerrar a concentração em Bênção' })
    expect(end).toHaveTextContent('encerrar')
    end.focus()
    fireEvent.click(end)
    expect(usePlayStore.getState().state?.concentration).toBeNull()
    expect(within(chips).queryByRole('button', { name: /^Encerrar a concentração/ })).toBeNull()
    expect(within(chips).getByRole('button', { name: 'Inspiração' })).toHaveFocus()
  })

  it('a inspiração liga e desliga pelo chip, com o aria-pressed', () => {
    openKrusk()
    render(<PlayScreen />)
    const chip = within(screen.getByTestId('vitals-chips')).getByRole('button', { name: 'Inspiração' })
    expect(chip).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(chip)
    expect(usePlayStore.getState().state?.inspiration).toBe(true)
    expect(chip).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(chip)
    expect(usePlayStore.getState().state?.inspiration).toBe(false)
  })

  it('o "+ condição" abre as condições numa folha: pôr uma condição são dois toques, sem sair da aba', async () => {
    openKrusk()
    render(<PlayScreen />)
    const chips = screen.getByTestId('vitals-chips')
    const add = within(chips).getByRole('button', { name: 'Pôr uma condição' })
    await userEvent.click(add)
    const sheet = screen.getByRole('dialog', { name: 'Condições' })
    await userEvent.click(within(sheet).getByRole('switch', { name: 'Envenenado' }))
    expect(usePlayStore.getState().state?.conditions).toEqual(['poisoned'])
    await userEvent.click(within(sheet).getByRole('button', { name: 'Fechar' }))
    expect(screen.getByRole('tab', { name: 'Ações' })).toHaveAttribute('aria-selected', 'true')
    expect(within(chips).getByRole('button', { name: 'Envenenado: ver as condições' })).toBeInTheDocument()
    expect(add).toHaveFocus()
  })

  it('a condição e a exaustão levam à seção delas na aba Estado, com o foco no título', () => {
    openKrusk()
    act(() => { usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'poisoned')) })
    act(() => { usePlayStore.getState().run((st, sh) => setExhaustion(st, sh, 1)) })
    render(<PlayScreen />)
    const chips = screen.getByTestId('vitals-chips')
    fireEvent.click(within(chips).getByRole('button', { name: 'Envenenado: ver as condições' }))
    expect(screen.getByRole('tab', { name: 'Estado' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('heading', { name: 'Condições' })).toHaveFocus()

    fireEvent.click(screen.getByRole('tab', { name: 'Ações' }))
    fireEvent.click(within(chips).getByRole('button', { name: 'Exaustão 1: ver a exaustão' }))
    expect(screen.getByRole('heading', { name: /^Exaustão/ })).toHaveFocus()
  })
})

describe('PlayHeader — o topo que encolhe', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    Reflect.deleteProperty(window, 'scrollY')
  })

  /** Rola a página até `y`, com os números a 100 px de altura (o jsdom não tem layout). */
  function scrollTo(y: number) {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: y })
    fireEvent.scroll(window)
  }

  const iniciativa = () => screen.queryByRole('button', { name: /^Iniciativa .*: ver o que rolar$/ })

  it('rolada a página além dos números, eles somem e a CA vai aos chips; perto do começo, voltam', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ height: 100 } as DOMRect)
    openKrusk()
    render(<PlayScreen />)
    const hp = screen.getByTestId('vitals-hp')
    const chips = screen.getByTestId('vitals-chips')
    expect(hp).not.toHaveAttribute('data-compact')
    expect(within(chips).queryByRole('button', { name: /^Classe de Armadura/ })).toBeNull()

    // Até a altura dos números mais a folga, nada muda: encolher não puxa a rolagem de volta.
    scrollTo(100 + COMPACT_MARGIN)
    expect(iniciativa()).toBeInTheDocument()

    scrollTo(100 + COMPACT_MARGIN + 1)
    expect(hp).toHaveAttribute('data-compact')
    expect(iniciativa()).toBeNull()
    expect(within(chips).getByRole('button', { name: /^Classe de Armadura \d+: de onde vem$/ })).toBeInTheDocument()

    // Volta só perto do começo da página.
    scrollTo(EXPAND_BELOW)
    expect(hp).toHaveAttribute('data-compact')
    scrollTo(EXPAND_BELOW - 1)
    expect(hp).not.toHaveAttribute('data-compact')
    expect(iniciativa()).toBeInTheDocument()
  })

  it('com o foco num dos números, o topo não encolhe: o controle focado não some', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ height: 100 } as DOMRect)
    openKrusk()
    render(<PlayScreen />)
    iniciativa()!.focus()
    scrollTo(400)
    expect(screen.getByTestId('vitals-hp')).not.toHaveAttribute('data-compact')
    expect(iniciativa()).toHaveFocus()
  })

  it('sem layout (altura 0), nunca encolhe', () => {
    openKrusk()
    render(<PlayScreen />)
    scrollTo(400)
    expect(screen.getByTestId('vitals-hp')).not.toHaveAttribute('data-compact')
  })
})

describe('PlayHeader — retorno do dano e da cura', () => {
  afterEach(() => { vi.useRealTimers() })

  const flash = () => hpValue().getAttribute('data-flash')

  it('abrir a ficha não pisca; o dano pisca vermelho e a cura verde, por instantes', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    openKrusk()
    render(<PlayScreen />)
    expect(flash()).toBeNull()

    damage(5)
    expect(flash()).toBe('danger')
    act(() => { vi.advanceTimersByTime(HP_FLASH_MS) })
    expect(flash()).toBeNull()

    act(() => { usePlayStore.getState().run((st, sh) => applyHealing(st, sh, 3)) })
    expect(flash()).toBe('success')
    act(() => { vi.advanceTimersByTime(HP_FLASH_MS) })
    expect(flash()).toBeNull()
  })

  it('o pulso só vem com motion-safe: com prefers-reduced-motion, fica só a cor', () => {
    openKrusk()
    render(<PlayScreen />)
    damage(2)
    const number = hpValue()
    expect(number.className).toContain('motion-safe:data-flash:animate-hp-flash')
    expect(number.className).not.toMatch(/(^|\s)(data-flash:)?animate-hp-flash/)
  })

  it('os temporários que absorvem o golpe piscam vermelho; ganhá-los não pisca', () => {
    openKrusk()
    render(<PlayScreen />)
    act(() => { usePlayStore.getState().run(st => grantTempHp(st, 5)) })
    expect(flash()).toBeNull()
    damage(3)
    expect(hpValue()).toHaveTextContent('14')
    expect(flash()).toBe('danger')
  })

  it('o descanso longo com PV cheio e temporários não pisca; o dano seguinte, sim', () => {
    openKrusk()
    render(<PlayScreen />)
    act(() => { usePlayStore.getState().run(st => grantTempHp(st, 5)) })
    act(() => { usePlayStore.getState().run((st, sh) => completeLongRest(st, sh, { now: 1 })) })
    expect(screen.getByTestId('vitals-hp')).not.toHaveTextContent('temp.')
    expect(flash()).toBeNull()
    // Um descanso que não mexeu no PV (nada a zerar) também é visto: o golpe depois dele pisca.
    act(() => { usePlayStore.getState().run((st, sh) => completeLongRest(st, sh, { now: 2 })) })
    damage(3)
    expect(flash()).toBe('danger')
  })
})
