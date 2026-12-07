import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { PlayScreen } from '../../PlayScreen'
import { usePlayStore } from '../../../stores/playStore'
import { addCondition } from '@rpg/rules/systems/dnd5e/utils/playState'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { hpValue, liveRegions, openDraft, openHpSheet, openKrusk, resetPlay } from '../../__tests__/openPlay'

beforeEach(resetPlay)
afterEach(() => cleanup())

/** Abre a folha pelo "−" (Dano) ou pelo "+" (Cura e PV temporários), digita o valor e aplica. */
function act(label: 'Dano' | 'Cura' | 'PV temporários', field: string, value: string) {
  openHpSheet(label === 'Dano' ? 'damage' : 'heal')
  if (label === 'PV temporários') fireEvent.click(screen.getByRole('button', { name: label }))
  fireEvent.change(screen.getByLabelText(field), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
}

const sheetOpen = () => screen.queryByRole('dialog', { name: 'Pontos de vida' }) !== null

describe('HpPanel', () => {
  it('o "−" abre a folha no Dano, com o foco no campo; aplicado, ela fecha e o foco volta ao "−"', () => {
    openKrusk()
    render(<PlayScreen />)
    const minus = screen.getByRole('button', { name: 'Registrar dano' })
    const sheet = openHpSheet('damage')
    expect(within(sheet).getByRole('button', { name: 'Dano' })).toHaveAttribute('aria-pressed', 'true')
    const field = within(sheet).getByLabelText('Quanto de dano')
    expect(field).toHaveFocus()
    fireEvent.change(field, { target: { value: '5' } })
    fireEvent.click(within(sheet).getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('9')
    expect(sheetOpen()).toBe(false)
    expect(minus).toHaveFocus()
  })

  it('o "+" abre na Cura; aplicada, o foco volta ao "+"', () => {
    openKrusk()
    render(<PlayScreen />)
    act('Dano', 'Quanto de dano', '6')
    const plus = screen.getByRole('button', { name: 'Registrar cura' })
    const sheet = openHpSheet('heal')
    expect(within(sheet).getByRole('button', { name: 'Cura' })).toHaveAttribute('aria-pressed', 'true')
    const field = within(sheet).getByLabelText('Quanto de cura')
    expect(field).toHaveFocus()
    fireEvent.change(field, { target: { value: '4' } })
    fireEvent.click(within(sheet).getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('12')
    expect(sheetOpen()).toBe(false)
    expect(plus).toHaveFocus()
  })

  it('"−7" e "+5": o sinal manda, qualquer que seja o botão de abertura', () => {
    openKrusk()
    render(<PlayScreen />)
    openHpSheet('heal')
    fireEvent.change(screen.getByLabelText('Quanto de cura'), { target: { value: '-7' } })
    expect(screen.getByRole('button', { name: 'Dano' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('7')

    openHpSheet('damage')
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '+5' } })
    expect(screen.getByRole('button', { name: 'Cura' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Quanto de cura')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('12')

    // O menos tipográfico também vale, e Enter aplica.
    openHpSheet('heal')
    const field = screen.getByLabelText('Quanto de cura')
    fireEvent.change(field, { target: { value: '−2' } })
    fireEvent.submit(field)
    expect(hpValue()).toHaveTextContent('10')
  })

  it('número sem sinal e sem botão não aplica; o botão tocado depois fica com o número', () => {
    openKrusk()
    render(<PlayScreen />)
    openHpSheet('damage')
    // Tocar de novo no botão que já vale desliga a escolha: o campo fica sem ação.
    fireEvent.click(screen.getByRole('button', { name: 'Dano' }))
    const field = screen.getByLabelText(/^Dano ou cura/)
    expect(field).toHaveAccessibleDescription(/^Escolha Dano ou Cura, ou digite com o sinal/)
    const regions = liveRegions()
    fireEvent.change(field, { target: { value: '4' } })
    expect(screen.getByRole('button', { name: 'Aplicar' })).toHaveAttribute('aria-disabled', 'true')
    // Desabilitado só para o leitor de tela: o envio não aplica nada, e a folha fica.
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('14')
    expect(sheetOpen()).toBe(true)
    // O que falta é dito na hora (o teclado numérico do iPhone não tem sinal: o caminho são os botões).
    const problem = screen.getByText('Para aplicar o 4, escolha Dano, Cura ou PV temporários.')
    expect(regions.some(r => r.contains(problem))).toBe(true)
    expect(field).toHaveAccessibleDescription('Para aplicar o 4, escolha Dano, Cura ou PV temporários.')
    expect(screen.queryByText(/Escolha Dano ou Cura, ou digite com o sinal/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Dano' }))
    // Com o botão, a ajuda da ação volta e o aviso some.
    expect(regions.every(r => r.textContent === '')).toBe(true)
    expect(screen.getByLabelText('Quanto de dano')).toHaveAccessibleDescription(/^O dano total que você sofreu/)
    expect(screen.getByLabelText('Quanto de dano')).toHaveValue('4')
    expect(screen.getByLabelText('Quanto de dano')).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('10')
  })

  it('tocar no botão tira o sinal digitado: o número segue o botão', () => {
    openKrusk()
    render(<PlayScreen />)
    act('Dano', 'Quanto de dano', '9')
    openHpSheet('damage')
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '-4' } })
    fireEvent.click(screen.getByRole('button', { name: 'Cura' }))
    expect(screen.getByLabelText('Quanto de cura')).toHaveValue('4')
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('9')
  })

  it('texto que não é número apaga o "Aplicar" e diz o que digitar', () => {
    openKrusk()
    render(<PlayScreen />)
    openHpSheet('damage')
    const regions = liveRegions()
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '2,5' } })
    expect(screen.getByRole('button', { name: 'Aplicar' })).toHaveAttribute('aria-disabled', 'true')
    // Numa região viva que já existia antes do aviso: o leitor de tela ouve por que não aplica.
    const problem = screen.getByText('Digite só o número, com − na frente para dano ou + para cura.')
    expect(regions.some(r => r.contains(problem))).toBe(true)
  })

  it('resistência marca a metade (para baixo)', () => {
    openKrusk()
    render(<PlayScreen />)
    openHpSheet('damage')
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '7' } })
    fireEvent.click(screen.getByLabelText(/resistência/))
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('11')
  })

  it('cura não passa do máximo', () => {
    openKrusk()
    render(<PlayScreen />)
    act('Dano', 'Quanto de dano', '6')
    act('Cura', 'Quanto de cura', '20')
    expect(hpValue()).toHaveTextContent('14')
  })

  it('PV temporários: com reserva, pergunta com quais ficar', () => {
    openKrusk()
    render(<PlayScreen />)
    act('PV temporários', 'Quantos PV temporários', '3')
    expect(usePlayStore.getState().state?.tempHp).toBe(3)
    expect(sheetOpen()).toBe(false)
    openHpSheet('heal')
    fireEvent.click(screen.getByRole('button', { name: 'PV temporários' }))
    fireEvent.change(screen.getByLabelText('Quantos PV temporários'), { target: { value: '8' } })
    expect(screen.queryByRole('button', { name: 'Aplicar' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Ficar com 8 (maior)' }))
    expect(usePlayStore.getState().state?.tempHp).toBe(8)
    expect(sheetOpen()).toBe(false)
  })

  it('"foi crítico" só aparece a 0 PV', () => {
    openKrusk()
    render(<PlayScreen />)
    openHpSheet('damage')
    expect(screen.queryByLabelText(/acerto crítico/)).toBeNull()
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '14' } })
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(usePlayStore.getState().state?.lifeState).toBe('dying')
    // A 0 PV, o "−" continua no topo.
    openHpSheet('damage')
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '1' } })
    fireEvent.click(screen.getByLabelText(/acerto crítico/))
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(usePlayStore.getState().state?.deathSaves.failures).toBe(2)
  })

  it('nocaute: a caixa só com o personagem consciente, e o golpe que leva a 0 PV deixa estável', () => {
    openKrusk()
    render(<PlayScreen />)
    openHpSheet('damage')
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '14' } })
    fireEvent.click(screen.getByLabelText('Fui nocauteado (o atacante escolheu, corpo a corpo, pág. 200)'))
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(usePlayStore.getState().state?.lifeState).toBe('stable')
    openHpSheet('damage')
    expect(screen.queryByLabelText(/Fui nocauteado/)).toBeNull()
  })

  it('nocaute com dano massivo: a morte instantânea vem antes (decisão de 2026-10-25)', () => {
    openKrusk()
    render(<PlayScreen />)
    openHpSheet('damage')
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '28' } })
    fireEvent.click(screen.getByLabelText(/Fui nocauteado/))
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(usePlayStore.getState().state?.lifeState).toBe('dead')
    // Morto, o "−" e o "+" saem do topo: só o "Fui revivido" vale.
    expect(screen.queryByRole('button', { name: 'Registrar dano' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Registrar cura' })).toBeNull()
  })

  it('± PV máximo: Ajuda +5 sobe o máximo e o atual, "encerrar" volta, e o desfazer devolve', () => {
    openKrusk()
    render(<PlayScreen />)
    openHpSheet('heal')
    // Discreto: o campo só aparece depois do toque.
    expect(screen.queryByLabelText('Quanto muda o PV máximo')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '± PV máximo' }))
    fireEvent.change(screen.getByLabelText('Quanto muda o PV máximo'), { target: { value: '5' } })
    fireEvent.click(screen.getByRole('button', { name: '+ Aumentar' }))
    expect(hpValue()).toHaveTextContent('19')
    expect(screen.getByTestId('vitals-hp')).toHaveTextContent('/ 19')
    expect(screen.getByText('(máx. +5)')).toBeInTheDocument()
    expect(screen.queryByLabelText('Quanto muda o PV máximo')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'encerrar' }))
    expect(hpValue()).toHaveTextContent('14')
    expect(usePlayStore.getState().state!.maxHpAdjustment).toBe(0)

    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer a última mudança' }))
    expect(usePlayStore.getState().state!.maxHpAdjustment).toBe(5)
    expect(hpValue()).toHaveTextContent('19')
  })
})

