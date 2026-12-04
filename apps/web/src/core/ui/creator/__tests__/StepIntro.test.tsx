import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { axeViolations } from '../../../../test/axe'
import { StepIntro } from '../StepIntro'

afterEach(() => {
  cleanup()
})

describe('StepIntro', () => {
  it('o pedido da etapa como título, com a linha embaixo', () => {
    render(<StepIntro title="Escolha a classe" lead="A classe define o que você faz no grupo e como luta." />)
    expect(screen.getByRole('heading', { level: 2, name: 'Escolha a classe' })).toBeInTheDocument()
    expect(screen.getByText('A classe define o que você faz no grupo e como luta.')).toBeInTheDocument()
  })

  it('sem a linha, só o título, no nível que a tela pede', () => {
    const { container } = render(<StepIntro title="Revisão" headingLevel={3} />)
    expect(screen.getByRole('heading', { level: 3, name: 'Revisão' })).toBeInTheDocument()
    expect(container.querySelector('p')).toBeNull()
  })

  it('não tem violação do axe', async () => {
    const { container } = render(<StepIntro title="Escolha a raça" lead="A raça dá bônus de atributo, deslocamento e talentos de nascença." />)
    expect(await axeViolations(container)).toEqual([])
  })
})
