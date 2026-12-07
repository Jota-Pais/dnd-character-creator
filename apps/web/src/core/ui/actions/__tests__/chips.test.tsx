import { describe, it, expect, vi, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { Chip } from '../Chip'
import { FavoriteToggle } from '../FavoriteToggle'

afterEach(() => {
  cleanup()
})

describe('Chip', () => {
  it('sem toque, só mostra: nenhum botão, com o tom em data-tone', async () => {
    const { container } = render(<Chip tone="warning">Caído</Chip>)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText('Caído').closest('[data-tone]')).toHaveAttribute('data-tone', 'warning')
    expect(await axeViolations(container)).toEqual([])
  })

  it('tocável, é um botão com o nome que diz aonde leva', async () => {
    const onClick = vi.fn()
    const { container } = render(
      <Chip tone="accent" onClick={onClick} label="Fúria: ver os efeitos ativos" data-testid="chip-furia">
        Fúria
      </Chip>,
    )
    const chip = screen.getByRole('button', { name: 'Fúria: ver os efeitos ativos' })
    expect(chip).toHaveAttribute('data-tone', 'accent')
    expect(chip).toHaveAttribute('data-testid', 'chip-furia')
    expect(chip).not.toHaveAttribute('aria-pressed')
    await userEvent.click(chip)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(await axeViolations(container)).toEqual([])
  })

  it('o que liga e desliga leva aria-pressed, e o nome não muda com o estado', async () => {
    function Inspiration() {
      const [on, setOn] = useState(false)
      return <Chip pressed={on} onClick={() => setOn(v => !v)}>Inspiração</Chip>
    }
    const { container } = render(<Inspiration />)
    const chip = screen.getByRole('button', { name: 'Inspiração' })
    expect(chip).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(chip)
    expect(screen.getByRole('button', { name: 'Inspiração' })).toHaveAttribute('aria-pressed', 'true')
    expect(await axeViolations(container)).toEqual([])
  })

  it('com a ação ao lado, são dois botões na mesma pílula, cada um com o seu nome', async () => {
    const open = vi.fn()
    const end = vi.fn()
    const { container } = render(
      <Chip tone="info" onClick={open} label="Concentrado em Bênção: ver a concentração" action={{ label: 'encerrar', ariaLabel: 'Encerrar a concentração em Bênção', onClick: end }}>
        Concentrado: Bênção
      </Chip>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Concentrado em Bênção: ver a concentração' }))
    await userEvent.click(screen.getByRole('button', { name: 'Encerrar a concentração em Bênção' }))
    expect(open).toHaveBeenCalledTimes(1)
    expect(end).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Concentrado: Bênção').closest('[data-tone]')).toHaveAttribute('data-tone', 'info')
    expect(await axeViolations(container)).toEqual([])
  })

  it('a ação ao lado também vale no chip que só mostra', async () => {
    const end = vi.fn()
    render(<Chip tone="info" action={{ label: 'encerrar', onClick: end }}>Concentrado: Bênção</Chip>)
    expect(screen.getAllByRole('button')).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'encerrar' }))
    expect(end).toHaveBeenCalledTimes(1)
  })
})

describe('FavoriteToggle', () => {
  it('é a estrela com aria-pressed e o nome fixo "Favorito: …"; o toque troca o estado', async () => {
    function Line() {
      const [on, setOn] = useState(false)
      return <FavoriteToggle name="Furtividade" pressed={on} onPressedChange={setOn} />
    }
    const { container } = render(<Line />)
    const star = screen.getByRole('button', { name: 'Favorito: Furtividade' })
    expect(star).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(star)
    expect(star).toHaveAttribute('aria-pressed', 'true')
    expect(star).toHaveFocus()
    await userEvent.keyboard('[Space]')
    expect(star).toHaveAttribute('aria-pressed', 'false')
    expect(await axeViolations(container)).toEqual([])
  })
})
