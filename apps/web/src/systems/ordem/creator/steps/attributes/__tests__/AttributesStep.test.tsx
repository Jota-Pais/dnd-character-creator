import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getCreatorStepPending } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { ordemDraft } from '@rpg/rules/test/ordemFixtures'
import { focusPendingTarget } from '../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../test/axe'
import { useOrdemStore } from '../../../../stores/characterStore'
import { AttributesStep } from '../AttributesStep'

interface OpenOptions {
  help?: boolean
  /** O que falta na etapa; sem ele, o que o motor diz da ficha. */
  pending?: string[]
}

function open(draft: OrdemCharacterDraft, { help = false, pending }: OpenOptions = {}) {
  useOrdemStore.setState({ view: 'wizard', currentId: null, currentStep: 'attributes', draft: structuredClone(draft) })
  return render(<AttributesStep help={help} onContinue={vi.fn()} pending={pending ?? getCreatorStepPending(draft, 'attributes')} />)
}

const BALANCED = { agility: 2, strength: 1, intellect: 2, presence: 2, vigor: 2 }

const draft = () => useOrdemStore.getState().draft
const button = (name: string) => screen.getByRole('button', { name })
/** O que sobra dos pontos, no parágrafo à vista (a região viva repete o texto depois de uma mudança). */
const budget = (text: string) => screen.getByText(text, { selector: 'p' })
/** O botão do aumento, pelo começo do nome: o NEX, o título, o escolhido e o estado. */
const increase = (nex: number) => screen.getByRole('button', { name: new RegExp(`^NEX ${nex}% Aumento de atributo`) })
const increasePanel = (nex: number) => within(document.getElementById(increase(nex).getAttribute('aria-controls')!)!)

