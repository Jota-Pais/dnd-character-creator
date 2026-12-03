import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { WizardFooter } from '../WizardFooter'

afterEach(() => {
  cleanup()
})

describe('WizardFooter', () => {
  it('sem pendência: o "Voltar" e o botão de ouro, sem linha de falta', async () => {
    const onPrimary = vi.fn()
    const onBack = vi.fn()
    render(<WizardFooter primaryLabel="Continuar" onPrimary={onPrimary} onBack={onBack} />)
    expect(screen.queryByText(/^Falta:/)).toBeNull()
    const primary = screen.getByRole('button', { name: 'Continuar' })
    expect(primary).toHaveAttribute('data-variant', 'primary')
    expect(primary).not.toHaveAttribute('aria-describedby')
    await userEvent.click(primary)
    expect(onPrimary).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('com pendência: a primeira por extenso, e o botão de ouro continua vivo, com ela na descrição', async () => {
    const onPrimary = vi.fn()
    render(<WizardFooter pending="escolher mais 1 perícia" primaryLabel="Continuar" onPrimary={onPrimary} onBack={() => {}} />)
    expect(screen.getByText('Falta: escolher mais 1 perícia')).toBeInTheDocument()
    const primary = screen.getByRole('button', { name: 'Continuar' })
    expect(primary).toHaveAccessibleDescription('Falta: escolher mais 1 perícia')
    expect(primary).not.toHaveAttribute('aria-disabled')
    await userEvent.click(primary)
    expect(onPrimary).toHaveBeenCalledTimes(1)
  })

  it('o botão de ouro e o "Voltar" levam o rótulo que a tela dá', () => {
    render(<WizardFooter primaryLabel="Voltar à Revisão" onPrimary={() => {}} onBack={() => {}} backLabel="Voltar aos personagens" />)
    expect(screen.getByRole('button', { name: 'Voltar à Revisão' })).toHaveAttribute('data-variant', 'primary')
    expect(screen.getByRole('button', { name: 'Voltar aos personagens' })).toHaveAttribute('data-variant', 'ghost')
  })

  it('não tem violação do axe', async () => {
    const { container } = render(
      <>
        <main>
          <p>Corpo da etapa</p>
        </main>
        <WizardFooter pending="escolher mais 1 perícia" primaryLabel="Continuar" onPrimary={() => {}} onBack={() => {}} />
      </>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
