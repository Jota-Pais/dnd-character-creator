import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import type { ComponentType } from 'react'
import App from '../App'
import { useAppStore } from '../../core/stores/appStore'
import { useCharacterStore } from '../../systems/dnd5e/stores/characterStore'
import { useOrdemStore } from '../../systems/ordem/stores/characterStore'
import { dnd5eSystem } from '../../systems/dnd5e'
import { ordemSystem } from '../../systems/ordem'
import { lazyScreen } from '../../core/utils/lazyScreen'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { EMPTY_DRAFT as ORDEM_EMPTY } from '@rpg/rules/systems/ordem/types/character'

// O test/setup.ts desce as telas sob demanda antes dos testes, e elas montam no mesmo render. Aqui,
// a tela de um sistema troca, só neste arquivo, por uma que ainda não desceu: o toque antes de o
// pedaço descer, na primeira visita, passa pelos Suspense do App e da tela de impressão.

const real = {
  dndSheet: dnd5eSystem.PrintableSheet,
  dndComponent: dnd5eSystem.Component,
  ordemSheet: ordemSystem.PrintableSheet,
  ordemComponent: ordemSystem.Component,
}

beforeEach(() => {
  localStorage.clear()
  useAppStore.getState().setActiveSystem(null)
})
afterEach(() => {
  cleanup()
  dnd5eSystem.PrintableSheet = real.dndSheet
  dnd5eSystem.Component = real.dndComponent
  ordemSystem.PrintableSheet = real.ordemSheet
  ordemSystem.Component = real.ordemComponent
})

/** Uma tela sob demanda que só desce quando o teste manda (`arrive`). */
function notYetLoaded(text: string) {
  let arrive = () => {}
  const Screen = () => <p>{text}</p>
  const Lazy = lazyScreen(() => new Promise<ComponentType>(resolve => { arrive = () => resolve(Screen) }))
  return { Lazy, arrive: () => arrive() }
}

const PRINT = 'Imprimir / Salvar PDF'

function openOrdemPrint() {
  useOrdemStore.getState().importDraft({ ...structuredClone(ORDEM_EMPTY), name: 'Bianca' })
  useAppStore.getState().setActiveSystem('ordem')
  useOrdemStore.getState().goToPrint()
}

describe('a ficha imprimível ainda descendo', () => {
  // Antes, o "Imprimir" ficava ativo, e a impressão saía só com o "Carregando…".
  it('no D&D, o topo com o "←" e o "Carregando…" no lugar da ficha; o "Imprimir" só com ela', async () => {
    const sheet = notYetLoaded('A ficha do D&D')
    dnd5eSystem.PrintableSheet = sheet.Lazy
    useCharacterStore.getState().importDraft(structuredClone(COMPLETE_DRAFT))
    useAppStore.getState().setActiveSystem('dnd5e')
    useCharacterStore.getState().goToPrint()
    render(<App />)

    expect(screen.getByRole('button', { name: 'Voltar à ficha' })).toBeInTheDocument()
    expect(screen.getByText('Carregando…')).toBeInTheDocument()
    expect(screen.queryByText(PRINT)).toBeNull()

    sheet.arrive()
    expect(await screen.findByText('A ficha do D&D')).toBeInTheDocument()
    expect(screen.getByText(PRINT)).toBeInTheDocument()
    expect(screen.queryByText('Carregando…')).toBeNull()
  })

  it('no Ordem, o mesmo', async () => {
    const sheet = notYetLoaded('A ficha do Ordem')
    ordemSystem.PrintableSheet = sheet.Lazy
    openOrdemPrint()
    render(<App />)

    expect(screen.getByRole('button', { name: 'Voltar à ficha' })).toBeInTheDocument()
    expect(screen.getByText('Carregando…')).toBeInTheDocument()
    expect(screen.queryByText(PRINT)).toBeNull()

    sheet.arrive()
    expect(await screen.findByText('A ficha do Ordem')).toBeInTheDocument()
    expect(screen.getByText(PRINT)).toBeInTheDocument()
    expect(screen.queryByText('Carregando…')).toBeNull()
  })

  it('o "←" não espera a ficha', () => {
    ordemSystem.PrintableSheet = notYetLoaded('A ficha do Ordem').Lazy
    openOrdemPrint()
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Voltar à ficha' }))
    expect(useOrdemStore.getState().view).toBe('wizard')
    expect(screen.queryByText('Carregando…')).toBeNull()
  })
})

describe('o criador do Ordem ainda descendo', () => {
  // O "Continuar" de um agente na primeira visita, antes de o pedaço do criador descer.
  it('o App mostra o "Carregando…" no lugar de Personagens, e depois o criador', async () => {
    const creator = notYetLoaded('O criador do Ordem')
    ordemSystem.Component = creator.Lazy
    useCharacterStore.setState({ library: [] })
    useOrdemStore.setState({ library: [] })
    useOrdemStore.getState().importDraft({ ...structuredClone(ORDEM_EMPTY), name: 'Bianca' })
    useOrdemStore.getState().goToGallery()
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Continuar: Bianca' }))
    expect(useAppStore.getState().activeSystemId).toBe('ordem')
    expect(screen.getByText('Carregando…')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 1, name: 'Personagens' })).toBeNull()

    creator.arrive()
    expect(await screen.findByText('O criador do Ordem')).toBeInTheDocument()
    expect(screen.queryByText('Carregando…')).toBeNull()
  })
})

describe('o criador e o jogo do D&D ainda descendo', () => {
  /** A galeria com uma ficha pronta (Krusk) e uma com o antecedente por escolher (Lia). */
  function galleryWithDnd() {
    const dnd = notYetLoaded('A tela do D&D')
    dnd5eSystem.Component = dnd.Lazy
    useCharacterStore.setState({ library: [] })
    useOrdemStore.setState({ library: [] })
    useCharacterStore.getState().importDraft({ ...structuredClone(COMPLETE_DRAFT), name: 'Krusk' })
    useCharacterStore.getState().importDraft({ ...structuredClone(COMPLETE_DRAFT), name: 'Lia', background: null })
    useCharacterStore.getState().goToGallery()
    render(<App />)
    return dnd
  }

  // O "Jogar" logo que a galeria aparece, na primeira visita, antes de o pedaço do D&D descer.
  it('o "Jogar" mostra o "Carregando…" no lugar de Personagens, e depois a mesa', async () => {
    const dnd = galleryWithDnd()

    fireEvent.click(screen.getByRole('button', { name: 'Jogar: Krusk' }))
    expect(useAppStore.getState().activeSystemId).toBe('dnd5e')
    expect(useCharacterStore.getState().view).toBe('play')
    expect(screen.getByText('Carregando…')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 1, name: 'Personagens' })).toBeNull()

    dnd.arrive()
    expect(await screen.findByText('A tela do D&D')).toBeInTheDocument()
    expect(screen.queryByText('Carregando…')).toBeNull()
  })

  it('o "Continuar" da ficha com pendência, o mesmo até o criador', async () => {
    const dnd = galleryWithDnd()

    fireEvent.click(screen.getByRole('button', { name: 'Continuar: Lia' }))
    expect(useAppStore.getState().activeSystemId).toBe('dnd5e')
    expect(useCharacterStore.getState().view).toBe('wizard')
    expect(screen.getByText('Carregando…')).toBeInTheDocument()

    dnd.arrive()
    expect(await screen.findByText('A tela do D&D')).toBeInTheDocument()
    expect(screen.queryByText('Carregando…')).toBeNull()
  })
})
