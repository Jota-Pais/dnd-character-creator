import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import { axeViolations } from '../../../../test/axe'
import { APP_NAME } from '../../../brand'
import { CatalogPage } from '../CatalogPage'
import { COLOR_GROUPS, RADII, SHADOWS, TYPE_ROLES } from '../catalogTokens'

afterEach(() => {
  cleanup()
})

const SECTIONS = ['Cores', 'Texto', 'Forma e altura', 'Ícones']

describe('o catálogo do Grimório (/?catalogo)', () => {
  it('tem o título com o nome do app e uma seção por assunto, com o atalho de cada uma', () => {
    render(<CatalogPage />)
    expect(screen.getByRole('heading', { level: 1, name: `Catálogo do ${APP_NAME}` })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Seções do catálogo' })
    for (const title of SECTIONS) {
      const section = screen.getByRole('region', { name: title })
      expect(within(nav).getByRole('link', { name: title })).toHaveAttribute('href', `#${section.id}`)
    }
  })

  it('mostra cada cor, papel de texto, raio e sombra do tema', () => {
    render(<CatalogPage />)
    const colors = screen.getByRole('region', { name: 'Cores' })
    for (const color of COLOR_GROUPS.flatMap(group => group.colors)) {
      expect(within(colors).getByText(color.token)).toBeInTheDocument()
    }
    const type = screen.getByRole('region', { name: 'Texto' })
    for (const role of TYPE_ROLES) expect(within(type).getByText(role.role)).toBeInTheDocument()
    const shapes = screen.getByRole('region', { name: 'Forma e altura' })
    for (const { token } of [...RADII, ...SHADOWS]) expect(within(shapes).getAllByText(token).length).toBeGreaterThan(0)
  })

  it('não tem violação do axe', async () => {
    const { container } = render(<CatalogPage />)
    expect(await axeViolations(container)).toEqual([])
  })
})