beforeEach(() => {
  localStorage.clear()
  useOrdemStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a etapa Atributos', () => {
  it('distribui os pontos até o limite: o "+" apaga no 3, com o motivo, e o que sobra muda', async () => {
    open(ordemDraft())
    // Ao abrir, a etapa não toma o foco.
    expect(document.body).toHaveFocus()
    expect(screen.getByRole('heading', { level: 2, name: 'Distribua os atributos' })).toBeInTheDocument()
    expect(budget('Sobram 4 pontos.')).toBeInTheDocument()

    await userEvent.click(button('Aumentar Agilidade'))
    await userEvent.click(button('Aumentar Agilidade'))
    expect(draft().attributes.agility).toBe(3)
    expect(button('Aumentar Agilidade')).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByText('3 é o máximo na criação.')).toBeInTheDocument()
    // O motivo à vista é dito com o botão apagado, e só com ele.
    expect(button('Aumentar Agilidade')).toHaveAccessibleDescription('3 é o máximo na criação.')
    expect(button('Diminuir Agilidade')).toHaveAccessibleDescription('')
    expect(budget('Sobram 2 pontos.')).toBeInTheDocument()
    await userEvent.click(button('Aumentar Agilidade'))
    expect(draft().attributes.agility).toBe(3)

    await userEvent.click(button('Aumentar Força'))
    await userEvent.click(button('Aumentar Força'))
    expect(budget('Todos os pontos distribuídos. Para subir um atributo, tire de outro.')).toBeInTheDocument()
    // Sem pontos, o "+" se apaga sem linha própria: o que sobra, em cima, já diz, e é o motivo dele.
    expect(button('Aumentar Intelecto')).toHaveAttribute('aria-disabled', 'true')
    expect(button('Aumentar Intelecto')).toHaveAccessibleDescription('Todos os pontos distribuídos. Para subir um atributo, tire de outro.')
    expect(screen.getAllByText('3 é o máximo na criação.')).toHaveLength(2)
    await userEvent.click(button('Aumentar Intelecto'))
    expect(draft().attributes.intellect).toBe(1)
  })

  it('um atributo em 0 dá mais um ponto, e o "−" dos outros para no 1, com o motivo', async () => {
    open(ordemDraft({ attributes: { agility: 3, strength: 3, intellect: 1, presence: 1, vigor: 1 } }))
    await userEvent.click(button('Diminuir Vigor'))
    expect(draft().attributes.vigor).toBe(0)
    expect(button('Diminuir Vigor')).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByText('0 é o mínimo.')).toBeInTheDocument()
    expect(button('Diminuir Vigor')).toHaveAccessibleDescription('0 é o mínimo.')
    expect(budget('Sobra 1 ponto.')).toBeInTheDocument()
    expect(button('Diminuir Presença')).toHaveAttribute('aria-disabled', 'true')
    expect(button('Diminuir Presença')).toHaveAccessibleDescription('Só um atributo pode ficar em 0, e Vigor já está.')
    expect(screen.getAllByText('Só um atributo pode ficar em 0, e Vigor já está.')).toHaveLength(2)

    await userEvent.click(button('Aumentar Intelecto'))
    expect(draft().attributes).toEqual({ agility: 3, strength: 3, intellect: 2, presence: 1, vigor: 0 })
    expect(budget('Todos os pontos distribuídos. Para subir um atributo, tire de outro.')).toBeInTheDocument()
  })

  it('o aumento do NEX 20% aparece e some com o NEX; o escolhido fica guardado numa nota', async () => {
    open(ordemDraft({ attributes: { ...BALANCED }, nex: 15 }))
    expect(screen.queryByRole('heading', { name: 'Aumentos de atributo' })).toBeNull()

    act(() => useOrdemStore.getState().setNex(20))
    expect(screen.getByRole('heading', { name: 'Aumentos de atributo' })).toBeInTheDocument()
    expect(increase(20)).toHaveAttribute('aria-expanded', 'true')
    expect(increase(20)).toHaveAccessibleName('NEX 20% Aumento de atributo escolha 1')
    expect(screen.getAllByText('final')).toHaveLength(5)

    await userEvent.click(increasePanel(20).getByRole('radio', { name: 'Força' }))
    expect(draft().attributeIncreaseChoices).toEqual(['strength'])
    // Completa, a seção fecha, e o foco vai ao botão dela: a pílula tocada sumiu.
    expect(increase(20)).toHaveFocus()
    expect(increase(20)).toHaveAttribute('aria-expanded', 'false')
    expect(increase(20)).toHaveAccessibleName('NEX 20% Aumento de atributo +1 em Força feito')

    act(() => useOrdemStore.getState().setNex(15))
    expect(screen.queryByRole('button', { name: /^NEX 20%/ })).toBeNull()
    expect(screen.queryAllByText('final')).toHaveLength(0)
    expect(screen.getByText('O aumento do NEX 20% (Força) fica guardado e só vale quando o NEX chegar lá.')).toBeInTheDocument()
    expect(draft().attributeIncreaseChoices).toEqual(['strength'])
  })

  it('sem a escolha, baixar o NEX tira a seção inteira', () => {
    open(ordemDraft({ attributes: { ...BALANCED }, nex: 20 }))
    expect(increase(20)).toBeInTheDocument()
    act(() => useOrdemStore.getState().setNex(15))
    expect(screen.queryByRole('heading', { name: 'Aumentos de atributo' })).toBeNull()
  })

  it('o +1 que passaria de 5 fica apagado, com o motivo', async () => {
    open(ordemDraft({ nex: 80, attributes: { agility: 3, strength: 3, intellect: 1, presence: 1, vigor: 1 }, attributeIncreaseChoices: ['agility', 'agility'] }))
    const third = increasePanel(80)
    const agility = third.getByRole('radio', { name: 'Agilidade' })
    expect(agility).toHaveAttribute('aria-disabled', 'true')
    expect(agility).toHaveAccessibleDescription('Com +1, passaria de 5, o teto dos aumentos.')
    await userEvent.click(agility)
    expect(draft().attributeIncreaseChoices).toEqual(['agility', 'agility'])
    await userEvent.click(third.getByRole('radio', { name: 'Vigor' }))
    expect(draft().attributeIncreaseChoices).toEqual(['agility', 'agility', 'vigor'])
  })

  it('o "Resolver agora": os pontos levam ao primeiro botão livre; distribuídos, ao aumento que falta', () => {
    open(ordemDraft())
    expect(focusPendingTarget()).toBe(true)
    expect(button('Diminuir Agilidade')).toHaveFocus()
    cleanup()

    open(ordemDraft({ attributes: { ...BALANCED }, nex: 20 }))
    expect(focusPendingTarget()).toBe(true)
    expect(increasePanel(20).getByRole('radio', { name: 'Agilidade' })).toHaveFocus()
    cleanup()

    // Sem pendência, nada se marca.
    open(ordemDraft({ attributes: { ...BALANCED }, nex: 20, attributeIncreaseChoices: ['strength'] }))
    expect(document.querySelector('[data-pending-target]')).toBeNull()
  })

  it('com a Ajuda: a faixa e, em cada atributo, a rolagem e o que ele soma na ficha', () => {
    open(ordemDraft({ attributes: { ...BALANCED }, class: 'combatant', nex: 5 }), { help: true })
    expect(screen.getByText('Ajuda ligada.')).toBeInTheDocument()
    expect(screen.getByText(/^Num teste, você rola um d20 por ponto do atributo/)).toBeInTheDocument()
    expect(screen.getByText('Soma 2 nos PV do início e de cada novo NEX. Com Combatente, no NEX 5%, a fórmula da classe dá 28 PV.')).toBeInTheDocument()
    expect(screen.getByText('Carga de 5 espaços. Soma 1 no dano corpo a corpo e com armas de arremesso.')).toBeInTheDocument()
  })

  it('não tem violação do axe: em branco com a pendência, com a Ajuda e o teto, e com dois em 0', async () => {
    const blank = open(ordemDraft())
    expect(await axeViolations(blank.container)).toEqual([])
    cleanup()
    const capped = open(
      ordemDraft({ nex: 80, class: 'occultist', attributes: { agility: 3, strength: 3, intellect: 1, presence: 1, vigor: 1 }, attributeIncreaseChoices: ['agility', 'agility'] }),
      { help: true },
    )
    expect(await axeViolations(capped.container)).toEqual([])
    cleanup()
    const zeros = open(ordemDraft({ attributes: { agility: 0, strength: 0, intellect: 3, presence: 3, vigor: 3 } }))
    expect(await axeViolations(zeros.container)).toEqual([])
  }, 30_000)
})
