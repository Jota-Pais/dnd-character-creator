import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { useAppStore } from '../../../../../core/stores/appStore'
import { axeViolations } from '../../../../../test/axe'
import { useCharacterStore } from '../../../stores/characterStore'
import { ReadyScreen } from '../ReadyScreen'
import { getReadyView } from '../useReadyView'

/** O "Concluir ficha" da Revisão: a ficha vai à biblioteca, e o criador fica na Ficha pronta. */
function conclude(draft: CharacterDraft = COMPLETE_DRAFT) {
  useCharacterStore.setState({ view: 'wizard', currentId: 'ficha-teste', currentStep: 'review', draft: structuredClone(draft), returnToReview: false, ready: false })
  useCharacterStore.getState().conclude()
}

const state = () => useCharacterStore.getState()

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
  useAppStore.getState().setActiveSystem('dnd5e')
})
afterEach(() => cleanup())

describe('a vista da Ficha pronta', () => {
  it('o nome, a linha da galeria e o "Jogar" pela regra do botão da galeria', () => {
    expect(getReadyView(structuredClone(COMPLETE_DRAFT))).toEqual({ name: 'Krusk', summary: 'Meio-Orc · Bárbaro · nível 1', canPlay: true })
    expect(getReadyView({ ...structuredClone(COMPLETE_DRAFT), background: null }).canPlay).toBe(false)
    expect(getReadyView({ ...structuredClone(EMPTY_DRAFT), name: '  ' }).name).toBe('Sem nome')
  })
})

describe('a Ficha pronta', () => {
  it('o "Concluir" grava a ficha e fica no criador, na Ficha pronta', () => {
    conclude()
    expect(state()).toMatchObject({ view: 'wizard', ready: true, currentId: 'ficha-teste' })
    expect(state().library.map(row => row.draft.name)).toEqual(['Krusk'])
    // Qualquer navegação de etapa desfaz a Ficha pronta.
    state().goToStep('review')
    expect(state().ready).toBe(false)
  })

  it('o selo, o nome e o resumo, com o foco no nome; o selo carimba só na conclusão', () => {
    conclude()
    const { unmount } = render(<ReadyScreen stamp onAdjust={vi.fn()} />)
    expect(screen.getByText('Ficha pronta')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Krusk' })).toHaveFocus()
    expect(screen.getByText('Meio-Orc · Bárbaro · nível 1')).toBeInTheDocument()
    expect(document.querySelector('[data-stamp]')).toHaveAttribute('data-stamp', 'stamping')
    unmount()

    render(<ReadyScreen stamp={false} onAdjust={vi.fn()} />)
    expect(document.querySelector('[data-stamp]')).toHaveAttribute('data-stamp', 'still')
  })

  it('"Jogar" abre o jogo da ficha salva', async () => {
    conclude()
    render(<ReadyScreen stamp={false} onAdjust={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Jogar' }))
    expect(state()).toMatchObject({ view: 'play', currentId: 'ficha-teste' })
    state().exitPlay()
  })

  it('"Imprimir" abre a ficha imprimível, que volta à Ficha pronta', async () => {
    conclude()
    render(<ReadyScreen stamp={false} onAdjust={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Imprimir' }))
    expect(state()).toMatchObject({ view: 'print', printFrom: 'wizard', ready: true })
    state().exitPrint()
    expect(state()).toMatchObject({ view: 'wizard', ready: true })
  })

  it('"Ajustar" é da casca, e "Voltar aos personagens" vai à galeria', async () => {
    conclude()
    const onAdjust = vi.fn()
    render(<ReadyScreen stamp={false} onAdjust={onAdjust} />)
    await userEvent.click(screen.getByRole('button', { name: 'Ajustar' }))
    expect(onAdjust).toHaveBeenCalledOnce()
    await userEvent.click(screen.getByRole('button', { name: 'Voltar aos personagens' }))
    expect(state()).toMatchObject({ view: 'gallery', ready: false })
    expect(useAppStore.getState().activeSystemId).toBeNull()
  })

  it('a ficha que ainda não joga não mostra o "Jogar"', () => {
    conclude({ ...structuredClone(COMPLETE_DRAFT), background: null })
    render(<ReadyScreen stamp={false} onAdjust={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'Jogar' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Imprimir' })).toBeInTheDocument()
  })

  it('não tem violação do axe', async () => {
    conclude()
    const { container } = render(<ReadyScreen stamp onAdjust={vi.fn()} />)
    expect(await axeViolations(container)).toEqual([])
  })
})
