import { describe, it, expect, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { LiveRegion } from '../LiveRegion'

afterEach(() => {
  cleanup()
})

describe('LiveRegion', () => {
  it('existe vazia antes do texto, e o texto entra nela depois', () => {
    const { container, rerender } = render(<LiveRegion />)
    const region = container.querySelector('[aria-live="polite"]')
    expect(region?.tagName).toBe('P')
    expect(region).toBeEmptyDOMElement()

    rerender(<LiveRegion>Sem usos de Fúria.</LiveRegion>)
    expect(container.querySelector('[aria-live="polite"]')).toBe(region)
    expect(region).toHaveTextContent('Sem usos de Fúria.')

    rerender(<LiveRegion />)
    expect(region).toBeEmptyDOMElement()
  })

  it('a mesma frase de um toque novo entra num nó novo, para ser dita de novo', () => {
    const { container, rerender } = render(<LiveRegion as="div" turn={1}><span>Recusado.</span></LiveRegion>)
    const first = container.querySelector('span')
    rerender(<LiveRegion as="div" turn={1}><span>Recusado.</span></LiveRegion>)
    expect(container.querySelector('span')).toBe(first)

    rerender(<LiveRegion as="div" turn={2}><span>Recusado.</span></LiveRegion>)
    expect(container.querySelector('span')).not.toBe(first)
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('Recusado.')
  })

  it('escondida, fica só para o leitor de tela', () => {
    const { container } = render(<LiveRegion hidden as="span" />)
    expect(container.querySelector('[aria-live="polite"]')).toHaveClass('sr-only')
  })
})

describe('LiveRegion de status', () => {
  it('o resultado de uma ação que fica à vista é o status da tela, também vazio', () => {
    const { rerender, getByRole } = render(<LiveRegion status />)
    expect(getByRole('status')).toBeEmptyDOMElement()
    expect(getByRole('status')).toHaveAttribute('aria-live', 'polite')
    rerender(<LiveRegion status>Cópia restaurada: 2 fichas entraram na galeria.</LiveRegion>)
    expect(getByRole('status')).toHaveTextContent('Cópia restaurada: 2 fichas entraram na galeria.')
  })
})
