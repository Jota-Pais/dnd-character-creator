import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { ToggleRow } from '../ToggleRow'

afterEach(() => cleanup())

describe('ToggleRow', () => {
  it('o nome é só o nome, e o convite ou o valor descrevem a linha', () => {
    const { rerender } = render(<ToggleRow name="Força" meta="tocar" pressed={false} onPressedChange={() => {}} />)
    const row = screen.getByRole('button', { name: 'Força' })
    expect(row).toHaveAttribute('aria-pressed', 'false')
    expect(row).toHaveAccessibleDescription('tocar')

    rerender(<ToggleRow name="Força" meta="15" pressed onPressedChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'Força' })).toHaveAttribute('aria-pressed', 'true')
    expect(row).toHaveAccessibleDescription('15')
  })

  it('o toque pede o estado contrário, e o texto de fora também descreve', async () => {
    const change = vi.fn()
    render(
      <>
        <ToggleRow name="Destreza" meta="14" pressed onPressedChange={change} describedBy="final" />
        <span id="final">final 16 (+3)</span>
      </>,
    )
    const row = screen.getByRole('button', { name: 'Destreza' })
    expect(row).toHaveAccessibleDescription('14 final 16 (+3)')
    await userEvent.click(row)
    expect(change).toHaveBeenCalledWith(false)
  })

  it('não tem violação do axe, ligada e desligada', async () => {
    const { container } = render(
      <div>
        <ToggleRow name="Força" meta="15" pressed onPressedChange={() => {}} />
        <ToggleRow name="Destreza" meta="tocar" pressed={false} onPressedChange={() => {}} />
      </div>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
