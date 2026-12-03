import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, act, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { handleBack } from '../../../navigation/back'
import { Avatar } from '../../content/Avatar'
import { Menu, type MenuItem } from '../Menu'

afterEach(() => {
  cleanup()
})

function items(onSelect: (label: string) => void = () => {}): MenuItem[] {
  return [
    { label: 'Excluir', danger: true, onSelect: () => onSelect('Excluir') },
    { label: 'Duplicar', onSelect: () => onSelect('Duplicar') },
    { label: 'Exportar', onSelect: () => onSelect('Exportar') },
  ]
}

function renderMenu(onSelect?: (label: string) => void) {
  render(
    <>
      <Menu label="Mais ações: Borin" items={items(onSelect)} header="Borin, guerreiro 1" />
      <button>Depois</button>
    </>,
  )
  return screen.getByRole('button', { name: 'Mais ações: Borin' })
}

const itemNames = () => screen.getAllByRole('menuitem').map(item => item.textContent)

describe('Menu', () => {
  it('o "⋯" abre o menu no primeiro item, com a ação perigosa por último', async () => {
    const trigger = renderMenu()
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('menu')).toBeNull()

    await userEvent.click(trigger)
    const menu = screen.getByRole('menu', { name: 'Mais ações: Borin' })
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(trigger).toHaveAttribute('aria-controls', menu.id)
    expect(itemNames()).toEqual(['Duplicar', 'Exportar', 'Excluir'])
    expect(screen.getByRole('menuitem', { name: 'Excluir' })).toHaveAttribute('data-danger')
    expect(screen.getByRole('menuitem', { name: 'Duplicar' })).toHaveFocus()
    // A informação do topo fica fora dos itens, onde as setas não chegam: é a descrição do menu.
    expect(within(menu).queryByText('Borin, guerreiro 1')).toBeNull()
    expect(screen.getByText('Borin, guerreiro 1')).toBeInTheDocument()
    expect(menu).toHaveAccessibleDescription('Borin, guerreiro 1')
  })

  it('as setas andam e dão a volta; Home e End vão às pontas', async () => {
    const trigger = renderMenu()
    trigger.focus()
    await userEvent.keyboard('{ArrowUp}')
    expect(screen.getByRole('menuitem', { name: 'Excluir' })).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Duplicar' })).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    expect(screen.getByRole('menuitem', { name: 'Excluir' })).toHaveFocus()
    await userEvent.keyboard('{Home}')
    expect(screen.getByRole('menuitem', { name: 'Duplicar' })).toHaveFocus()
    await userEvent.keyboard('{End}')
    expect(screen.getByRole('menuitem', { name: 'Excluir' })).toHaveFocus()
  })

  it('escolher fecha o menu e devolve o foco ao "⋯" antes de a ação rodar', async () => {
    const focusedAtSelect: (Element | null)[] = []
    const onSelect = vi.fn(() => {
      focusedAtSelect.push(document.activeElement)
    })
    const trigger = renderMenu(onSelect)
    await userEvent.click(trigger)
    await userEvent.click(screen.getByRole('menuitem', { name: 'Exportar' }))
    expect(onSelect).toHaveBeenCalledWith('Exportar')
    expect(focusedAtSelect).toEqual([trigger])
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('o Esc e o voltar do Android fecham com o foco no "⋯"', async () => {
    const trigger = renderMenu()
    await userEvent.click(trigger)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
    expect(trigger).toHaveFocus()

    await userEvent.click(trigger)
    act(() => {
      expect(handleBack()).toBe(true)
    })
    expect(screen.queryByRole('menu')).toBeNull()
    expect(trigger).toHaveFocus()
    // Fechado, o menu não segura o voltar.
    expect(handleBack()).toBe(false)
  })

  it('o toque fora fecha; o Tab fecha e segue do "⋯"', async () => {
    const trigger = renderMenu()
    await userEvent.click(trigger)
    await userEvent.click(screen.getByRole('button', { name: 'Depois' }))
    expect(screen.queryByRole('menu')).toBeNull()
    expect(screen.getByRole('button', { name: 'Depois' })).toHaveFocus()

    // O Tab não é recusado: o foco volta ao "⋯" na hora, e o navegador segue dali para o próximo.
    await userEvent.click(trigger)
    const tab = fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Duplicar' }), { key: 'Tab' })
    expect(tab).toBe(true)
    expect(screen.queryByRole('menu')).toBeNull()
    expect(trigger).toHaveFocus()
  })

  it('o "⋯" de novo fecha o menu', async () => {
    const trigger = renderMenu()
    await userEvent.click(trigger)
    await userEvent.click(trigger)
    expect(screen.queryByRole('menu')).toBeNull()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('o da conta abre pelo avatar: o ícone no lugar do "⋯", e o nome no rótulo', async () => {
    render(
      <Menu
        label="Conta: voce@exemplo.com"
        icon={<Avatar>V</Avatar>}
        header="voce@exemplo.com"
        items={[{ label: 'Sair', danger: true, onSelect: () => {} }]}
      />,
    )
    const trigger = screen.getByRole('button', { name: 'Conta: voce@exemplo.com' })
    expect(trigger).toHaveTextContent('V')
    expect(trigger.querySelector('svg')).toBeNull()
    await userEvent.click(trigger)
    expect(screen.getByRole('menuitem', { name: 'Sair' })).toHaveFocus()
  })

  it('não tem violação do axe, aberto', async () => {
    const { container } = render(
      <main>
        <Menu label="Mais ações: Borin" items={items()} header="Borin, guerreiro 1" />
      </main>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Mais ações: Borin' }))
    expect(await axeViolations(container)).toEqual([])
  })
})
