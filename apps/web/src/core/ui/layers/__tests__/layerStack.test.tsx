import { describe, it, expect, afterEach, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Sheet } from '../Sheet'
import { useScreenEscape } from '../layerStack'

afterEach(() => {
  cleanup()
})

/** Uma tela com o Esc dela, um campo de texto e uma folha que abre por cima. */
function Screen({ onEscape }: { onEscape: (() => void) | null }) {
  const [open, setOpen] = useState(false)
  useScreenEscape(onEscape)
  return (
    <>
      <label>
        Nome
        <input />
      </label>
      <button onClick={() => setOpen(true)}>Etapas</button>
      {open && (
        <Sheet title="Etapas" onClose={() => setOpen(false)}>
          <p>As etapas da ficha.</p>
        </Sheet>
      )}
    </>
  )
}

describe('useScreenEscape', () => {
  it('o Esc da tela faz o voltar dela', async () => {
    const onEscape = vi.fn()
    render(<Screen onEscape={onEscape} />)
    await userEvent.keyboard('{Escape}')
    expect(onEscape).toHaveBeenCalledTimes(1)
  })

  it('com uma folha aberta, o Esc fecha só a folha', async () => {
    const onEscape = vi.fn()
    render(<Screen onEscape={onEscape} />)
    await userEvent.click(screen.getByRole('button', { name: 'Etapas' }))
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(onEscape).not.toHaveBeenCalled()
    await userEvent.keyboard('{Escape}')
    expect(onEscape).toHaveBeenCalledTimes(1)
  })

  it('no campo de texto, o Esc é do campo', async () => {
    const onEscape = vi.fn()
    render(<Screen onEscape={onEscape} />)
    await userEvent.click(screen.getByRole('textbox', { name: 'Nome' }))
    await userEvent.keyboard('{Escape}')
    expect(onEscape).not.toHaveBeenCalled()
  })

  it('sem função, não registra', async () => {
    const onEscape = vi.fn()
    const { rerender } = render(<Screen onEscape={onEscape} />)
    rerender(<Screen onEscape={null} />)
    await userEvent.keyboard('{Escape}')
    expect(onEscape).not.toHaveBeenCalled()
  })
})
