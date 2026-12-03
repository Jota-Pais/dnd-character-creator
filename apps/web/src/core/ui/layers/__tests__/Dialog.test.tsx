import { describe, it, expect, afterEach, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { handleBack } from '../../../navigation/back'
import { Dialog } from '../Dialog'

afterEach(() => {
  cleanup()
})

function Harness({ onConfirm = () => {} }: { onConfirm?: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Excluir</button>
      {open && (
        <Dialog
          title="Excluir Borin?"
          text="A ficha e o que foi jogado nela somem deste aparelho e da sua conta."
          confirmLabel="Excluir personagem"
          cancelLabel="Manter"
          onConfirm={() => {
            onConfirm()
            setOpen(false)
          }}
          onCancel={() => setOpen(false)}
        />
      )}
    </>
  )
}

async function openDialog() {
  await userEvent.click(screen.getByRole('button', { name: 'Excluir' }))
  return screen.getByRole('alertdialog', { name: 'Excluir Borin?' })
}

describe('Dialog', () => {
  it('pergunta com o título, explica na descrição e abre com o foco no botão que mantém', async () => {
    render(<Harness />)
    const dialog = await openDialog()
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAccessibleDescription('A ficha e o que foi jogado nela somem deste aparelho e da sua conta.')
    expect(screen.getByRole('button', { name: 'Manter' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Excluir personagem' })).toHaveAttribute('data-variant', 'danger')
  })

  it('o "Manter" fecha sem confirmar e devolve o foco a quem abriu; o verbo confirma', async () => {
    const onConfirm = vi.fn()
    render(<Harness onConfirm={onConfirm} />)
    await openDialog()
    await userEvent.click(screen.getByRole('button', { name: 'Manter' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'Excluir' })).toHaveFocus()
    expect(onConfirm).not.toHaveBeenCalled()

    await openDialog()
    await userEvent.click(screen.getByRole('button', { name: 'Excluir personagem' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('o Esc, a cortina e o voltar do Android mantêm tudo como está', async () => {
    const onConfirm = vi.fn()
    render(<Harness onConfirm={onConfirm} />)
    await openDialog()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('alertdialog')).toBeNull()

    const dialog = await openDialog()
    fireEvent.click(dialog.parentElement!)
    expect(screen.queryByRole('alertdialog')).toBeNull()

    await openDialog()
    act(() => {
      handleBack()
    })
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('o Tab fica entre os dois botões', async () => {
    render(<Harness />)
    await openDialog()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Excluir personagem' })).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Manter' })).toHaveFocus()
  })

  it('em curso (`busy`), os dois botões ficam apagados sem sair do Tab, e nada o fecha', async () => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(
      <Dialog
        title="Sair da conta?"
        text="As fichas saem deste aparelho."
        confirmLabel="Saindo…"
        cancelLabel="Ficar conectado"
        busy
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    )
    const leaving = screen.getByRole('button', { name: 'Saindo…' })
    const stay = screen.getByRole('button', { name: 'Ficar conectado' })
    expect(leaving).toHaveAttribute('aria-disabled', 'true')
    expect(stay).toHaveAttribute('aria-disabled', 'true')
    expect(leaving).not.toBeDisabled()

    await userEvent.click(leaving)
    await userEvent.click(stay)
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.click(screen.getByRole('alertdialog').parentElement!)
    act(() => {
      expect(handleBack()).toBe(true)
    })
    expect(onConfirm).not.toHaveBeenCalled()
    expect(onCancel).not.toHaveBeenCalled()
  })

  it('não tem violação do axe', async () => {
    const { container } = render(
      <main>
        <Dialog
          title="Sair da conta?"
          text="As fichas continuam na conta."
          confirmLabel="Sair"
          cancelLabel="Ficar"
          tone="primary"
          onConfirm={() => {}}
          onCancel={() => {}}
        />
      </main>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
