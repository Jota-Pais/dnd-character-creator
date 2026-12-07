import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { PlayScreen } from '../../PlayScreen'
import { usePlayStore } from '../../../stores/playStore'
import { handleBack } from '../../../../../core/navigation/back'
import { applyDamage, performAction, setExhaustion, spendResource } from '@rpg/rules/systems/dnd5e/utils/playState'
import { EMPTY_DRAFT } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { axeViolations } from '../../../../../test/axe'
import { hpValue, liveRegions, openDraft, openKrusk, openPlayTab, resetPlay } from '../../__tests__/openPlay'

beforeEach(resetPlay)
afterEach(() => cleanup())

const store = () => usePlayStore.getState()
const playState = () => store().state!

type RestName = 'Descanso curto' | 'Descanso longo'

/**
 * Abre a folha pelo "Descansar" da aba Estado (com o foco nele antes do toque, como pelo teclado) e,
 * com `rest`, escolhe o descanso. Devolve o "Descansar".
 */
function openRest(rest?: RestName): HTMLElement {
  const opener = screen.getByRole('button', { name: 'Descansar' })
  opener.focus()
  fireEvent.click(opener)
  if (rest) fireEvent.click(within(screen.getByRole('dialog', { name: 'Descanso' })).getByRole('button', { name: rest }))
  return opener
}

/** Krusk (14 PV, CON +2, 1d12) com 8 de dano e uma Fúria gasta, na aba Estado. */
function openHurtKrusk() {
  openKrusk()
  store().run((st, sh) => applyDamage(st, sh, { amount: 8 }))
  store().run((st, sh) => spendResource(st, sh, 'rage'))
  render(<PlayScreen />)
  openPlayTab('Estado')
}

/** Bruxo 3 / mago 2 (d8 e d6), com os Dados de Vida gastos: o descanso longo devolve até 2. */
function openMulticlass(...spent: Record<number, number>[]) {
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
  for (const hitDiceSpent of spent) store().run(st => ({ state: { ...st, hitDiceSpent }, notices: [] }))
  render(<PlayScreen />)
  openPlayTab('Estado')
}

function spendDie(value: string) {
  fireEvent.change(screen.getByLabelText('Quanto tirou no d12'), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: 'Gastar d12' }))
}

