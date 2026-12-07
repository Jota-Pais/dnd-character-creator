import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, within, cleanup, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { axeViolations } from '../../../../test/axe'
import { handleBack } from '../../../../core/navigation/back'
import { useAppStore } from '../../../../core/stores/appStore'
import { useDeviceStore } from '../../../../core/stores/deviceStore'
import { loadDeviceState } from '../../../../core/utils/deviceStorage'
import { useCharacterStore } from '../../stores/characterStore'
import type { SheetStep } from '../../storage/storage'
import { CreatorScreen } from '../CreatorScreen'

/** A ficha aberta no criador, na etapa guardada, como o "Editar ficha" e o "Continuar" da galeria a deixam. */
function openSheet(draft: CharacterDraft, step: SheetStep) {
  useCharacterStore.setState({ view: 'wizard', currentId: 'ficha-teste', currentStep: step, draft: structuredClone(draft), returnToReview: false, ready: false })
}

const header = () => screen.getByRole('banner')
const footer = () => screen.getByRole('contentinfo')
const stepTitle = () => within(header()).getByRole('button', { name: /^Etapas: / })
const currentStep = () => useCharacterStore.getState().currentStep

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
  useDeviceStore.setState({ creatorHelp: false })
  useAppStore.getState().setActiveSystem('dnd5e')
})
afterEach(() => cleanup())

