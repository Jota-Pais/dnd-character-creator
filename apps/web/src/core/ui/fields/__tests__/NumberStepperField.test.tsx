import { describe, it, expect, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { axeViolations } from '../../../../test/axe'
import { NumberStepperField } from '../NumberStepperField'

afterEach(() => {
  cleanup()
})

/** A quantidade do rolador livre: o texto digitado, lido entre 1 e 3. */
function Quantity() {
  const [text, setText] = useState('1')
  const parsed = Number.parseInt(text, 10)
  const value = Number.isNaN(parsed) ? 1 : Math.min(3, Math.max(1, parsed))
  return (
    <NumberStepperField
      label="Quantidade"
      text={text}
      onTextChange={setText}
      value={value}
      min={1}
      max={3}
      decreaseLabel="Diminuir quantidade"
      increaseLabel="Aumentar quantidade"
    />
  )
}

describe('NumberStepperField', () => {
  it('é a caixa com o rótulo, entre o "−" e o "+" com nome', async () => {
    const { container } = render(<Quantity />)
    expect(screen.getByLabelText('Quantidade')).toHaveValue('1')
    expect(screen.getByLabelText('Quantidade')).toHaveAttribute('inputmode', 'numeric')
    expect(screen.getByRole('button', { name: 'Diminuir quantidade' })).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('button', { name: 'Aumentar quantidade' })).not.toHaveAttribute('aria-disabled')
    expect(await axeViolations(container)).toEqual([])
  })

  it('o "+" sobe um, diz o número novo e, no limite, se apaga com o foco nele sem fazer nada', () => {
    render(<Quantity />)
    const more = screen.getByRole('button', { name: 'Aumentar quantidade' })
    more.focus()
    fireEvent.click(more)
    expect(screen.getByLabelText('Quantidade')).toHaveValue('2')
    expect(screen.getByText('Quantidade: 2')).toHaveClass('sr-only')
    fireEvent.click(more)
    expect(screen.getByLabelText('Quantidade')).toHaveValue('3')
    expect(more).toHaveAttribute('aria-disabled', 'true')
    expect(more).toHaveFocus()
    fireEvent.click(more)
    expect(screen.getByLabelText('Quantidade')).toHaveValue('3')
  })

  it('o digitado chega com o menos do celular normalizado e não é dito', () => {
    render(<Quantity />)
    fireEvent.change(screen.getByLabelText('Quantidade'), { target: { value: '−2' } })
    expect(screen.getByLabelText('Quantidade')).toHaveValue('-2')
    expect(screen.queryByText(/Quantidade:/)).toBeNull()
  })
})
