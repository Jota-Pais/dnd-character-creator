import { describe, it, expect, afterEach, vi } from 'vitest'
import { createRef } from 'react'
import { render, screen, cleanup, within, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { WizardHeader, type WizardHeaderHandle, type WizardHeaderProps } from '../WizardHeader'

afterEach(() => {
  cleanup()
})

/** O guerreiro na etapa de perícias: 6 de 8 (sem Magias), com 5 das 7 etapas feitas. */
const PROPS: WizardHeaderProps = {
  stepName: 'Perícias e idiomas',
  stepNumber: 6,
  stepCount: 8,
  done: 5,
  total: 7,
  onBack: () => {},
  onOpenSteps: () => {},
  onClose: () => {},
}

describe('WizardHeader', () => {
  it('o título diz a etapa e a posição, e o toque abre a lista de etapas', async () => {
    const onOpenSteps = vi.fn()
    render(<WizardHeader {...PROPS} onOpenSteps={onOpenSteps} />)
    const title = screen.getByRole('button', { name: 'Etapas: Perícias e idiomas, 6 de 8' })
    expect(title).toHaveAttribute('aria-haspopup', 'dialog')
    expect(within(title).getByText('Perícias e idiomas')).toBeInTheDocument()
    expect(within(title).getByText('6 de 8')).toBeInTheDocument()
    await userEvent.click(title)
    expect(onOpenSteps).toHaveBeenCalledTimes(1)
  })

  it('o "←" volta e o "✕" sai para os personagens', async () => {
    const onBack = vi.fn()
    const onClose = vi.fn()
    render(<WizardHeader {...PROPS} onBack={onBack} onClose={onClose} />)
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(onBack).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: 'Fechar e voltar aos personagens' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('a Ajuda só aparece quando a tela a oferece, e diz se está ligada', async () => {
    const onChange = vi.fn()
    const { rerender } = render(<WizardHeader {...PROPS} />)
    expect(screen.queryByRole('button', { name: 'Ajuda' })).toBeNull()
    rerender(<WizardHeader {...PROPS} help={{ on: false, onChange }} />)
    const help = screen.getByRole('button', { name: 'Ajuda' })
    expect(help).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(help)
    expect(onChange).toHaveBeenCalledWith(true)
    rerender(<WizardHeader {...PROPS} help={{ on: true, onChange }} />)
    expect(help).toHaveAttribute('aria-pressed', 'true')
  })

  it('a barra conta as etapas feitas, não a posição, e começa vazia', () => {
    const { rerender } = render(<WizardHeader {...PROPS} stepNumber={2} done={0} />)
    const bar = screen.getByRole('progressbar', { name: 'Etapas feitas' })
    expect(bar).toHaveAttribute('aria-valuemin', '0')
    expect(bar).toHaveAttribute('aria-valuemax', '7')
    expect(bar).toHaveAttribute('aria-valuenow', '0')
    expect(bar).toHaveAttribute('aria-valuetext', '0 de 7 etapas feitas')
    rerender(<WizardHeader {...PROPS} />)
    expect(bar).toHaveAttribute('aria-valuenow', '5')
    expect(bar).toHaveAttribute('aria-valuetext', '5 de 7 etapas feitas')
  })

  it('a tela pode levar o foco ao título, que diz a etapa nova', () => {
    const ref = createRef<WizardHeaderHandle>()
    render(<WizardHeader {...PROPS} ref={ref} />)
    act(() => ref.current?.focusTitle())
    expect(screen.getByRole('button', { name: 'Etapas: Perícias e idiomas, 6 de 8' })).toHaveFocus()
  })

  it('não tem violação do axe', async () => {
    const { container } = render(
      <>
        <WizardHeader {...PROPS} help={{ on: true, onChange: () => {} }} />
        <main>
          <p>Corpo da etapa</p>
        </main>
      </>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
