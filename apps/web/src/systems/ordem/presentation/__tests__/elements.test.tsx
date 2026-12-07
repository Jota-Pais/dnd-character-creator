import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { ELEMENT_NAMES } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { ElementLabel } from '../../creator/steps/common/ElementLabel'
import { ELEMENT_ICONS } from '../elements'

afterEach(() => cleanup())

describe('os elementos do Outro Lado na tela', () => {
  it('cada elemento do motor tem um ícone, e nenhum repete o de outro', () => {
    expect(Object.keys(ELEMENT_ICONS).sort()).toEqual(Object.keys(ELEMENT_NAMES).sort())
    expect(new Set(Object.values(ELEMENT_ICONS)).size).toBe(Object.keys(ELEMENT_ICONS).length)
  })

  it('o rótulo diz o nome, e o ícone fica de fora da leitura', () => {
    const { container } = render(<p>Ritual de <ElementLabel element="blood" /></p>)
    expect(screen.getByText('Ritual de', { exact: false })).toHaveTextContent('Ritual de Sangue')
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})