// Controle que some (ou se desabilita) com a própria ação não larga o foco no body.
describe('HpPanel — o foco', () => {
  it('"Ficar com" dos PV temporários: a folha fecha, e o foco volta ao "+" que a abriu', () => {
    openKrusk()
    render(<PlayScreen />)
    act('PV temporários', 'Quantos PV temporários', '3')
    const plus = screen.getByRole('button', { name: 'Registrar cura' })
    openHpSheet('heal')
    fireEvent.click(screen.getByRole('button', { name: 'PV temporários' }))
    fireEvent.change(screen.getByLabelText('Quantos PV temporários'), { target: { value: '8' } })
    const replace = screen.getByRole('button', { name: 'Ficar com 8 (maior)' })
    replace.focus()
    fireEvent.click(replace)
    expect(usePlayStore.getState().state?.tempHp).toBe(8)
    expect(plus).toHaveFocus()
  })

  it('± PV máximo: "+ Aumentar" fecha o campo e "encerrar" some, e o foco vai ao "± PV máximo"', () => {
    openKrusk()
    render(<PlayScreen />)
    openHpSheet('heal')
    const toggle = screen.getByRole('button', { name: '± PV máximo' })
    fireEvent.click(toggle)
    fireEvent.change(screen.getByLabelText('Quanto muda o PV máximo'), { target: { value: '5' } })
    const raise = screen.getByRole('button', { name: '+ Aumentar' })
    raise.focus()
    fireEvent.click(raise)
    expect(usePlayStore.getState().state!.maxHpAdjustment).toBe(5)
    expect(toggle).toHaveFocus()
    // O ajuste não fecha a folha: ele é uma correção, não o dano nem a cura.
    expect(sheetOpen()).toBe(true)

    const end = screen.getByRole('button', { name: 'encerrar' })
    end.focus()
    fireEvent.click(end)
    expect(usePlayStore.getState().state!.maxHpAdjustment).toBe(0)
    expect(toggle).toHaveFocus()
  })
})

