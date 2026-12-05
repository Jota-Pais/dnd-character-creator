import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { StepList, type StepListItem } from '../StepList'

afterEach(() => {
  cleanup()
})

type StepId = 'nome' | 'classe' | 'pericias' | 'equipamento' | 'revisao'

const STEPS: StepListItem<StepId>[] = [
  { id: 'nome', name: 'Nome e nível', state: 'done' },
  { id: 'classe', name: 'Classe', state: 'pending', missing: 2 },
  { id: 'pericias', name: 'Perícias e idiomas', state: 'current' },
  { id: 'equipamento', name: 'Equipamento', state: 'todo' },
  { id: 'revisao', name: 'Revisão' },
]

describe('StepList', () => {
  it('cada etapa diz o número, o nome e o estado em texto; a Revisão vem sem estado', () => {
    render(<StepList items={STEPS} onSelect={() => {}} />)
    const nav = screen.getByRole('navigation', { name: 'Etapas da ficha' })
    const names = ['1. Nome e nível, feita', '2. Classe, faltam 2', '3. Perícias e idiomas, atual', '4. Equipamento, a fazer', '5. Revisão']
    expect(within(nav).getAllByRole('button')).toEqual(names.map(name => within(nav).getByRole('button', { name })))
    // À vista, o número com o nome e o selo do estado.
    const classe = within(nav).getByRole('button', { name: '2. Classe, faltam 2' })
    expect(within(classe).getByText('2. Classe')).toBeVisible()
    expect(within(classe).getByText('faltam 2')).toBeVisible()
  })

  it('a etapa aberta é a atual, e só ela', () => {
    render(<StepList items={STEPS} onSelect={() => {}} />)
    const current = screen.getAllByRole('button').filter(button => button.hasAttribute('aria-current'))
    expect(current).toEqual([screen.getByRole('button', { name: '3. Perícias e idiomas, atual' })])
    expect(current[0]).toHaveAttribute('aria-current', 'step')
  })

  it('o toque vai à etapa', async () => {
    const onSelect = vi.fn()
    render(<StepList items={STEPS} onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('button', { name: '2. Classe, faltam 2' }))
    expect(onSelect).toHaveBeenCalledWith('classe')
  })

  it('a navegação leva outro nome quando a página tem mais de uma lista', () => {
    render(<StepList items={STEPS} onSelect={() => {}} label="Etapas da ficha, na lateral" />)
    expect(screen.getByRole('navigation', { name: 'Etapas da ficha, na lateral' })).toBeInTheDocument()
  })

  it('não tem violação do axe', async () => {
    const { container } = render(<StepList items={STEPS} onSelect={() => {}} />)
    expect(await axeViolations(container)).toEqual([])
  })
})
