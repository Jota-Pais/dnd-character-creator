import { describe, it, expect, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { SlotToggle } from '../SlotToggle'

afterEach(() => {
  cleanup()
})

function Slots() {
  const [used, setUsed] = useState({ action: false, movement: true })
  return (
    <div role="group" aria-label="Neste turno">
      <SlotToggle
        label="Ação"
        value="+1"
        pressed={used.action}
        onPressedChange={action => setUsed(u => ({ ...u, action }))}
        aria-label={`Ação: ${used.action ? 'usada' : 'livre'}, mais 1 ação neste turno`}
        data-testid="turn-action"
      />
      <SlotToggle label="Movimento" value="9 m" pressed={used.movement} onPressedChange={movement => setUsed(u => ({ ...u, movement }))} />
    </div>
  )
}

describe('SlotToggle', () => {
  it('a casa mostra o rótulo e a linha de baixo, e o estado sai no aria-pressed', async () => {
    const { container } = render(<Slots />)
    const action = screen.getByRole('button', { name: 'Ação: livre, mais 1 ação neste turno' })
    expect(action).toHaveAttribute('aria-pressed', 'false')
    expect(action).toHaveAttribute('data-testid', 'turn-action')
    expect(action).toHaveTextContent('Ação +1')
    // Sem o nome por extenso, o nome é o que se vê.
    expect(screen.getByRole('button', { name: 'Movimento 9 m' })).toHaveAttribute('aria-pressed', 'true')
    expect(await axeViolations(container)).toEqual([])
  })

  it('o toque marca e desmarca, e o foco fica nela', async () => {
    render(<Slots />)
    const movement = screen.getByRole('button', { name: /^Movimento/ })
    await userEvent.click(movement)
    expect(movement).toHaveAttribute('aria-pressed', 'false')
    expect(movement).toHaveFocus()
    await userEvent.keyboard(' ')
    expect(movement).toHaveAttribute('aria-pressed', 'true')
  })
})