describe('HpPanel — o campo no celular e no computador', () => {
  afterEach(() => Reflect.deleteProperty(window, 'matchMedia'))

  /** Simula o ponteiro principal: grosso (dedo, celular e tablet) ou fino (mouse). */
  function pointer(kind: 'coarse' | 'fine') {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({ matches: query === `(pointer: ${kind})` }),
    })
  }

  it('ponteiro grosso: placeholder e dica sem sinal, levando aos botões; o atalho com sinal continua valendo', () => {
    pointer('coarse')
    openKrusk()
    render(<PlayScreen />)
    openHpSheet('damage')
    const field = screen.getByRole('textbox', { name: 'Quanto de dano' })
    expect(field).toHaveAttribute('placeholder', '0')
    // O teclado numérico do iPhone não tem sinal: nenhum texto do painel pede o "−7" ou o "+5".
    expect(field.closest('form')).not.toHaveTextContent(/[−+]\d/)
    fireEvent.change(field, { target: { value: 'sete' } })
    expect(screen.getByText('Digite só o número.')).toBeInTheDocument()
    fireEvent.change(field, { target: { value: '3' } })
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('11')

    // "+2" aberto pelo "−" é cura: o atalho do teclado do computador vale no celular também.
    openHpSheet('damage')
    fireEvent.change(screen.getByRole('textbox', { name: 'Quanto de dano' }), { target: { value: '+2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('13')

    // Sem botão escolhido, a dica leva aos botões.
    openHpSheet('damage')
    fireEvent.click(screen.getByRole('button', { name: 'Dano' }))
    const neutral = screen.getByRole('textbox', { name: 'Dano ou cura' })
    expect(neutral).toHaveAttribute('placeholder', '0')
    expect(neutral).toHaveAccessibleDescription('Escolha Dano, Cura ou PV temporários e digite o valor.')
    expect(neutral.closest('form')).not.toHaveTextContent(/[−+]\d/)
  })

  it('ponteiro fino: continua ensinando o atalho −7 / +5', () => {
    pointer('fine')
    openKrusk()
    render(<PlayScreen />)
    openHpSheet('damage')
    fireEvent.click(screen.getByRole('button', { name: 'Dano' }))
    const field = screen.getByRole('textbox', { name: 'Dano ou cura (−7 é dano, +5 é cura)' })
    expect(field).toHaveAttribute('placeholder', '−7 ou +5')
    expect(field).toHaveAccessibleDescription('Escolha Dano ou Cura, ou digite com o sinal: −7 é dano, +5 é cura.')
    fireEvent.change(field, { target: { value: 'sete' } })
    expect(screen.getByText('Digite só o número, com − na frente para dano ou + para cura.')).toBeInTheDocument()
  })
})
// ── O tipo do dano e as defesas (p. 199) ─────────────────────────────────────

describe('HpPanel — o tipo do dano', () => {
  /** Tielle: a ficha completa de tiefling (Resistência Infernal, p. 43), 13 PV. */
  const openTiefling = () => openDraft({ ...structuredClone(COMPLETE_DRAFT), name: 'Tielle', race: 'tiefling' })
  const typeGroup = (name = 'Tipo do dano') => within(screen.getByRole('group', { name }))

  it('o tiefling vê os chips (Fogo e Outro tipo); quem não tem defesa, não', () => {
    openKrusk()
    const { unmount } = render(<PlayScreen />)
    openHpSheet('damage')
    expect(screen.queryByRole('group', { name: 'Tipo do dano' })).toBeNull()
    expect(screen.queryByRole('button', { name: '+ outra parcela' })).toBeNull()
    unmount()
    resetPlay()

    openTiefling()
    render(<PlayScreen />)
    openHpSheet('damage')
    expect(typeGroup().getAllByRole('button').map(b => b.textContent)).toEqual(['Fogo', 'Outro tipo'])
  })

  it('Fogo + 13: 6, com o aviso da origem; o desfazer volta o PV', () => {
    openTiefling()
    render(<PlayScreen />)
    expect(hpValue()).toHaveTextContent('13')
    openHpSheet('damage')
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '13' } })
    fireEvent.click(typeGroup().getByRole('button', { name: 'Fogo' }))
    expect(typeGroup().getByRole('button', { name: 'Fogo' })).toHaveAttribute('aria-pressed', 'true')
    // A linha embaixo dos chips diz o que o tipo vai fazer.
    expect(screen.getByText('Resistência a fogo (Resistência Infernal)')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('7')
    expect(screen.getByText(/Resistência a fogo \(Resistência Infernal\): 13 → 6\./)).toBeInTheDocument()
    // Aplicado, o tipo não fica marcado para o próximo dano.
    openHpSheet('damage')
    expect(typeGroup().getByRole('button', { name: 'Fogo' })).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer a última mudança' }))
    expect(hpValue()).toHaveTextContent('13')
  })

  it('sem chip escolhido ou com "Outro tipo", nada é automático', () => {
    openTiefling()
    render(<PlayScreen />)
    act('Dano', 'Quanto de dano', '4')
    expect(hpValue()).toHaveTextContent('9')
    openHpSheet('damage')
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '4' } })
    fireEvent.click(typeGroup().getByRole('button', { name: 'Outro tipo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('5')
  })

  it('duas parcelas somam certo: 4 de outro tipo + 7 de fogo tiram 7 (4 + 3)', () => {
    openTiefling()
    render(<PlayScreen />)
    openHpSheet('damage')
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '4' } })
    fireEvent.click(typeGroup().getByRole('button', { name: 'Outro tipo' }))
    fireEvent.click(screen.getByRole('button', { name: '+ outra parcela' }))
    fireEvent.change(screen.getByLabelText('Quanto de dano da 2ª parcela'), { target: { value: '7' } })
    fireEvent.click(typeGroup('Tipo da 2ª parcela').getByRole('button', { name: 'Fogo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('6')
    expect(screen.getByText(/Dano somado: 4 \+ 3 = 7\./)).toBeInTheDocument()
    expect(screen.getByText(/Resistência a fogo \(Resistência Infernal\): 7 → 3\./)).toBeInTheDocument()
  })

  it('a 2ª parcela vazia ou com texto que não é número apaga o "Aplicar" e diz por quê, numa região viva montada vazia', () => {
    openTiefling()
    render(<PlayScreen />)
    openHpSheet('damage')
    const main = screen.getByLabelText('Quanto de dano')
    fireEvent.change(main, { target: { value: '4' } })
    const regions = liveRegions()
    expect(regions.every(r => r.textContent === '')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: '+ outra parcela' }))
    // Vazia, com o valor principal digitado: quem a abriu por engano fica sabendo como seguir.
    expect(screen.getByRole('button', { name: 'Aplicar' })).toHaveAttribute('aria-disabled', 'true')
    const empty = screen.getByText('Digite a 2ª parcela ou toque em "Tirar a 2ª parcela".')
    expect(regions.some(r => r.contains(empty))).toBe(true)
    const second = screen.getByLabelText('Quanto de dano da 2ª parcela')
    expect(second).toHaveAccessibleDescription('Digite a 2ª parcela ou toque em "Tirar a 2ª parcela".')
    expect(second).not.toHaveAttribute('aria-invalid')
    fireEvent.change(second, { target: { value: 'três' } })
    const problem = screen.getByText('Na 2ª parcela, digite só o número.')
    expect(regions.some(r => r.contains(problem))).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('13')
    // Os dois vazios: nada a dizer, como o campo principal vazio.
    fireEvent.change(second, { target: { value: '' } })
    fireEvent.change(main, { target: { value: '' } })
    expect(regions.every(r => r.textContent === '')).toBe(true)
  })

  it('o impedimento da 2ª parcela descreve o campo dela, que fica inválido; o principal continua com a ajuda', () => {
    openTiefling()
    render(<PlayScreen />)
    openHpSheet('damage')
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '4' } })
    fireEvent.click(screen.getByRole('button', { name: '+ outra parcela' }))
    const second = screen.getByLabelText('Quanto de dano da 2ª parcela')
    fireEvent.change(second, { target: { value: 'três' } })
    expect(second).toHaveAccessibleDescription('Na 2ª parcela, digite só o número.')
    expect(second).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Quanto de dano')).toHaveAccessibleDescription(/^O dano total que você sofreu/)
    fireEvent.change(second, { target: { value: '3' } })
    expect(second).not.toHaveAttribute('aria-invalid')
    expect(second).not.toHaveAccessibleDescription('Na 2ª parcela, digite só o número.')
  })

  it('Petrificado sem defesa da ficha continua oferecendo o veneno: imune, não tira PV', () => {
    openKrusk()
    render(<PlayScreen />)
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'petrified'))
    openHpSheet('damage')
    expect(typeGroup().getAllByRole('button').map(b => b.textContent)).toEqual(['Veneno', 'Outro tipo'])
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '9' } })
    fireEvent.click(typeGroup().getByRole('button', { name: 'Veneno' }))
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('14')
    // Sem o tipo: a resistência do Petrificado, metade.
    act('Dano', 'Quanto de dano', '9')
    expect(hpValue()).toHaveTextContent('10')
  })

  it('defesa condicional vira caixa desligada ("Dano de magia?"), mesmo sem chips quando vale para todo dano', () => {
    openKrusk()
    usePlayStore.setState(s => ({
      sheet: s.sheet && { ...s.sheet, defenses: [{ source: 'Aura de Vigilância', kind: 'resistance', types: 'all', condition: 'de magia' }] },
    }))
    render(<PlayScreen />)
    openHpSheet('damage')
    expect(screen.queryByRole('group', { name: 'Tipo do dano' })).toBeNull()
    const box = screen.getByLabelText('Dano de magia? (Aura de Vigilância)')
    expect(box).not.toBeChecked()
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '6' } })
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('8')
    openHpSheet('damage')
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '6' } })
    fireEvent.click(screen.getByLabelText('Dano de magia? (Aura de Vigilância)'))
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('5')
  })

  it('exceção vira caixa desligada que cancela, só com o tipo que ela alcança', () => {
    openKrusk()
    usePlayStore.setState(s => ({
      sheet: s.sheet && {
        ...s.sheet,
        defenses: [{ source: 'Resistência Demoníaca', kind: 'resistance', types: ['slashing'], exceptWhen: 'arma mágica ou de prata' }],
      },
    }))
    render(<PlayScreen />)
    openHpSheet('damage')
    expect(screen.queryByLabelText(/Arma mágica ou de prata/)).toBeNull()
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '8' } })
    fireEvent.click(typeGroup().getByRole('button', { name: 'Cortante' }))
    fireEvent.click(screen.getByLabelText('Arma mágica ou de prata? (anula Resistência Demoníaca)'))
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(hpValue()).toHaveTextContent('6')
  })

  it('a linha embaixo dos chips só diz o que vai valer: a condicional com a caixa, a de exceção sem a caixa que a cancela', () => {
    openKrusk()
    usePlayStore.setState(s => ({
      sheet: s.sheet && {
        ...s.sheet,
        defenses: [
          { source: 'Avatar da Batalha', kind: 'resistance', types: ['bludgeoning', 'piercing', 'slashing'], condition: 'de ataque não mágico' },
          { source: 'Resistência Demoníaca', kind: 'resistance', types: ['slashing'], exceptWhen: 'arma mágica ou de prata' },
        ],
      },
    }))
    render(<PlayScreen />)
    openHpSheet('damage')
    fireEvent.click(typeGroup().getByRole('button', { name: 'Cortante' }))
    const avatarLine = 'Resistência a concussão, cortante e perfurante de ataque não mágico (Avatar da Batalha)'
    const fiendLine = 'Resistência a cortante, salvo arma mágica ou de prata (Resistência Demoníaca)'
    expect(screen.queryByText(avatarLine)).toBeNull()
    expect(screen.getByText(fiendLine)).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Dano de ataque não mágico? (Avatar da Batalha)'))
    expect(screen.getByText(avatarLine)).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Arma mágica ou de prata? (anula Resistência Demoníaca)'))
    expect(screen.queryByText(fiendLine)).toBeNull()
  })
})