describe('a folha do descanso', () => {
  it('o "Descansar" abre a escolha entre os dois descansos, com o que cada um faz', async () => {
    openHurtKrusk()
    expect(screen.getByText('Dados de Vida: 1 de 1 d12')).toBeInTheDocument()
    openRest()
    const sheet = screen.getByRole('dialog', { name: 'Descanso' })
    expect(within(sheet).getByRole('button', { name: 'Descanso curto' })).toHaveAccessibleDescription(
      'Pelo menos 1 hora. Gaste Dados de Vida para recuperar PV.',
    )
    expect(within(sheet).getByRole('button', { name: 'Descanso longo' })).toHaveAccessibleDescription(
      'Pelo menos 8 horas. PV cheios e metade dos Dados de Vida de volta (no mínimo 1).',
    )
    expect(await axeViolations(sheet)).toEqual([])
  })

  it('o descanso escolhido abre dentro da folha, com o foco no título; o "←" volta ao cartão dele', () => {
    openHurtKrusk()
    openRest('Descanso longo')
    expect(screen.getByRole('dialog', { name: 'Descanso longo' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Descanso longo' })).toHaveFocus()

    fireEvent.click(screen.getByRole('button', { name: 'Voltar aos descansos' }))
    const sheet = screen.getByRole('dialog', { name: 'Descanso' })
    expect(within(sheet).getByRole('button', { name: 'Descanso longo' })).toHaveFocus()
  })

  it('o voltar do Android volta à escolha e, nela, fecha a folha, com o foco no "Descansar"', () => {
    openHurtKrusk()
    const opener = openRest('Descanso curto')
    spendDie('4')
    act(() => { handleBack() })
    expect(screen.getByRole('dialog', { name: 'Descanso' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Descanso curto' })).toHaveFocus()
    // Voltar à escolha descarta o rascunho do curto.
    expect(store().shortRestDraft).toEqual([])
    act(() => { handleBack() })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
    expect(playState().hitDiceSpent).toEqual({})
  })

  it('abre de qualquer aba: ela mora na casca do jogo, não na aba Estado', () => {
    openKrusk()
    render(<PlayScreen />)
    expect(screen.getByRole('tab', { name: 'Ações' })).toHaveAttribute('aria-selected', 'true')
    act(() => store().setRestPanel('choose'))
    expect(screen.getByRole('dialog', { name: 'Descanso' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Ações' })).toHaveAttribute('aria-selected', 'true')
  })
})

describe('Descanso curto', () => {
  it('gasta o Dado de Vida num rascunho e só grava ao concluir, num passo só do desfazer', async () => {
    openHurtKrusk()
    openRest('Descanso curto')
    spendDie('3')
    expect(screen.getByTestId('short-rest-draft')).toHaveTextContent('d12: 3 + 2 = 5.')
    expect(screen.getByTestId('short-rest-draft')).toHaveTextContent('PV: 6 → 11 de 14')
    expect(await axeViolations(screen.getByRole('dialog', { name: 'Descanso curto' }))).toEqual([])
    // Nada gravado ainda.
    expect(playState().hitDiceSpent).toEqual({})
    expect(hpValue()).toHaveTextContent('6')

    const undoBefore = store().undoStack.length
    fireEvent.click(screen.getByRole('button', { name: 'Concluir descanso curto' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(playState().hitDiceSpent).toEqual({ 12: 1 })
    expect(hpValue()).toHaveTextContent('11')
    // A Fúria é de descanso longo: continua gasta.
    expect(playState().resourcesSpent).toEqual({ rage: 1 })
    expect(store().undoStack.length).toBe(undoBefore + 1)
    // O aviso traz o resumo, não a conta de cada dado (que o rascunho já mostrou).
    const toast = screen.getByRole('status')
    expect(toast).toHaveTextContent('1 Dado de Vida: +5 PV (6 → 11).')
    expect(toast).not.toHaveTextContent('d12: 3 + 2 = 5.')

    fireEvent.click(screen.getByRole('button', { name: 'Desfazer a última mudança' }))
    expect(playState().hitDiceSpent).toEqual({})
    expect(hpValue()).toHaveTextContent('6')
  })

  it('diz o que volta ao concluir e, sem nada além dos dados, diz isso', () => {
    openHurtKrusk()
    openRest('Descanso curto')
    expect(screen.getByRole('heading', { name: 'Ao concluir, voltam' })).toBeInTheDocument()
    expect(screen.getByText('Nada além do que os Dados de Vida curarem.')).toBeInTheDocument()
  })

  it('o leitor de tela ouve a conta do dado gasto e o PV parcial do rascunho', () => {
    openHurtKrusk()
    openRest('Descanso curto')
    const regions = liveRegions()
    spendDie('3')
    expect(regions.some(r => r.textContent === 'd12: 3 + 2 = 5. PV: 6 → 11 de 14.')).toBe(true)
  })

  it('face fora do dado apaga o botão e explica o que digitar', () => {
    openHurtKrusk()
    openRest('Descanso curto')
    const regions = liveRegions()
    const field = screen.getByLabelText('Quanto tirou no d12')
    fireEvent.change(field, { target: { value: '14' } })
    const spend = screen.getByRole('button', { name: 'Gastar d12' })
    expect(spend).toHaveAttribute('aria-disabled', 'true')
    // Apagado, o envio não faz nada: nem a validação do navegador, que levaria o foco ao campo.
    const invalid = vi.fn()
    field.addEventListener('invalid', invalid)
    fireEvent.click(spend)
    expect(invalid).not.toHaveBeenCalled()
    expect(screen.queryByTestId('short-rest-draft')).toBeNull()
    // O aviso sai numa região viva que já existia antes dele.
    expect(regions.some(r => r.contains(screen.getByText(/Digite só o que saiu no d12 \(1 a 12\)/)))).toBe(true)
  })

  it('"desfazer o último dado" e cancelar descartam o rascunho', () => {
    openHurtKrusk()
    openRest('Descanso curto')
    spendDie('12')
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer o último dado' }))
    expect(screen.queryByTestId('short-rest-draft')).toBeNull()
    spendDie('4')
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(store()).toMatchObject({ restPanel: null, shortRestDraft: [] })
    expect(playState().hitDiceSpent).toEqual({})
    expect(hpValue()).toHaveTextContent('6')
  })

  it('o rascunho mora no playStore; sair do jogo o descarta', () => {
    openHurtKrusk()
    openRest('Descanso curto')
    spendDie('9')
    expect(store().shortRestDraft).toHaveLength(1)
    expect(playState().hitDiceSpent).toEqual({})
    act(() => store().close())
    expect(store()).toMatchObject({ restPanel: null, shortRestDraft: [] })
  })

  it('sem Dados de Vida disponíveis, o campo some', () => {
    openHurtKrusk()
    openRest('Descanso curto')
    spendDie('1')
    expect(screen.queryByLabelText('Quanto tirou no d12')).toBeNull()
  })

  it('Recuperação Arcana com uso: o passo lembra o que dá para recuperar; sem uso, some', () => {
    const wizard = structuredClone(COMPLETE_DRAFT)
    wizard.class = 'wizard'
    wizard.level = 4
    openDraft(wizard)
    render(<PlayScreen />)
    openPlayTab('Estado')
    openRest('Descanso curto')
    expect(screen.getByTestId('slot-recovery')).toHaveTextContent(
      'Recuperação Arcana: neste descanso curto, você pode recuperar espaços de magia gastos que somem até 2 níveis, nenhum de 6º nível ou superior (pág. 97).',
    )
    act(() => { store().run((st, sh) => spendResource(st, sh, 'arcane-recovery')) })
    expect(screen.queryByTestId('slot-recovery')).toBeNull()
  })

  it('a 0 PV não deixa gastar Dados de Vida', () => {
    openKrusk()
    store().run((st, sh) => applyDamage(st, sh, { amount: 14 }))
    render(<PlayScreen />)
    openPlayTab('Estado')
    openRest('Descanso curto')
    expect(screen.getByText(/A 0 PV não dá para gastar Dados de Vida/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Quanto tirou no d12')).toBeNull()
    // O resto do descanso vale (decisão de 2026-10-25): concluir não é recusado.
    fireEvent.click(screen.getByRole('button', { name: 'Concluir descanso curto' }))
    expect(store().notices.some(n => n.kind === 'refused')).toBe(false)
    expect(screen.getByRole('status')).toHaveTextContent('Descanso curto concluído.')
  })
})

describe('Descanso longo', () => {
  it('mostra a prévia e conclui: PV cheio, Fúria e Dado de Vida de volta', () => {
    openHurtKrusk()
    openRest('Descanso curto')
    spendDie('2')
    fireEvent.click(screen.getByRole('button', { name: 'Concluir descanso curto' }))
    expect(playState().hitDiceSpent).toEqual({ 12: 1 })

    openRest('Descanso longo')
    const preview = screen.getByTestId('long-rest-preview')
    expect(preview).toHaveTextContent('PV 10 → 14 (o máximo)')
    expect(preview).toHaveTextContent('1 Dado de Vida')
    expect(preview).toHaveTextContent('Fúria')
    expect(screen.getByText(/Confirme só o descanso que terminou/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Concluir descanso longo' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(hpValue()).toHaveTextContent('14')
    expect(playState().hitDiceSpent).toEqual({})
    expect(playState().resourcesSpent).toEqual({})
  })

  it('a 0 PV, o descanso longo não dá benefícios: diz por quê, e o "Concluir" fica apagado', () => {
    openKrusk()
    store().run((st, sh) => applyDamage(st, sh, { amount: 14 }))
    render(<PlayScreen />)
    openPlayTab('Estado')
    openRest('Descanso longo')
    const done = screen.getByRole('button', { name: 'Concluir descanso longo' })
    expect(done).toHaveAttribute('aria-disabled', 'true')
    expect(done).toHaveAccessibleDescription(/Sem benefícios agora\. É preciso ter pelo menos 1 PV/)
    expect(screen.queryByTestId('long-rest-preview')).toBeNull()
  })

  it('na multiclasse, a escolha dos tipos se ajusta quando o estado muda com a folha aberta', async () => {
    openMulticlass({ 8: 2 }, { 8: 2, 6: 1 })
    openRest('Descanso longo')
    fireEvent.click(screen.getByRole('button', { name: 'Um d8 a menos' }))
    fireEvent.click(screen.getByRole('button', { name: 'Um d6 a mais' }))
    expect(screen.getByText(/Dados de Vida que voltam: 2 de até 2/)).toBeInTheDocument()
    expect(await axeViolations(screen.getByRole('dialog', { name: 'Descanso longo' }))).toEqual([])

    // O desfazer devolve o d6 gasto: a escolha do d6 cai, sem recusa no "Concluir".
    act(() => store().undo())
    expect(screen.getByText(/Dados de Vida que voltam: 1 de até 2/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Um d6 a mais' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Concluir descanso longo' }))
    expect(store().notices.some(n => n.kind === 'refused')).toBe(false)
    expect(playState().hitDiceSpent).toEqual({ 8: 1 })
  })

  it('na multiclasse, o "−" e o "+" que chegam ao limite ficam apagados com o foco neles', () => {
    openMulticlass({ 8: 2, 6: 1 })
    openRest('Descanso longo')
    // A sugestão: os dois d8. Um a menos, outro a menos: o "−" chega ao 0.
    const lower = screen.getByRole('button', { name: 'Um d8 a menos' })
    lower.focus()
    fireEvent.click(lower)
    fireEvent.click(lower)
    expect(screen.getByText(/Dados de Vida que voltam: 0 de até 2/)).toBeInTheDocument()
    expect(lower).toHaveAttribute('aria-disabled', 'true')
    expect(lower).toHaveFocus()
    // Apagado, o toque não faz nada.
    fireEvent.click(lower)
    expect(screen.getByText(/Dados de Vida que voltam: 0 de até 2/)).toBeInTheDocument()

    const raise = screen.getByRole('button', { name: 'Um d6 a mais' })
    raise.focus()
    fireEvent.click(raise)
    expect(raise).toHaveAttribute('aria-disabled', 'true')
    expect(raise).toHaveFocus()
    fireEvent.click(raise)
    expect(screen.getByText(/Dados de Vida que voltam: 1 de até 2/)).toBeInTheDocument()
  })

  it('com exaustão, a chave "Comeu e bebeu" vem ligada e tira 1 nível', () => {
    openKrusk()
    store().run((st, sh) => setExhaustion(st, sh, 2))
    render(<PlayScreen />)
    openPlayTab('Estado')
    openRest('Descanso longo')
    const regions = liveRegions()
    const ate = screen.getByRole('switch', { name: 'Comeu e bebeu' })
    expect(ate).toBeChecked()
    expect(ate).toHaveAccessibleDescription('Tira 1 nível de exaustão.')
    expect(screen.getByText('Exaustão 2 → 1')).toBeInTheDocument()
    fireEvent.click(ate)
    expect(screen.getByText('Exaustão 2 → 2')).toBeInTheDocument()
    expect(regions.some(r => r.textContent === 'Exaustão 2 → 2.')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Concluir descanso longo' }))
    expect(playState().exhaustionLevel).toBe(2)
  })
})

// A Fúria dura 1 minuto (pág. 48); o descanso curto, pelo menos 1 hora (pág. 188).
describe('o descanso encerra a fúria', () => {
  const ENDS = 'Fúria: acaba durante o descanso (pág. 48).'
  const FRENZY = 'Frenesi: ao terminar, você sofre um nível de exaustão (0 → 1, pág. 292).'

  /** Krusk Furioso 3, ferido, em fúria com o Frenesi, na aba Estado. */
  function openRagingKrusk() {
    const d = structuredClone(COMPLETE_DRAFT)
    openDraft({ ...d, level: 3, classChoices: { ...d.classChoices, subclass: 'berserker' } })
    store().run((st, sh) => applyDamage(st, sh, { amount: 8 }))
    store().run((st, sh) => performAction(st, sh, 'rage-enter', { option: 'frenzy', now: 1 }))
    render(<PlayScreen />)
    openPlayTab('Estado')
  }

  it('descanso curto: o passo diz que a fúria acaba, e concluir a encerra com o Frenesi, num passo só', () => {
    openRagingKrusk()
    openRest('Descanso curto')
    expect(screen.getByTestId('rest-effects-ending').textContent).toBe(`${ENDS}${FRENZY}`)
    const undoBefore = store().undoStack.length
    spendDie('3')
    fireEvent.click(screen.getByRole('button', { name: 'Concluir descanso curto' }))
    expect(playState().activeEffects).toEqual([])
    expect(playState().exhaustionLevel).toBe(1)
    expect(playState().hitDiceSpent).toEqual({ 12: 1 })
    expect(screen.queryByTestId('vitals-toggle-rage')).toBeNull()
    // Os avisos na ordem do descanso: a fúria acaba no começo, os dados no fim.
    expect(store().notices.map(n => n.text).slice(0, 3)).toEqual([ENDS, FRENZY, '1 Dado de Vida: +5 PV (24 → 29).'])
    expect(store().undoStack.length).toBe(undoBefore + 1)
  })

  it('descanso longo: a exaustão do Frenesi entra antes do −1, e a prévia já mostra', () => {
    openRagingKrusk()
    openRest('Descanso longo')
    expect(screen.getByTestId('rest-effects-ending').textContent).toBe(`${ENDS}${FRENZY}`)
    expect(screen.getByRole('switch', { name: 'Comeu e bebeu' })).toBeChecked()
    expect(screen.getByText('Exaustão 1 → 0')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Concluir descanso longo' }))
    expect(playState().activeEffects).toEqual([])
    expect(playState().exhaustionLevel).toBe(0)
    expect(playState().resourcesSpent).toEqual({})
  })
})

// Controle que some (ou se desabilita) com a própria ação não larga o foco no body.
describe('o foco nos descansos', () => {
  /** Krusk no 2º nível (dois d12), com 10 de dano, na aba Estado com o descanso curto aberto. */
  function openShortRest(level = 2) {
    openDraft({ ...structuredClone(COMPLETE_DRAFT), level })
    store().run((st, sh) => applyDamage(st, sh, { amount: 10 }))
    render(<PlayScreen />)
    openPlayTab('Estado')
    return openRest('Descanso curto')
  }

  /** A linha do tipo de dado ("d12: 2 disponíveis"), não a conta do rascunho ("d12: 3 + 2 = 5."). */
  const dieLine = () => screen.getByText((_, el) => el?.tagName === 'P' && /^d12: \d+ disponíve/.test(el.textContent ?? ''))

  function spendFocused(value: string) {
    fireEvent.change(screen.getByLabelText('Quanto tirou no d12'), { target: { value } })
    const spend = screen.getByRole('button', { name: 'Gastar d12' })
    spend.focus()
    fireEvent.click(spend)
    return spend
  }

  it('"Gastar d12" com dado sobrando: o campo esvazia e o foco fica no botão, apagado', () => {
    openShortRest()
    const spend = spendFocused('3')
    expect(screen.getByTestId('short-rest-draft')).toHaveTextContent('d12: 3 + 2 = 5.')
    expect(spend).not.toBeDisabled()
    expect(spend).toHaveAttribute('aria-disabled', 'true')
    expect(spend).toHaveFocus()
  })

  it('"Gastar d12" no último dado: o campo some, e o foco vai à linha do dado', () => {
    openShortRest(1)
    spendFocused('3')
    expect(screen.queryByRole('button', { name: 'Gastar d12' })).toBeNull()
    const line = dieLine()
    expect(line).toHaveTextContent('d12: 0 disponíveis')
    expect(line).toHaveAttribute('tabindex', '-1')
    expect(line).toHaveFocus()
  })

  it('"Desfazer o último dado": com outro no rascunho, o foco fica; no último, vai à linha do dado', () => {
    openShortRest()
    spendFocused('3')
    spendFocused('4')
    const undo = screen.getByRole('button', { name: 'Desfazer o último dado' })
    undo.focus()
    fireEvent.click(undo)
    expect(undo).toHaveFocus()

    fireEvent.click(undo)
    expect(screen.queryByTestId('short-rest-draft')).toBeNull()
    expect(dieLine()).toHaveTextContent('d12: 2 disponíveis')
    expect(dieLine()).toHaveFocus()
  })

  it('"Concluir" e "Cancelar" fecham a folha, e o foco volta ao "Descansar"', () => {
    const opener = openShortRest()
    const cancel = screen.getByRole('button', { name: 'Cancelar' })
    cancel.focus()
    fireEvent.click(cancel)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()

    openRest('Descanso curto')
    spendFocused('3')
    const done = screen.getByRole('button', { name: 'Concluir descanso curto' })
    done.focus()
    fireEvent.click(done)
    expect(playState().hitDiceSpent).toEqual({ 12: 1 })
    expect(opener).toHaveFocus()

    openRest('Descanso longo')
    const conclude = screen.getByRole('button', { name: 'Concluir descanso longo' })
    conclude.focus()
    fireEvent.click(conclude)
    expect(playState().hitDiceSpent).toEqual({})
    expect(opener).toHaveFocus()

    openRest('Descanso longo')
    const cancelLong = screen.getByRole('button', { name: 'Cancelar' })
    cancelLong.focus()
    fireEvent.click(cancelLong)
    expect(opener).toHaveFocus()
  })
})
