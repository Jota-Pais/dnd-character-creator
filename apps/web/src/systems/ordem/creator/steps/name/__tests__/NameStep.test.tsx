import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { completeDraft, ordemDraft } from '@rpg/rules/test/ordemFixtures'
import { axeViolations } from '../../../../../../test/axe'
import { useOrdemStore } from '../../../../stores/characterStore'
import { NameStep } from '../NameStep'
import { formatNexStep, getNameStepView, getNexStep, nexAtStep } from '../useNameStepView'

function open(draft: OrdemCharacterDraft, onContinue = vi.fn()) {
  useOrdemStore.setState({ view: 'wizard', currentId: null, currentStep: 'name', draft: structuredClone(draft) })
  const { container } = render(<NameStep help={false} onContinue={onContinue} pending={[]} />)
  return { onContinue, container }
}

const nameField = () => screen.getByRole('textbox', { name: 'Nome' })
const draft = () => useOrdemStore.getState().draft

beforeEach(() => {
  localStorage.clear()
  useOrdemStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a vista da etapa Nome e NEX', () => {
  it('o NEX anda pelos degraus da tabela, do 0% ao 99%', () => {
    expect(getNameStepView(ordemDraft())).toEqual({ name: '', nexStep: 1 })
    expect(formatNexStep(0)).toBe('0%')
    expect(nexAtStep(getNexStep(35))).toBe(35)
    expect(formatNexStep(getNexStep(99))).toBe('99%')
    // Fora da tabela (uma ficha de fora), o degrau de baixo mais perto.
    expect(nexAtStep(getNexStep(37))).toBe(35)
    expect(getNexStep(-5)).toBe(0)
  })
})

describe('a etapa Nome e NEX', () => {
  it('o nome chega com o foco e vai para a ficha; sem nome, o campo é o que falta', async () => {
    open(ordemDraft())
    expect(screen.getByRole('heading', { level: 2, name: 'Nome e NEX' })).toBeInTheDocument()
    expect(nameField()).toHaveFocus()
    expect(nameField()).toHaveAttribute('data-pending-target')
    expect(nameField()).toHaveAttribute('placeholder', 'Ex.: Bianca Alencar, Rafael Torres')

    await userEvent.type(nameField(), 'Bianca')
    expect(draft().name).toBe('Bianca')
    expect(nameField()).not.toHaveAttribute('data-pending-target')
  })

  it('o Enter no nome é o "Continuar"', async () => {
    const { onContinue } = open(ordemDraft())
    await userEvent.type(nameField(), 'Rafael{Enter}')
    expect(onContinue).toHaveBeenCalledTimes(1)
    expect(draft().name).toBe('Rafael')
  })

  it('o "−" e o "+" andam de degrau em degrau, do 0% ao 99%, sem apagar nada', async () => {
    const occultist = completeDraft({ class: 'occultist', nex: 10 })
    open(occultist)
    const group = screen.getByRole('group', { name: 'NEX' })
    expect(within(group).getByText('10%')).toBeInTheDocument()
    const less = screen.getByRole('button', { name: 'Diminuir o NEX' })
    const more = screen.getByRole('button', { name: 'Aumentar o NEX' })

    await userEvent.click(less)
    await userEvent.click(less)
    expect(draft().nex).toBe(0)
    expect(less).toHaveAttribute('aria-disabled', 'true')
    // A trilha escolhida fica na ficha: a etapa dona diz o que deixou de valer.
    expect(draft().trilha).toBe(occultist.trilha)

    await userEvent.click(more)
    await userEvent.click(more)
    await userEvent.click(more)
    expect(draft().nex).toBe(15)
    expect(within(group).getByText('15%')).toBeInTheDocument()
  })

  it('no NEX 99% o "+" se apaga', async () => {
    open(ordemDraft({ nex: 99 }))
    expect(screen.getByRole('button', { name: 'Aumentar o NEX' })).toHaveAttribute('aria-disabled', 'true')
  })

  it('não tem violação do axe', async () => {
    const { container } = open(ordemDraft())
    expect(await axeViolations(container)).toEqual([])
  })
})