describe('HpPanel — o foco com as parcelas', () => {
  const openTiefling = () => openDraft({ ...structuredClone(COMPLETE_DRAFT), name: 'Tielle', race: 'tiefling' })

  it('"+ outra parcela" e "Tirar a 2ª parcela" passam o foco um ao outro, nunca ao campo', () => {
    openTiefling()
    render(<PlayScreen />)
    openHpSheet('damage')
    const add = screen.getByRole('button', { name: '+ outra parcela' })
    add.focus()
    fireEvent.click(add)
    const remove = screen.getByRole('button', { name: 'Tirar a 2ª parcela' })
    expect(remove).toHaveFocus()
    fireEvent.click(remove)
    expect(screen.queryByLabelText('Quanto de dano da 2ª parcela')).toBeNull()
    expect(screen.getByRole('button', { name: '+ outra parcela' })).toHaveFocus()
  })

  it('aplicado pelo Enter na 2ª parcela ou com o foco num chip, a folha fecha e o foco volta ao "−"', () => {
    openTiefling()
    render(<PlayScreen />)
    const minus = screen.getByRole('button', { name: 'Registrar dano' })
    openHpSheet('damage')
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: '+ outra parcela' }))
    const second = screen.getByLabelText('Quanto de dano da 2ª parcela')
    fireEvent.change(second, { target: { value: '3' } })
    second.focus()
    fireEvent.submit(second)
    expect(hpValue()).toHaveTextContent('8')
    expect(sheetOpen()).toBe(false)
    expect(minus).toHaveFocus()

    openHpSheet('damage')
    fireEvent.change(screen.getByLabelText('Quanto de dano'), { target: { value: '9' } })
    const fire = within(screen.getByRole('group', { name: 'Tipo do dano' })).getByRole('button', { name: 'Fogo' })
    fire.focus()
    fireEvent.click(fire)
    fireEvent.submit(fire)
    expect(hpValue()).toHaveTextContent('4')
    expect(sheetOpen()).toBe(false)
    expect(minus).toHaveFocus()
  })
})
