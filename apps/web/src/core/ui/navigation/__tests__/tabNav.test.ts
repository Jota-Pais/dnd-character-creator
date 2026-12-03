import { describe, it, expect } from 'vitest'
import { adjacentTab, keyboardTab, tabId, tabPanelId } from '../tabNav'

const IDS = ['checks', 'actions', 'magic', 'notes'] as const

describe('keyboardTab', () => {
  it('na barra em linha, as setas de lado andam e dão a volta nas pontas', () => {
    expect(keyboardTab(IDS, 'checks', 'ArrowRight')).toBe('actions')
    expect(keyboardTab(IDS, 'actions', 'ArrowLeft')).toBe('checks')
    expect(keyboardTab(IDS, 'checks', 'ArrowLeft')).toBe('notes')
    expect(keyboardTab(IDS, 'notes', 'ArrowRight')).toBe('checks')
  })

  it('Home e End vão às pontas', () => {
    expect(keyboardTab(IDS, 'magic', 'Home')).toBe('checks')
    expect(keyboardTab(IDS, 'checks', 'End')).toBe('notes')
  })

  it('na barra em linha, para cima e para baixo ficam com a página; outras teclas não trocam', () => {
    expect(keyboardTab(IDS, 'checks', 'ArrowDown')).toBeNull()
    expect(keyboardTab(IDS, 'checks', 'ArrowUp')).toBeNull()
    expect(keyboardTab(IDS, 'checks', 'a')).toBeNull()
    expect(keyboardTab(IDS, 'checks', 'Enter')).toBeNull()
  })

  it('na lateral, andam as setas para cima e para baixo, e as de lado não', () => {
    expect(keyboardTab(IDS, 'checks', 'ArrowDown', 'vertical')).toBe('actions')
    expect(keyboardTab(IDS, 'checks', 'ArrowUp', 'vertical')).toBe('notes')
    expect(keyboardTab(IDS, 'checks', 'ArrowRight', 'vertical')).toBeNull()
    expect(keyboardTab(IDS, 'magic', 'End', 'vertical')).toBe('notes')
  })

  it('sem abas, nada', () => {
    expect(keyboardTab([], 'checks', 'ArrowRight')).toBeNull()
  })
})

describe('adjacentTab', () => {
  it('vai à vizinha na ordem da barra, sem dar a volta nas pontas', () => {
    expect(adjacentTab(IDS, 'checks', 'next')).toBe('actions')
    expect(adjacentTab(IDS, 'actions', 'previous')).toBe('checks')
    expect(adjacentTab(IDS, 'checks', 'previous')).toBeNull()
    expect(adjacentTab(IDS, 'notes', 'next')).toBeNull()
  })
})

describe('tabId e tabPanelId', () => {
  it('montam os ids que a aba e o painel trocam entre si', () => {
    expect(tabId('play-tab', 'magic')).toBe('play-tab-magic')
    expect(tabPanelId('play-tab')).toBe('play-tab-panel')
  })
})
