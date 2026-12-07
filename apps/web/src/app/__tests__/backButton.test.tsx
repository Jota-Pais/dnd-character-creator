import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'
import App from '../App'
import { handleBack } from '../../core/navigation/back'
import { useAppStore } from '../../core/stores/appStore'
import { useCharacterStore } from '../../systems/dnd5e/stores/characterStore'
import { useOrdemStore } from '../../systems/ordem/stores/characterStore'
import { openKrusk, resetPlay } from '../../systems/dnd5e/play/__tests__/openPlay'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'

// O voltar do Android no APK (core/native/nativeApp.ts) chama o `handleBack`: aqui, cada tela real.
const pressBack = () => {
  let handled = false
  act(() => { handled = handleBack() })
  return handled
}

beforeEach(() => {
  resetPlay()
  useCharacterStore.setState({ library: [] })
  useOrdemStore.setState({ library: [] })
  useAppStore.getState().setActiveSystem(null)
})
afterEach(() => cleanup())

/** A lista de personagens, pelo título dela. */
const gallery = () => screen.queryByRole('heading', { level: 1, name: 'Personagens' })

describe('o voltar do Android em cada tela', () => {
  it('em Personagens não há para onde voltar (o APK minimiza); a folha "Novo personagem" aberta fecha antes', () => {
    render(<App />)
    expect(pressBack()).toBe(false)

    fireEvent.click(screen.getByRole('button', { name: 'Criar meu primeiro personagem' }))
    expect(screen.getByRole('dialog', { name: 'Novo personagem' })).toBeInTheDocument()
    expect(pressBack()).toBe(true)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(pressBack()).toBe(false)
  })

  it('em Personagens, o "⋯" aberto fecha, e a exclusão pedida é cancelada', () => {
    useCharacterStore.getState().importDraft(structuredClone(COMPLETE_DRAFT))
    useCharacterStore.getState().goToGallery()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Mais ações: Krusk' }))
    expect(screen.getByRole('menu')).toBeInTheDocument()
    expect(pressBack()).toBe(true)
    expect(screen.queryByRole('menu')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Mais ações: Krusk' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Excluir' }))
    expect(screen.getByRole('alertdialog', { name: 'Excluir Krusk?' })).toBeInTheDocument()
    expect(pressBack()).toBe(true)
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(useCharacterStore.getState().library).toHaveLength(1)
    expect(pressBack()).toBe(false)
  })

  it('no criador do D&D, refaz o caminho: as etapas percorridas e, da primeira, a galeria', () => {
    useCharacterStore.getState().newCharacter()
    useAppStore.getState().setActiveSystem('dnd5e')
    render(<App />)
    act(() => useCharacterStore.getState().goToStep('class'))
    act(() => useCharacterStore.getState().goToStep('race'))
    expect(useCharacterStore.getState().currentStep).toBe('race')
    pressBack()
    expect(useCharacterStore.getState().currentStep).toBe('class')
    pressBack()
    expect(useCharacterStore.getState().currentStep).toBe('name')
    pressBack()
    expect(useAppStore.getState().activeSystemId).toBeNull()
    expect(gallery()).toBeInTheDocument()
  })

  // Quem abriu a ficha pronta só para olhar volta de onde veio, em vez de percorrer as 9 etapas.
  it('a ficha aberta na Revisão pelo "Editar ficha" volta direto a Personagens', () => {
    useCharacterStore.getState().importDraft(structuredClone(COMPLETE_DRAFT))
    useCharacterStore.getState().goToGallery()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Mais ações: Krusk' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Editar ficha' }))
    expect(useCharacterStore.getState().currentStep).toBe('review')
    expect(pressBack()).toBe(true)
    expect(useAppStore.getState().activeSystemId).toBeNull()
    expect(gallery()).toBeInTheDocument()
  })

  it('a etapa aberta pela lista de etapas volta à de onde se veio, e o "Voltar" do rodapé à de onde se veio conta como voltar', () => {
    useCharacterStore.getState().importDraft(structuredClone(COMPLETE_DRAFT))
    useAppStore.getState().setActiveSystem('dnd5e')
    useCharacterStore.getState().goToStep('review')
    render(<App />)
    act(() => useCharacterStore.getState().goToStep('abilities'))
    act(() => useCharacterStore.getState().goToStep('proficiencies'))
    // O "Voltar" do rodapé das Perícias leva aos Atributos, a etapa de onde se veio.
    act(() => useCharacterStore.getState().goToStep('abilities'))
    expect(useCharacterStore.getState().currentStep).toBe('abilities')
    pressBack()
    expect(useCharacterStore.getState().currentStep).toBe('review')
    pressBack()
    expect(useAppStore.getState().activeSystemId).toBeNull()
  })

  it('na impressão, volta à ficha', () => {
    useCharacterStore.getState().importDraft(structuredClone(COMPLETE_DRAFT))
    useAppStore.getState().setActiveSystem('dnd5e')
    useCharacterStore.getState().goToPrint()
    render(<App />)
    pressBack()
    expect(useCharacterStore.getState().view).toBe('wizard')
  })

  it('no jogo, a folha aberta fecha primeiro; depois, o jogo volta à galeria', () => {
    openKrusk()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /^Classe de Armadura \d+: de onde vem$/ }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    expect(pressBack()).toBe(true)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(useCharacterStore.getState().view).toBe('play')

    expect(pressBack()).toBe(true)
    expect(useCharacterStore.getState().view).toBe('gallery')
    expect(useAppStore.getState().activeSystemId).toBeNull()
    expect(pressBack()).toBe(false)
  })

  it('no jogo, a folha do descanso (um passo de cada vez), o menu "⋯" e a folha das configurações fecham antes de o jogo sair', () => {
    openKrusk()
    render(<App />)
    fireEvent.click(screen.getByRole('tab', { name: 'Estado' }))
    const rest = screen.getByRole('button', { name: 'Descansar' })
    rest.focus()
    fireEvent.click(rest)
    fireEvent.click(screen.getByRole('button', { name: 'Descanso curto' }))
    expect(screen.getByRole('dialog', { name: 'Descanso curto' })).toBeInTheDocument()
    expect(pressBack()).toBe(true)
    expect(screen.getByRole('dialog', { name: 'Descanso' })).toBeInTheDocument()
    expect(pressBack()).toBe(true)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(rest).toHaveFocus()
    expect(useCharacterStore.getState().view).toBe('play')

    const more = screen.getByRole('button', { name: 'Mais: notas e configurações' })
    more.focus()
    fireEvent.click(more)
    expect(more).toHaveAttribute('aria-expanded', 'true')
    expect(pressBack()).toBe(true)
    expect(more).toHaveAttribute('aria-expanded', 'false')
    expect(more).toHaveFocus()

    fireEvent.click(more)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Configurações do jogo' }))
    expect(screen.getByRole('dialog', { name: 'Configurações do jogo' })).toBeInTheDocument()
    screen.getAllByRole('switch')[0]?.focus()
    expect(pressBack()).toBe(true)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(more).toHaveFocus()
    expect(useCharacterStore.getState().view).toBe('play')

    expect(pressBack()).toBe(true)
    expect(useCharacterStore.getState().view).toBe('gallery')
  })

  it('no criador do Ordem, refaz o caminho: as etapas percorridas e, da primeira, a galeria', () => {
    useOrdemStore.getState().newCharacter()
    useAppStore.getState().setActiveSystem('ordem')
    render(<App />)
    act(() => useOrdemStore.getState().goToStep('class'))
    act(() => useOrdemStore.getState().goToStep('origin'))
    expect(useOrdemStore.getState().currentStep).toBe('origin')
    pressBack()
    expect(useOrdemStore.getState().currentStep).toBe('class')
    pressBack()
    expect(useOrdemStore.getState().currentStep).toBe('name')
    pressBack()
    expect(useAppStore.getState().activeSystemId).toBeNull()
  })
})
