import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { Button } from '../../actions/Button'
import { ReadyPanel, type ReadyPanelProps } from '../ReadyPanel'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

/** O movimento que o aparelho pede: `reduce` faz o `matchMedia` dizer que sim. */
function motion(preference: 'reduce' | 'no-preference') {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === `(prefers-reduced-motion: ${preference})`, media: query }))
}

function open(props: Partial<ReadyPanelProps> = {}) {
  const onPlay = vi.fn()
  const view = render(
    <ReadyPanel name="Borin" summary="Anão · Guerreiro · nível 1" {...props}>
      <Button variant="primary" block onClick={onPlay}>
        Jogar
      </Button>
    </ReadyPanel>,
  )
  const seal = () => view.container.querySelector('[data-stamp]')
  return { ...view, onPlay, seal }
}

describe('ReadyPanel', () => {
  it('o selo, "Ficha pronta", o nome como título da tela, o resumo e as ações', async () => {
    const { onPlay, seal } = open()
    expect(seal()).not.toBeNull()
    expect(screen.getByText('Ficha pronta')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Borin' })).toBeInTheDocument()
    expect(screen.getByText('Anão · Guerreiro · nível 1')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Jogar' }))
    expect(onPlay).toHaveBeenCalledTimes(1)
  })

  it('sem o carimbo pedido (a volta da impressão), o selo já está no lugar, e o foco fica onde estava', () => {
    const { seal } = open()
    expect(seal()).toHaveAttribute('data-stamp', 'still')
    expect(document.body).toHaveFocus()
  })

  it('na conclusão, o selo carimba uma vez e assenta no fim da animação; o foco vai ao nome', () => {
    motion('no-preference')
    const { seal } = open({ stamp: true, autoFocus: true })
    expect(seal()).toHaveAttribute('data-stamp', 'stamping')
    expect(screen.getByRole('heading', { name: 'Borin' })).toHaveFocus()
    fireEvent.animationEnd(seal()!)
    expect(seal()).toHaveAttribute('data-stamp', 'still')
  })

  it('dá para pular: qualquer toque ou tecla assenta o selo, e a ação vale durante o carimbo', async () => {
    const { seal, onPlay } = open({ stamp: true })
    expect(seal()).toHaveAttribute('data-stamp', 'stamping')
    await userEvent.click(screen.getByRole('button', { name: 'Jogar' }))
    expect(seal()).toHaveAttribute('data-stamp', 'still')
    expect(onPlay).toHaveBeenCalledTimes(1)
    cleanup()

    const again = open({ stamp: true })
    fireEvent.keyDown(document.body, { key: 'Tab' })
    expect(again.seal()).toHaveAttribute('data-stamp', 'still')
  })

  it('com o movimento reduzido, o selo não carimba: nasce no lugar', () => {
    motion('reduce')
    const { seal } = open({ stamp: true })
    expect(seal()).toHaveAttribute('data-stamp', 'still')
  })

  it('o nível do título vem da tela', () => {
    open({ headingLevel: 3 })
    expect(screen.getByRole('heading', { level: 3, name: 'Borin' })).toBeInTheDocument()
  })

  it('não tem violação do axe', async () => {
    const { container } = open({ stamp: true })
    expect(await axeViolations(container)).toEqual([])
  })
})
