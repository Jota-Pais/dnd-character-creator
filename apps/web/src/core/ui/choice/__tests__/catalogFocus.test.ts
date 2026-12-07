import { describe, it, expect } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useCatalogFocus } from '../catalogFocus'

describe('o vaivém da lista e do escolhido', () => {
  it('abre no escolhido, sem tomar o foco', () => {
    const { result } = renderHook(() => useCatalogFocus())
    expect(result.current).toMatchObject({ browsing: false, moved: false })
  })

  it('o "Trocar" abre a lista e a escolha volta ao escolhido, os dois levando o foco', () => {
    const { result } = renderHook(() => useCatalogFocus())
    act(() => result.current.browse())
    expect(result.current).toMatchObject({ browsing: true, moved: true })
    act(() => result.current.showChosen())
    expect(result.current).toMatchObject({ browsing: false, moved: true })
  })

  it('o `reset` volta ao escolhido sem mover o foco', () => {
    const { result } = renderHook(() => useCatalogFocus())
    act(() => result.current.browse())
    act(() => result.current.reset())
    expect(result.current).toMatchObject({ browsing: false, moved: false })
  })
})