describe('a casca do criador', () => {
  it('o topo diz a etapa e "N de M", e a lista de etapas, numa folha, leva à etapa escolhida', async () => {
    openSheet(COMPLETE_DRAFT, 'name')
    render(<CreatorScreen />)
    expect(stepTitle()).toHaveAccessibleName('Etapas: Nome e nível, 1 de 8')
    expect(screen.getByRole('progressbar', { name: 'Etapas feitas' })).toHaveAttribute('aria-valuetext', '7 de 7 etapas feitas')

    await userEvent.click(stepTitle())
    const steps = screen.getByRole('dialog', { name: 'Etapas' })
    expect(within(steps).getByRole('button', { name: '1. Nome e nível, atual' })).toHaveAttribute('aria-current', 'step')
    expect(within(steps).queryByRole('button', { name: /Magias/ })).toBeNull()
    await userEvent.click(within(steps).getByRole('button', { name: '3. Raça, feita' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(currentStep()).toBe('race')
    // A folha fecha e devolve o foco ao título, que já diz a etapa nova.
    expect(stepTitle()).toHaveAccessibleName('Etapas: Raça, 3 de 8')
    expect(stepTitle()).toHaveFocus()
  })

  it('a lista ao lado (no computador) também leva à etapa, e a ficha em branco começa sem nada feito', async () => {
    openSheet(EMPTY_DRAFT, 'name')
    render(<CreatorScreen />)
    expect(screen.getByRole('progressbar', { name: 'Etapas feitas' })).toHaveAttribute('aria-valuetext', '0 de 7 etapas feitas')
    const side = screen.getByRole('navigation', { name: 'Etapas da ficha, ao lado da etapa' })
    expect(within(side).getByRole('button', { name: '2. Classe, falta 1' })).toBeInTheDocument()
    expect(within(side).getByRole('button', { name: '6. Perícias e idiomas, a fazer' })).toBeInTheDocument()
    await userEvent.click(within(side).getByRole('button', { name: '4. Antecedente, falta 1' }))
    expect(currentStep()).toBe('background')
    expect(stepTitle()).toHaveAccessibleName('Etapas: Antecedente, 4 de 8')
  })

  it('o "Continuar" com pendência abre "Falta nesta etapa": "Resolver agora" leva ao que falta, "Deixar para depois" avança', async () => {
    openSheet(EMPTY_DRAFT, 'name')
    render(<CreatorScreen />)
    expect(within(footer()).getByText('Falta: dar um nome ao personagem')).toBeInTheDocument()
    const primary = within(footer()).getByRole('button', { name: 'Continuar' })
    expect(primary).toHaveAccessibleDescription('Falta: dar um nome ao personagem')

    await userEvent.click(primary)
    const pending = screen.getByRole('dialog', { name: 'Falta nesta etapa' })
    expect(within(pending).getByText('Dar um nome ao personagem')).toBeInTheDocument()
    await userEvent.click(within(pending).getByRole('button', { name: 'Resolver agora' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Nome' })).toHaveFocus()
    expect(currentStep()).toBe('name')

    await userEvent.click(primary)
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Falta nesta etapa' })).getByRole('button', { name: 'Deixar para depois' }))
    expect(currentStep()).toBe('class')
    expect(stepTitle()).toHaveAccessibleName('Etapas: Classe, 2 de 8')
    // O botão de ouro fica no lugar: o foco volta a ele, e o leitor de tela ouve a etapa nova.
    expect(within(footer()).getByRole('button', { name: 'Continuar' })).toHaveFocus()
    expect(screen.getByText('Classe, etapa 2 de 8')).toBeInTheDocument()
  })

  it('o Enter no nome é o botão de ouro: sem nome, abre "Falta nesta etapa"; com ele, avança', async () => {
    openSheet(EMPTY_DRAFT, 'name')
    render(<CreatorScreen />)
    const name = screen.getByRole('textbox', { name: 'Nome' })
    expect(name).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('dialog', { name: 'Falta nesta etapa' })).toBeInTheDocument()
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Resolver agora' }))
    expect(name).toHaveFocus()

    await userEvent.type(name, 'Borin{Enter}')
    expect(useCharacterStore.getState().draft.name).toBe('Borin')
    expect(currentStep()).toBe('class')
    // O campo some com a troca: o foco vai ao título, que diz a etapa nova, e não cai no body.
    expect(stepTitle()).toHaveAccessibleName('Etapas: Classe, 2 de 8')
    expect(stepTitle()).toHaveFocus()
  })

  it('sem pendência, o "Continuar" avança; o "Voltar" do rodapé vai à anterior e, da primeira, aos personagens', async () => {
    openSheet(COMPLETE_DRAFT, 'class')
    render(<CreatorScreen />)
    expect(within(footer()).queryByText(/^Falta:/)).toBeNull()
    await userEvent.click(within(footer()).getByRole('button', { name: 'Continuar' }))
    expect(currentStep()).toBe('race')

    const back = within(footer()).getByRole('button', { name: 'Voltar' })
    await userEvent.click(back)
    expect(currentStep()).toBe('class')
    await userEvent.click(back)
    expect(currentStep()).toBe('name')
    await userEvent.click(back)
    expect(useCharacterStore.getState().view).toBe('gallery')
    expect(useAppStore.getState().activeSystemId).toBeNull()
  })

  it('o "←", o Esc e o voltar do Android refazem o caminho desta visita; da primeira etapa, os personagens', async () => {
    // A ficha pronta abre na Revisão pelo "Editar ficha".
    openSheet(COMPLETE_DRAFT, 'review')
    render(<CreatorScreen />)
    await userEvent.click(stepTitle())
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Etapas' })).getByRole('button', { name: '2. Classe, feita' }))
    await userEvent.click(within(footer()).getByRole('button', { name: 'Continuar' }))
    expect(currentStep()).toBe('race')

    await userEvent.keyboard('{Escape}')
    expect(currentStep()).toBe('class')
    act(() => {
      expect(handleBack()).toBe(true)
    })
    expect(currentStep()).toBe('review')
    await userEvent.click(within(header()).getByRole('button', { name: 'Voltar' }))
    expect(useCharacterStore.getState().view).toBe('gallery')
  })

  it('com uma folha aberta, o Esc e o voltar do Android fecham só a folha', async () => {
    openSheet(COMPLETE_DRAFT, 'race')
    render(<CreatorScreen />)
    await userEvent.click(stepTitle())
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(currentStep()).toBe('race')

    await userEvent.click(stepTitle())
    act(() => {
      handleBack()
    })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(currentStep()).toBe('race')
  })

  it('o "✕" sai para os personagens', async () => {
    openSheet(COMPLETE_DRAFT, 'race')
    render(<CreatorScreen />)
    await userEvent.click(within(header()).getByRole('button', { name: 'Fechar e voltar aos personagens' }))
    expect(useCharacterStore.getState().view).toBe('gallery')
  })

  it('a Ajuda começa desligada e fica como a pessoa deixou, no aparelho', async () => {
    // Sem a raça, a etapa mostra a lista, que ganha a faixa da Ajuda ligada.
    openSheet({ ...COMPLETE_DRAFT, race: null }, 'race')
    const { unmount } = render(<CreatorScreen />)
    const help = within(header()).getByRole('button', { name: 'Ajuda' })
    expect(help).toHaveAttribute('aria-pressed', 'false')
    expect(screen.queryByText('Ajuda ligada.')).toBeNull()

    await userEvent.click(help)
    expect(help).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Ajuda ligada.')).toBeInTheDocument()
    expect(loadDeviceState().creatorHelp).toBe(true)

    unmount()
    render(<CreatorScreen />)
    expect(within(header()).getByRole('button', { name: 'Ajuda' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('quem veio do "Alterar" volta à Revisão pelo botão de ouro, mesmo com pendência, e pelo "Voltar" do rodapé', async () => {
    openSheet({ ...COMPLETE_DRAFT, name: '' }, 'review')
    render(<CreatorScreen />)
    act(() => useCharacterStore.getState().goToStep('name', { fromReview: true }))
    expect(within(footer()).getByText('Falta: dar um nome ao personagem')).toBeInTheDocument()
    await userEvent.click(within(footer()).getByRole('button', { name: 'Voltar à Revisão' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(currentStep()).toBe('review')
    expect(within(footer()).getByRole('button', { name: 'Concluir ficha' })).toBeInTheDocument()

    act(() => useCharacterStore.getState().goToStep('race', { fromReview: true }))
    await userEvent.click(within(footer()).getByRole('button', { name: 'Voltar' }))
    expect(currentStep()).toBe('review')
  })

  it('na Revisão, o "Concluir ficha" diz quanto falta nas outras etapas; sem nada faltando, conclui', async () => {
    openSheet({ ...COMPLETE_DRAFT, name: '' }, 'review')
    render(<CreatorScreen />)
    expect(within(footer()).queryByText(/^Falta:/)).toBeNull()
    await userEvent.click(within(footer()).getByRole('button', { name: 'Concluir ficha' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Falta resolver 1 coisa antes de concluir.')
    expect(useCharacterStore.getState().view).toBe('wizard')

    // O aviso é da Revisão: fora dela, some.
    act(() => useCharacterStore.getState().goToStep('name'))
    expect(status).toBeEmptyDOMElement()
    act(() => {
      useCharacterStore.getState().setName('Krusk')
      useCharacterStore.getState().goToStep('review')
    })
    await userEvent.click(within(footer()).getByRole('button', { name: 'Concluir ficha' }))
    // A ficha fica salva, e o criador dá lugar à Ficha pronta, com o foco no nome e o selo carimbando.
    expect(useCharacterStore.getState().library.map(row => row.draft.name)).toEqual(['Krusk'])
    expect(useCharacterStore.getState()).toMatchObject({ view: 'wizard', ready: true, returnToReview: false })
    expect(screen.getByRole('heading', { level: 1, name: 'Krusk' })).toHaveFocus()
    expect(screen.getByText('Ficha pronta')).toBeInTheDocument()
    expect(document.querySelector('[data-stamp]')).toHaveAttribute('data-stamp', 'stamping')
    expect(screen.queryByRole('banner')).toBeNull()
    expect(screen.queryByRole('contentinfo')).toBeNull()
  })

  it('o "Alterar" e o "Resolver" da Revisão levam à etapa, com o foco no título, e o rodapé volta à Revisão', async () => {
    openSheet({ ...COMPLETE_DRAFT, name: '' }, 'review')
    render(<CreatorScreen />)
    await userEvent.click(screen.getByRole('button', { name: 'Alterar Raça' }))
    expect(currentStep()).toBe('race')
    expect(useCharacterStore.getState().returnToReview).toBe(true)
    expect(stepTitle()).toHaveAccessibleName('Etapas: Raça, 3 de 8')
    expect(stepTitle()).toHaveFocus()

    await userEvent.click(within(footer()).getByRole('button', { name: 'Voltar à Revisão' }))
    expect(currentStep()).toBe('review')
    // O "Resolver" do nome: a etapa Nome pega o foco ao abrir, no campo, e fica com ele.
    await userEvent.click(screen.getByRole('button', { name: 'Resolver: Nome e nível, dar um nome ao personagem' }))
    expect(currentStep()).toBe('name')
    expect(useCharacterStore.getState().returnToReview).toBe(true)
    expect(screen.getByRole('textbox', { name: 'Nome' })).toHaveFocus()
  })

  it('a Ficha pronta: o "Ajustar" volta à Revisão, com o foco no título; a impressão volta a ela, sem carimbar', async () => {
    openSheet({ ...COMPLETE_DRAFT, name: 'Krusk' }, 'review')
    const { unmount } = render(<CreatorScreen />)
    await userEvent.click(within(footer()).getByRole('button', { name: 'Concluir ficha' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ajustar' }))
    expect(useCharacterStore.getState()).toMatchObject({ view: 'wizard', ready: false, currentStep: 'review' })
    expect(stepTitle()).toHaveAccessibleName('Etapas: Revisão, 8 de 8')
    expect(stepTitle()).toHaveFocus()

    await userEvent.click(within(footer()).getByRole('button', { name: 'Concluir ficha' }))
    await userEvent.click(screen.getByRole('button', { name: 'Imprimir' }))
    expect(useCharacterStore.getState()).toMatchObject({ view: 'print', printFrom: 'wizard' })
    // A impressão é outra tela (Dnd5eApp): o criador sai e volta montado de novo.
    unmount()
    act(() => useCharacterStore.getState().exitPrint())
    render(<CreatorScreen />)
    expect(screen.getByRole('heading', { level: 1, name: 'Krusk' })).toHaveFocus()
    expect(document.querySelector('[data-stamp]')).toHaveAttribute('data-stamp', 'still')
  })

  it('da Ficha pronta, o Esc e o voltar do Android vão aos personagens', async () => {
    openSheet({ ...COMPLETE_DRAFT, name: 'Krusk' }, 'review')
    render(<CreatorScreen />)
    await userEvent.click(within(footer()).getByRole('button', { name: 'Concluir ficha' }))
    await userEvent.keyboard('{Escape}')
    expect(useCharacterStore.getState()).toMatchObject({ view: 'gallery', ready: false })

    cleanup()
    openSheet({ ...COMPLETE_DRAFT, name: 'Krusk' }, 'review')
    render(<CreatorScreen />)
    await userEvent.click(within(footer()).getByRole('button', { name: 'Concluir ficha' }))
    act(() => {
      expect(handleBack()).toBe(true)
    })
    expect(useCharacterStore.getState().view).toBe('gallery')
  })

  it('o que falta na própria Revisão abre "Falta nesta etapa", sem "Deixar para depois"', async () => {
    openSheet({
      ...COMPLETE_DRAFT,
      abilityScores: { STR: 15, DEX: 14, CON: 13, INT: 8, WIS: 10, CHA: 12 },
      additionalClasses: [{
        classId: 'wizard',
        level: 1,
        classChoices: structuredClone(EMPTY_DRAFT.classChoices),
        spellChoices: { cantrips: [], spells: [] },
        asiChoices: [],
        hpRolls: [],
      }],
      multiclass: true,
      level: 2,
    }, 'review')
    render(<CreatorScreen />)
    await userEvent.click(within(footer()).getByRole('button', { name: 'Concluir ficha' }))
    const pending = screen.getByRole('dialog', { name: 'Falta nesta etapa' })
    expect(within(pending).getByText(/Mago exige INT 13 para multiclassar/)).toBeInTheDocument()
    expect(within(pending).queryByRole('button', { name: 'Deixar para depois' })).toBeNull()
    // "Resolver agora" leva ao "Resolver" dele, no topo da Revisão, que vai à etapa Classe.
    await userEvent.click(within(pending).getByRole('button', { name: 'Resolver agora' }))
    const resolve = screen.getByRole('button', { name: /^Resolver: Classe, ajustar os atributos ou as classes: Mago exige INT 13/ })
    expect(resolve).toHaveFocus()
    await userEvent.click(resolve)
    expect(currentStep()).toBe('class')
    expect(stepTitle()).toHaveFocus()
  })

  it('não tem violação do axe, com e sem a folha aberta', async () => {
    openSheet(EMPTY_DRAFT, 'name')
    const { container } = render(<CreatorScreen />)
    expect(await axeViolations(container)).toEqual([])
    await userEvent.click(within(footer()).getByRole('button', { name: 'Continuar' }))
    expect(await axeViolations(container)).toEqual([])
  })
})
