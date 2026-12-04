import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../../../test/axe'
import { CausedRepetitions } from '../CausedRepetitions'

afterEach(() => cleanup())

const ATHLETICS = 'Atletismo, que o antecedente também dá, já está entre as escolhas da classe Guerreiro — troque lá por outra perícia'
const STEALTH = 'Furtividade, que o antecedente também dá, já está entre as escolhas da classe Ladino — troque lá por outra perícia'

describe('o aviso da escolha repetida na etapa da fonte', () => {
  it('sem repetição, nada', () => {
    const { container } = render(<CausedRepetitions texts={[]} onResolve={vi.fn()} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('uma: a frase no aviso, e o botão leva à etapa Perícias e idiomas', async () => {
    const onResolve = vi.fn()
    render(<CausedRepetitions texts={[ATHLETICS]} onResolve={onResolve} />)
    expect(screen.getByText('Escolha repetida.')).toBeInTheDocument()
    expect(screen.getByText(`${ATHLETICS}.`)).toBeInTheDocument()
    expect(screen.queryByRole('list')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Trocar em Perícias e idiomas' }))
    expect(onResolve).toHaveBeenCalledTimes(1)
  })

  it('mais de uma: uma lista, e o mesmo botão', async () => {
    const { container } = render(<CausedRepetitions texts={[ATHLETICS, STEALTH]} onResolve={vi.fn()} />)
    expect(screen.getAllByRole('listitem').map(item => item.textContent)).toEqual([`${ATHLETICS}.`, `${STEALTH}.`])
    expect(screen.getByRole('button', { name: 'Trocar em Perícias e idiomas' })).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })
})
