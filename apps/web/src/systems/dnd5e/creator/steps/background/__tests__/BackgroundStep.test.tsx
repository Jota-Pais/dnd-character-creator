import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { focusPendingTarget } from '../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../test/axe'
import { useCharacterStore } from '../../../../stores/characterStore'
import { BackgroundStep } from '../BackgroundStep'

function draftOf(background: string | null, patch: Partial<CharacterDraft> = {}): CharacterDraft {
  return { ...structuredClone(EMPTY_DRAFT), background, ...patch }
}

function open(draft: CharacterDraft, { help = false, pending = [] as string[] } = {}) {
  useCharacterStore.setState({ view: 'wizard', currentId: null, currentStep: 'background', draft: structuredClone(draft) })
  return render(<BackgroundStep help={help} onContinue={vi.fn()} pending={pending} />)
}

const draft = () => useCharacterStore.getState().draft
const radio = (name: string) => screen.getByRole('radio', { name })
const heading = (name: string) => screen.getByRole('heading', { level: 2, name })

/** O guerreiro com Atletismo e Percepção escolhidas na classe. */
const athleticFighter = (background: string | null, patch: Partial<CharacterDraft> = {}) =>
  draftOf(background, { class: 'fighter', classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['athletics', 'perception'] }, ...patch })

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a etapa Antecedente', () => {
  it('sem antecedente: o pedido e a lista, que não toma o foco ao abrir; o "Resolver agora" leva ao primeiro', () => {
    open(draftOf(null), { pending: ['Escolher o antecedente'] })
    expect(heading('Escolha o antecedente')).toBeInTheDocument()
    const backgrounds = within(screen.getByRole('radiogroup', { name: 'Antecedentes' })).getAllByRole('radio')
    expect(backgrounds).toHaveLength(13)
    expect(backgrounds.some(item => item.getAttribute('aria-checked') === 'true')).toBe(false)
    expect(radio('Acólito')).toHaveAccessibleDescription(/divino\. Perícias: Intuição e Religião$/)
    expect(document.body).toHaveFocus()

    expect(focusPendingTarget()).toBe(true)
    expect(backgrounds[0]).toHaveFocus()
  })

  it('a seta só leva o foco; a escolha mostra só o antecedente, com o foco no nome', async () => {
    open(draftOf(null))
    radio('Acólito').focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(radio('Artesão de Guilda')).toHaveFocus()
    expect(draft().background).toBeNull()

    await userEvent.click(radio('Soldado'))
    expect(draft().background).toBe('soldier')
    expect(heading('Soldado')).toHaveFocus()
    expect(screen.queryByRole('radiogroup', { name: 'Antecedentes' })).toBeNull()
    expect(screen.getByRole('heading', { level: 3, name: 'Você ganha' })).toBeInTheDocument()
    expect(screen.getByText('Veículos Terrestres e 1 conjunto de jogos à sua escolha')).toBeInTheDocument()
    expect(screen.getByText('Patente Militar.')).toBeInTheDocument()
    expect(screen.getByText('Na etapa Perícias e idiomas, você escolhe a ferramenta. Na etapa Equipamento, o item.')).toBeInTheDocument()
  })

  it('o "Trocar de antecedente" volta à lista, com o foco no marcado; o mesmo volta sem perguntar nem apagar', async () => {
    const choices = { tools: ['dice-set'] }
    open(draftOf('soldier', { backgroundChoices: choices }))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar de antecedente' }))
    expect(radio('Soldado')).toHaveAttribute('aria-checked', 'true')
    expect(radio('Soldado')).toHaveFocus()

    await userEvent.click(radio('Soldado'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().backgroundChoices).toEqual(choices)
    expect(heading('Soldado')).toHaveFocus()
  })

  it('sem escolhas feitas, a troca não pergunta', async () => {
    open(draftOf('soldier'))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar de antecedente' }))
    await userEvent.click(radio('Sábio'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().background).toBe('sage')
    expect(heading('Sábio')).toHaveFocus()
  })

  it('trocar com escolhas feitas nas outras etapas pergunta antes; manter não muda nada', async () => {
    open(draftOf('soldier', { backgroundChoices: { tools: ['dice-set'], items: { 'gaming-set': 'bone-dice' } } }))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar de antecedente' }))
    await userEvent.click(radio('Sábio'))
    const dialog = screen.getByRole('alertdialog', { name: 'Trocar Soldado por Sábio?' })
    expect(dialog).toHaveAccessibleDescription(
      'Trocar de antecedente apaga as escolhas que ele abriu nas outras etapas: a ferramenta (Conjunto de Dados) e o item (Dados de Osso).',
    )

    await userEvent.click(within(dialog).getByRole('button', { name: 'Manter Soldado' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().background).toBe('soldier')
    expect(draft().backgroundChoices.tools).toEqual(['dice-set'])
    expect(radio('Sábio')).toHaveFocus()

    await userEvent.click(radio('Sábio'))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar por Sábio' }))
    expect(draft().background).toBe('sage')
    expect(draft().backgroundChoices).toEqual({})
    expect(heading('Sábio')).toHaveFocus()
  })

  it('com a Ajuda: a sugestão do livro primeiro, com o selo, e a faixa no escolhido', async () => {
    open(draftOf(null, { class: 'fighter' }), { help: true })
    expect(screen.getByText('O livro sugere Soldado para Guerreiro (PHB p. 84).')).toBeInTheDocument()
    const backgrounds = within(screen.getByRole('radiogroup', { name: 'Antecedentes' })).getAllByRole('radio')
    expect(backgrounds[0]).toBe(radio('Soldado'))
    expect(radio('Soldado')).toHaveAccessibleDescription(/Perícias: Atletismo e Intimidação Sugestão do livro$/)

    await userEvent.click(radio('Soldado'))
    expect(screen.getByText('É o antecedente que o livro sugere para Guerreiro (PHB p. 84).')).toBeInTheDocument()
  })

  it('a escolha de outra etapa que ele passou a repetir: o aviso leva à etapa Perícias e idiomas', async () => {
    open(athleticFighter('soldier'))
    expect(
      screen.getByText('Atletismo, que o antecedente também dá, já está entre as escolhas da classe Guerreiro — troque lá por outra perícia.'),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Trocar em Perícias e idiomas' }))
    expect(useCharacterStore.getState().currentStep).toBe('proficiencies')
  })

  it('a perícia fixa que a raça também dá: a troca opcional do livro, sem aviso de repetição', () => {
    open(draftOf('soldier', { race: 'half-orc' }))
    expect(
      screen.getByText(
        'O antecedente repete Intimidação, que você já tem da raça Meio-Orc. Pelo livro, você pode escolher outra perícia no lugar, na etapa Perícias e idiomas (PHB p. 127).',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText('Escolha repetida.')).toBeNull()
  })

  it('não tem violação do axe: a lista com a Ajuda e o escolhido com os avisos', async () => {
    const catalog = open(draftOf(null, { class: 'fighter' }), { help: true })
    expect(await axeViolations(catalog.container)).toEqual([])
    cleanup()
    const focus = open(athleticFighter('soldier', { race: 'half-orc' }), { help: true })
    expect(screen.getByText('Escolha repetida.')).toBeInTheDocument()
    expect(await axeViolations(focus.container)).toEqual([])
  }, 30_000)
})
