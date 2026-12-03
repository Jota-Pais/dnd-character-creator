import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { axeViolations } from '../../../../test/axe'
import { ListDetail } from '../ListDetail'
import { Page } from '../Page'

afterEach(() => {
  cleanup()
})

describe('Page', () => {
  it('é a coluna da galeria e das etapas, a menos que a tela peça a larga', () => {
    const { rerender } = render(
      <Page>
        <p>Personagens</p>
      </Page>,
    )
    const page = screen.getByText('Personagens').parentElement!
    expect(page).toHaveAttribute('data-size', 'column')
    rerender(
      <Page size="wide">
        <p>Personagens</p>
      </Page>,
    )
    expect(page).toHaveAttribute('data-size', 'wide')
  })
})

describe('ListDetail', () => {
  it('a lista vem antes do detalhe, e diz qual das duas o celular mostra', () => {
    const { container, rerender } = render(<ListDetail mobile="list" list={<p>Guerreiro</p>} detail={<p>Dado de Vida: d10</p>} />)
    const split = container.firstElementChild!
    expect(split).toHaveAttribute('data-mobile', 'list')
    expect([...split.children].map(pane => [pane.getAttribute('data-pane'), pane.textContent])).toEqual([
      ['list', 'Guerreiro'],
      ['detail', 'Dado de Vida: d10'],
    ])
    rerender(<ListDetail mobile="detail" list={<p>Etapas</p>} detail={<p>Antecedente</p>} />)
    expect(split).toHaveAttribute('data-mobile', 'detail')
  })

  it('não tem violação do axe', async () => {
    const { container } = render(<ListDetail mobile="list" list={<p>Guerreiro</p>} detail={<p>Dado de Vida: d10</p>} />)
    expect(await axeViolations(container)).toEqual([])
  })
})
