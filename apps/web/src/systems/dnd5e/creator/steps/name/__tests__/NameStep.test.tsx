import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { axeViolations } from '../../../../../../test/axe'
import { useCharacterStore } from '../../../../stores/characterStore'
import { NameStep } from '../NameStep'

/** Mago 5 com magias escolhidas: mudar o nível as apagaria. */
const wizard: CharacterDraft = {
  ...structuredClone(COMPLETE_DRAFT),
  class: 'wizard',
  level: 5,
  spellChoices: { cantrips: ['fire-bolt', 'light', 'mage-hand', 'prestidigitation'], spells: ['shield', 'sleep'] },
}

function open(draft: CharacterDraft, onContinue = vi.fn()) {
  useCharacterStore.setState({ view: 'wizard', currentId: null, currentStep: 'name', draft: structuredClone(draft) })
  const { container } = render(<NameStep help={false} onContinue={onContinue} pending={[]} />)
  return { onContinue, container }
}

const nameField = () => screen.getByRole('textbox', { name: 'Nome' })
const draft = () => useCharacterStore.getState().draft

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a etapa Nome e nível', () => {
  it('o nome chega com o foco e vai para a ficha; sem nome, o campo é o que falta', async () => {
    open(EMPTY_DRAFT)
    expect(screen.getByRole('heading', { level: 2, name: 'Nome e nível' })).toBeInTheDocument()
    expect(nameField()).toHaveFocus()
    expect(nameField()).toHaveAttribute('data-pending-target')
    expect(nameField()).toHaveAttribute('placeholder', 'Ex.: Borin, Thalindra, Grom')

    await userEvent.type(nameField(), 'Borin')
    expect(draft().name).toBe('Borin')
    expect(nameField()).not.toHaveAttribute('data-pending-target')
  })

  it('o Enter no nome é o "Continuar"', async () => {
    const { onContinue } = open(EMPTY_DRAFT)
    await userEvent.type(nameField(), 'Grom{Enter}')
    expect(onContinue).toHaveBeenCalledTimes(1)
    expect(draft().name).toBe('Grom')
  })

  it('o nível vai de 1 a 20 pelo "−" e pelo "+", direto quando nada depende dele', async () => {
    open(EMPTY_DRAFT)
    const less = screen.getByRole('button', { name: 'Diminuir o nível' })
    const more = screen.getByRole('button', { name: 'Aumentar o nível' })
    expect(less).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(less)
    expect(draft().level).toBe(1)

    await userEvent.click(more)
    await userEvent.click(more)
    expect(draft().level).toBe(3)
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(within(screen.getByRole('group', { name: 'Nível' })).getByText('3')).toBeInTheDocument()
  })

  it('com o que o nível apaga, a troca pergunta antes: "Manter" não muda nada, e o foco volta ao botão', async () => {
    open(wizard)
    const more = screen.getByRole('button', { name: 'Aumentar o nível' })
    await userEvent.click(more)
    const question = screen.getByRole('alertdialog', { name: 'Mudar para o 6º nível?' })
    expect(question).toHaveAccessibleDescription('Mudar o nível apaga o que depende dele: as magias escolhidas.')
    expect(within(question).getByRole('button', { name: 'Manter o 5º' })).toHaveFocus()

    await userEvent.click(within(question).getByRole('button', { name: 'Manter o 5º' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().level).toBe(5)
    expect(draft().spellChoices.spells).toEqual(['shield', 'sleep'])
    expect(more).toHaveFocus()
  })

  it('"Mudar o nível" muda e apaga; a próxima troca, sem nada a perder, não pergunta', async () => {
    open(wizard)
    const more = screen.getByRole('button', { name: 'Aumentar o nível' })
    await userEvent.click(more)
    await userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Mudar o nível' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().level).toBe(6)
    expect(draft().spellChoices).toEqual({ cantrips: [], spells: [] })
    expect(more).toHaveFocus()

    await userEvent.click(more)
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().level).toBe(7)
  })

  it('o Esc também mantém o nível', async () => {
    open(wizard)
    await userEvent.click(screen.getByRole('button', { name: 'Diminuir o nível' }))
    expect(screen.getByRole('alertdialog', { name: 'Mudar para o 4º nível?' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().level).toBe(5)
  })

  it('não tem violação do axe, com e sem a pergunta', async () => {
    const { container } = open(wizard)
    expect(await axeViolations(container)).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Aumentar o nível' }))
    expect(await axeViolations(container)).toEqual([])
  })
})
