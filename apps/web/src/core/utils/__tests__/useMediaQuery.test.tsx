import { describe, it, expect, afterEach, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import { useMediaQuery } from '../useMediaQuery'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function Probe() {
  return <p>{useMediaQuery('(min-width: 48rem)') ? 'larga' : 'estreita'}</p>
}

describe('useMediaQuery', () => {
  it('sem matchMedia, a consulta não vale', () => {
    vi.stubGlobal('matchMedia', undefined)
    render(<Probe />)
    expect(screen.getByText('estreita')).toBeInTheDocument()
  })

  it('com um matchMedia sem eventos (o dos testes do movimento), lê o valor e não quebra', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(min-width: 48rem)', media: query }))
    render(<Probe />)
    expect(screen.getByText('larga')).toBeInTheDocument()
  })

  it('acompanha a mudança: a janela que alarga troca o valor', () => {
    let matches = false
    const listeners = new Set<() => void>()
    vi.stubGlobal('matchMedia', (query: string) => ({
      get matches() {
        return matches
      },
      media: query,
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    }))
    const { unmount } = render(<Probe />)
    expect(screen.getByText('estreita')).toBeInTheDocument()
    act(() => {
      matches = true
      listeners.forEach(listener => listener())
    })
    expect(screen.getByText('larga')).toBeInTheDocument()
    unmount()
    expect(listeners.size).toBe(0)
  })
})
