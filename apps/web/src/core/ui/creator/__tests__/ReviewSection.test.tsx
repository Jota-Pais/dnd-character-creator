import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { Card } from '../../content/Card'
import { ReviewSection } from '../ReviewSection'

afterEach(() => {
  cleanup()
})

describe('ReviewSection', () => {
  it('o título, o resumo e o "Alterar", que diz o que altera', async () => {
    const onChange = vi.fn()
    render(
      <ReviewSection title="Classe" onChange={onChange}>
        Guerreiro · Defesa
      </ReviewSection>,
    )
    expect(screen.getByRole('heading', { level: 3, name: 'Classe' })).toBeInTheDocument()
    expect(screen.getByText('Guerreiro · Defesa')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Alterar Classe' }))
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('a seção com pendência marca o estado, e a sem pendência não', () => {
    render(
      <Card list>
        <ReviewSection title="Classe" onChange={() => {}}>
          Guerreiro
        </ReviewSection>
        <ReviewSection title="Equipamento" onChange={() => {}} missing="Falta escolher.">
          Cota de Malha
        </ReviewSection>
      </Card>,
    )
    expect(screen.getByText('Falta escolher.').closest('[data-pending]')).not.toBeNull()
    expect(screen.getByText('Guerreiro').closest('[data-pending]')).toBeNull()
  })

  it('só o que falta vem em laranja: o escolhido fica no tom do resumo, e sem escolhido vem só o que falta', () => {
    render(
      <Card list>
        <ReviewSection title="Perícias e idiomas" onChange={() => {}} missing="Falta: escolher 2 perícias da classe Guerreiro.">
          Perícias: Atletismo e Intimidação
        </ReviewSection>
        <ReviewSection title="Equipamento" onChange={() => {}} missing="Falta: escolher o equipamento.">
          {false}
        </ReviewSection>
      </Card>,
    )
    expect(screen.getByText('Perícias: Atletismo e Intimidação')).toHaveClass('text-ink-muted')
    expect(screen.getByText('Falta: escolher 2 perícias da classe Guerreiro.')).toHaveClass('text-warning')
    const equipment = screen.getByRole('heading', { name: 'Equipamento' }).parentElement!.parentElement!
    expect(equipment.querySelectorAll('p')).toHaveLength(1)
  })

  it('o que não cabe no resumo vem embaixo dele, dentro da seção', () => {
    render(
      <Card list>
        <ReviewSection title="Magias" onChange={() => {}} details={<p>Escudo Arcano aparece em Mago e em Iniciado em Magia.</p>}>
          Mago: 3 truques e 6 magias
        </ReviewSection>
        <ReviewSection title="Equipamento" onChange={() => {}}>
          Cota de Malha
        </ReviewSection>
      </Card>,
    )
    // A seção é o bloco do título: o detalhe fica nela, e não na seção seguinte.
    const magic = screen.getByRole('heading', { name: 'Magias' }).parentElement!.parentElement!
    const equipment = screen.getByRole('heading', { name: 'Equipamento' }).parentElement!.parentElement!
    expect(magic).toHaveTextContent('Escudo Arcano aparece em Mago e em Iniciado em Magia.')
    expect(equipment).not.toHaveTextContent('Escudo Arcano')
    expect(screen.getByText('Mago: 3 truques e 6 magias').tagName).toBe('P')
  })

  it('o nível do título vem da tela', () => {
    render(
      <ReviewSection title="Antecedente" onChange={() => {}} headingLevel={4}>
        Soldado
      </ReviewSection>,
    )
    expect(screen.getByRole('heading', { level: 4, name: 'Antecedente' })).toBeInTheDocument()
  })

  it('não tem violação do axe', async () => {
    const { container } = render(
      <Card list>
        <ReviewSection title="Classe" onChange={() => {}}>
          Guerreiro · Defesa
        </ReviewSection>
        <ReviewSection title="Equipamento" onChange={() => {}} missing="Falta escolher.">
          Cota de Malha
        </ReviewSection>
      </Card>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
