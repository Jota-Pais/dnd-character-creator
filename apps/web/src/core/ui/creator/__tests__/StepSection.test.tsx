import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { axeViolations } from '../../../../test/axe'
import { StepSection } from '../StepSection'
import { describeChoiceChange } from '../changeQuestion'

afterEach(() => {
  cleanup()
})

describe('StepSection', () => {
  it('o rótulo é o título da seção, para o leitor de tela andar por elas', () => {
    render(
      <StepSection title="Você ganha">
        <p>Pontos de vida: 20.</p>
      </StepSection>,
    )
    const section = screen.getByRole('region', { name: 'Você ganha' })
    expect(section).toHaveTextContent('Pontos de vida: 20.')
    expect(screen.getByRole('heading', { level: 3, name: 'Você ganha' })).toBeInTheDocument()
  })

  it('não tem violação do axe', async () => {
    const { container } = render(
      <StepSection title="Nos próximos níveis">
        <p>Mais poderes de classe.</p>
      </StepSection>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})

describe('a pergunta antes de uma troca que apaga escolhas', () => {
  it('diz o que se perde, com os verbos do diálogo', () => {
    expect(describeChoiceChange('Combatente', 'Ocultista', ['a trilha', 'os poderes de classe'])).toEqual({
      title: 'Trocar Combatente por Ocultista?',
      text: 'A troca apaga o que dependia da escolha anterior: a trilha e os poderes de classe.',
      confirmLabel: 'Trocar por Ocultista',
      cancelLabel: 'Manter Combatente',
    })
  })
})
