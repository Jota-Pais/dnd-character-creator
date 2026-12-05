import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { axeViolations } from '../../../../test/axe'
import { Stat } from '../../content/Stat'
import { StatGrid } from '../../content/StatGrid'
import { SheetSummary } from '../SheetSummary'

afterEach(() => {
  cleanup()
})

function numbers() {
  return (
    <StatGrid>
      <Stat label="PV" value="12" />
      <Stat label="CA" value="16" />
    </StatGrid>
  )
}

describe('SheetSummary', () => {
  it('o nome como título, a linha embaixo e os números', () => {
    render(
      <SheetSummary name="Borin" line="Anão · Guerreiro · nível 1">
        {numbers()}
      </SheetSummary>,
    )
    const title = screen.getByRole('heading', { level: 3, name: 'Borin' })
    expect(title).not.toHaveAttribute('data-unnamed')
    expect(screen.getByText('Anão · Guerreiro · nível 1')).toBeInTheDocument()
    expect(screen.getAllByRole('term').map(term => term.textContent)).toEqual(['PV', 'CA'])
    expect(screen.getAllByRole('definition').map(value => value.textContent)).toEqual(['12', '16'])
  })

  it('sem nome, o lugar dele fica marcado, e o nível do título vem da tela', () => {
    render(<SheetSummary name="Sem nome ainda" unnamed line="Nível 1" headingLevel={2} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Sem nome ainda' })).toHaveAttribute('data-unnamed', 'true')
  })

  it('não tem violação do axe', async () => {
    const { container } = render(
      <SheetSummary name="Borin" line="Anão · Guerreiro · nível 1">
        {numbers()}
      </SheetSummary>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
