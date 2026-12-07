import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, within, cleanup, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { OrdemCharacterDraft, WizardStep } from '@rpg/rules/systems/ordem/types/character'
import { completeDraft, ordemDraft } from '@rpg/rules/test/ordemFixtures'
import { axeViolations } from '../../../../test/axe'
import { handleBack } from '../../../../core/navigation/back'
import { useAppStore } from '../../../../core/stores/appStore'
import { useDeviceStore } from '../../../../core/stores/deviceStore'
import { useOrdemStore } from '../../stores/characterStore'
import { CreatorScreen } from '../CreatorScreen'

/** A ficha aberta no criador, na etapa guardada, como o "Editar ficha" e o "Continuar" da galeria a deixam. */
function openSheet(draft: OrdemCharacterDraft, step: WizardStep) {
  useOrdemStore.setState({ view: 'wizard', currentId: 'ficha-teste', currentStep: step, draft: structuredClone(draft), returnToReview: false, ready: false })
}

const header = () => screen.getByRole('banner')
const footer = () => screen.getByRole('contentinfo')
const stepTitle = () => within(header()).getByRole('button', { name: /^Etapas: / })
const currentStep = () => useOrdemStore.getState().currentStep

beforeEach(() => {
  localStorage.clear()
  useOrdemStore.setState({ library: [] })
  useDeviceStore.setState({ creatorHelp: false })
  useAppStore.getState().setActiveSystem('ordem')
})
afterEach(() => cleanup())

describe('a casca do criador do Ordem', () => {
  it('o topo diz a etapa e "N de M", e a lista de etapas, numa folha, só tem as que se aplicam', async () => {
    openSheet(ordemDraft(), 'name')
    render(<CreatorScreen />)
    expect(stepTitle()).toHaveAccessibleName('Etapas: Nome e NEX, 1 de 7')
    expect(screen.getByRole('progressbar', { name: 'Etapas feitas' })).toHaveAttribute('aria-valuetext', '0 de 6 etapas feitas')

    await userEvent.click(stepTitle())
    const steps = screen.getByRole('dialog', { name: 'Etapas' })
    expect(within(steps).getByRole('button', { name: '1. Nome e NEX, atual' })).toHaveAttribute('aria-current', 'step')
    expect(within(steps).queryByRole('button', { name: /Trilha e poderes/ })).toBeNull()
    expect(within(steps).queryByRole('button', { name: /Rituais/ })).toBeNull()
    expect(within(steps).getByText(/Trilha e poderes antes do NEX 10%/)).toBeInTheDocument()
    await userEvent.click(within(steps).getByRole('button', { name: '4. Classe, falta 1' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(currentStep()).toBe('class')
    expect(stepTitle()).toHaveAccessibleName('Etapas: Classe, 4 de 7')
    expect(stepTitle()).toHaveFocus()
  })

  it('o botão de dentro da etapa que leva a outra: sem o "Voltar à Revisão", e o foco no título da etapa nova', async () => {
    openSheet(ordemDraft({ name: 'Agente Rui' }), 'skills')
    render(<CreatorScreen />)
    await userEvent.click(screen.getByRole('button', { name: 'Escolher a origem' }))
    expect(currentStep()).toBe('origin')
    expect(useOrdemStore.getState().returnToReview).toBe(false)
    expect(within(footer()).queryByRole('button', { name: 'Voltar à Revisão' })).toBeNull()
    // O botão some com a troca: o foco vai ao título, que diz a etapa nova, e não cai no body.
    expect(stepTitle()).toHaveAccessibleName('Etapas: Origem, 3 de 7')
    expect(stepTitle()).toHaveFocus()
  })

  it('o Ocultista no NEX 55% vê as dez etapas, e o "Continuar" anda pelo fluxo', async () => {
    openSheet(completeDraft({ name: 'Agente Rui', class: 'occultist', nex: 55 }), 'paranormal')
    render(<CreatorScreen />)
    expect(stepTitle()).toHaveAccessibleName('Etapas: Poderes paranormais, 7 de 10')
    await userEvent.click(within(footer()).getByRole('button', { name: 'Continuar' }))
    expect(currentStep()).toBe('rituals')
    expect(stepTitle()).toHaveAccessibleName('Etapas: Rituais, 8 de 10')
  })

  it('a Revisão conclui a ficha completa, e a Ficha pronta imprime: sem "Jogar", que o Ordem ainda não tem', async () => {
    openSheet(completeDraft({ name: 'Agente Lia', class: 'specialist', nex: 35 }), 'review')
    const { unmount } = render(<CreatorScreen />)
    await userEvent.click(within(footer()).getByRole('button', { name: 'Concluir ficha' }))
    expect(useOrdemStore.getState().library.map(row => row.draft.name)).toEqual(['Agente Lia'])
    expect(useOrdemStore.getState()).toMatchObject({ view: 'wizard', ready: true, returnToReview: false })
    expect(screen.getByRole('heading', { level: 1, name: 'Agente Lia' })).toHaveFocus()
    expect(screen.getByText('Ficha pronta')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Jogar' })).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Ajustar' }))
    expect(useOrdemStore.getState()).toMatchObject({ ready: false, currentStep: 'review' })
    expect(stepTitle()).toHaveFocus()

    await userEvent.click(within(footer()).getByRole('button', { name: 'Concluir ficha' }))
    await userEvent.click(screen.getByRole('button', { name: 'Imprimir' }))
    expect(useOrdemStore.getState()).toMatchObject({ view: 'print', printFrom: 'wizard' })
    // A impressão é outra tela (OrdemApp): o criador sai e volta montado de novo, sem carimbar.
    unmount()
    act(() => useOrdemStore.getState().exitPrint())
    render(<CreatorScreen />)
    expect(screen.getByRole('heading', { level: 1, name: 'Agente Lia' })).toHaveFocus()
    expect(document.querySelector('[data-stamp]')).toHaveAttribute('data-stamp', 'still')

    await userEvent.click(screen.getByRole('button', { name: 'Voltar aos personagens' }))
    expect(useOrdemStore.getState()).toMatchObject({ view: 'gallery', ready: false })
    expect(useAppStore.getState().activeSystemId).toBeNull()
  })

  it('a ficha com pendência não conclui: a Revisão diz quanto falta', async () => {
    openSheet(ordemDraft(), 'review')
    render(<CreatorScreen />)
    await userEvent.click(within(footer()).getByRole('button', { name: 'Concluir ficha' }))
    expect(screen.getByRole('status')).toHaveTextContent('Falta resolver 4 coisas antes de concluir.')
    expect(useOrdemStore.getState().ready).toBe(false)
  })

  it('o voltar do Android da primeira etapa vai aos personagens', () => {
    openSheet(ordemDraft(), 'name')
    render(<CreatorScreen />)
    act(() => {
      expect(handleBack()).toBe(true)
    })
    expect(useOrdemStore.getState().view).toBe('gallery')
  })

  it('não tem violação do axe, na etapa e na Ficha pronta', async () => {
    openSheet(ordemDraft(), 'name')
    const { container } = render(<CreatorScreen />)
    expect(await axeViolations(container)).toEqual([])
    cleanup()
    openSheet(completeDraft({ name: 'Agente Lia' }), 'review')
    const ready = render(<CreatorScreen />)
    await userEvent.click(within(footer()).getByRole('button', { name: 'Concluir ficha' }))
    expect(await axeViolations(ready.container)).toEqual([])
  })
})
