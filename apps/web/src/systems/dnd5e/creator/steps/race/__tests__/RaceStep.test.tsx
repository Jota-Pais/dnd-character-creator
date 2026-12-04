import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { focusPendingTarget } from '../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../test/axe'
import { useCharacterStore } from '../../../../stores/characterStore'
import { RaceStep } from '../RaceStep'

function draftOf(race: string | null, subrace: string | null = null, patch: Partial<CharacterDraft> = {}): CharacterDraft {
  return { ...structuredClone(EMPTY_DRAFT), race, subrace, ...patch }
}

function open(draft: CharacterDraft, { help = false, pending = [] as string[] } = {}) {
  useCharacterStore.setState({ view: 'wizard', currentId: null, currentStep: 'race', draft: structuredClone(draft) })
  return render(<RaceStep help={help} onContinue={vi.fn()} pending={pending} />)
}

const draft = () => useCharacterStore.getState().draft
const radio = (name: string) => screen.getByRole('radio', { name })
const heading = (name: string) => screen.getByRole('heading', { level: 2, name })

/** O meio-elfo com as perícias que a raça abriu, na etapa Perícias e idiomas. */
const halfElf = draftOf('half-elf', null, { raceChoices: { skills: ['athletics', 'perception'] } })

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a etapa Raça', () => {
  it('sem raça: o pedido e a lista, que não toma o foco ao abrir; o "Resolver agora" leva à primeira', () => {
    open(draftOf(null), { pending: ['Escolher a raça'] })
    expect(heading('Escolha a raça')).toBeInTheDocument()
    const races = within(screen.getByRole('radiogroup', { name: 'Raças' })).getAllByRole('radio')
    expect(races).toHaveLength(9)
    expect(races.some(item => item.getAttribute('aria-checked') === 'true')).toBe(false)
    expect(screen.queryByText('Boa para começar')).toBeNull()
    expect(document.body).toHaveFocus()

    expect(focusPendingTarget()).toBe(true)
    expect(races[0]).toHaveFocus()
  })

  it('a seta só leva o foco; a escolha mostra só a raça, com o foco no nome e a sub-raça embaixo', async () => {
    open(draftOf(null))
    radio('Anão').focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(radio('Elfo')).toHaveFocus()
    expect(draft().race).toBeNull()

    await userEvent.click(radio('Anão'))
    expect(draft().race).toBe('dwarf')
    expect(heading('Anão')).toHaveFocus()
    expect(screen.queryByRole('radiogroup', { name: 'Raças' })).toBeNull()
    expect(screen.getByRole('heading', { level: 3, name: 'Você ganha' })).toBeInTheDocument()
    expect(screen.getByText('Constituição +2')).toBeInTheDocument()
    expect(screen.getByText('Na etapa Perícias e idiomas, você escolhe a ferramenta.')).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: 'Sub-raça' })).toHaveAccessibleDescription('escolha 1')
  })

  it('a sub-raça: o "Resolver agora" leva a ela; marcar grava, muda o "Você ganha" e deixa o foco onde está', async () => {
    open(draftOf('dwarf'), { pending: ['Escolher a sub-raça'] })
    expect(focusPendingTarget()).toBe(true)
    expect(radio('Anão da Colina')).toHaveFocus()
    expect(radio('Anão da Montanha')).toHaveAccessibleDescription(/Força \+2/)

    await userEvent.click(radio('Anão da Montanha'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().subrace).toBe('mountain-dwarf')
    expect(radio('Anão da Montanha')).toHaveAttribute('aria-checked', 'true')
    expect(radio('Anão da Montanha')).toHaveFocus()
    expect(screen.getByText('Constituição +2 e Força +2')).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: 'Sub-raça' })).toHaveAccessibleDescription('feito')
  })

  it('o humano vale sozinho: a variação vem com o Padrão marcado, e a Variante troca o "Você ganha"', async () => {
    open(draftOf('human'))
    expect(screen.getByRole('radiogroup', { name: 'Variação' })).toHaveAccessibleDescription('feito')
    expect(radio('Humano (Padrão)')).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText('+1 em todos')).toBeInTheDocument()

    await userEvent.click(radio('Humano (Variante)'))
    expect(draft().subrace).toBe('variant-human')
    expect(screen.getByText('+1 em 2 à sua escolha')).toBeInTheDocument()

    // O Padrão leva o id da raça na lista, e marcá-lo é ficar sem sub-raça.
    await userEvent.click(radio('Humano (Padrão)'))
    expect(draft().subrace).toBeNull()
  })

  it('o "Trocar de raça" volta à lista, com o foco na marcada; a mesma raça volta sem perguntar', async () => {
    open(draftOf('dwarf'))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar de raça' }))
    expect(radio('Anão')).toHaveAttribute('aria-checked', 'true')
    expect(radio('Anão')).toHaveFocus()

    await userEvent.click(radio('Anão'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(heading('Anão')).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Trocar de raça' }))
    await userEvent.click(radio('Elfo'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft()).toMatchObject({ race: 'elf', subrace: null })
    expect(heading('Elfo')).toHaveFocus()
  })

  it('trocar de raça com escolhas feitas nas outras etapas pergunta antes; manter não muda nada', async () => {
    open(halfElf)
    await userEvent.click(screen.getByRole('button', { name: 'Trocar de raça' }))
    await userEvent.click(radio('Anão'))
    const dialog = screen.getByRole('alertdialog', { name: 'Trocar Meio-Elfo por Anão?' })
    expect(dialog).toHaveAccessibleDescription('Trocar de raça apaga as escolhas que ela abriu nas outras etapas: as perícias (Atletismo e Percepção).')

    await userEvent.click(within(dialog).getByRole('button', { name: 'Manter Meio-Elfo' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().race).toBe('half-elf')
    expect(draft().raceChoices.skills).toEqual(['athletics', 'perception'])
    expect(radio('Anão')).toHaveFocus()

    await userEvent.click(radio('Anão'))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar por Anão' }))
    expect(draft().race).toBe('dwarf')
    expect(draft().raceChoices).toEqual({})
    expect(heading('Anão')).toHaveFocus()
  })

  it('trocar a sub-raça com escolhas feitas pergunta antes; confirmada, o foco fica na sub-raça', async () => {
    open(draftOf('elf', 'high-elf', { raceChoices: { cantrip: 'light' } }))
    await userEvent.click(radio('Elfo da Floresta'))
    const dialog = screen.getByRole('alertdialog', { name: 'Trocar Alto Elfo por Elfo da Floresta?' })
    expect(dialog).toHaveAccessibleDescription('Trocar a sub-raça apaga as escolhas da raça nas outras etapas: o truque (Luz).')
    expect(draft().subrace).toBe('high-elf')

    await userEvent.click(within(dialog).getByRole('button', { name: 'Trocar por Elfo da Floresta' }))
    expect(draft().subrace).toBe('wood-elf')
    expect(draft().raceChoices).toEqual({})
    expect(radio('Elfo da Floresta')).toHaveAttribute('aria-checked', 'true')
    expect(radio('Elfo da Floresta')).toHaveFocus()
  })

  it('com a Ajuda: sem a classe, as mais simples primeiro; com ela, a conta, o selo e a faixa da sub-raça', async () => {
    open(draftOf(null), { help: true })
    expect(screen.getByText(/As raças destacadas são as mais simples/)).toBeInTheDocument()
    const simple = within(screen.getByRole('radiogroup', { name: 'Raças' })).getAllByRole('radio')
    expect(simple.slice(0, 4).every(item => item.textContent?.includes('Boa para começar'))).toBe(true)
    cleanup()

    open(draftOf(null, null, { class: 'fighter' }), { help: true })
    expect(screen.getByText(/o atributo que o livro põe em primeiro para Guerreiro \(PHB p\. 84\)/)).toBeInTheDocument()
    expect(radio('Anão')).toHaveAccessibleDescription(/metal\. \+2 em Força e \+2 em Constituição, como Anão da Montanha\. Combina com Guerreiro$/)
    expect(radio('Tiefling')).toHaveAccessibleDescription(/Não aumenta Força, Destreza nem Constituição\.$/)

    await userEvent.click(radio('Anão'))
    expect(screen.getByText('Em destaque, a que mais soma nos atributos que o livro sugere para Guerreiro (PHB p. 84).')).toBeInTheDocument()
    expect(radio('Anão da Montanha')).toHaveAccessibleDescription(/Força \+2 \+2 em Força e \+2 em Constituição\. Combina com Guerreiro$/)
    expect(radio('Anão da Colina')).not.toHaveAccessibleDescription(/Combina com/)
  })

  it('a escolha de outra etapa que a raça passou a repetir: o aviso leva à etapa Perícias e idiomas', async () => {
    open(draftOf('elf', 'high-elf', { class: 'fighter', classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['athletics', 'perception'] } }))
    expect(
      screen.getByText('Percepção, que a raça também dá, já está entre as escolhas da classe Guerreiro — troque lá por outra perícia.'),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Trocar em Perícias e idiomas' }))
    expect(useCharacterStore.getState().currentStep).toBe('proficiencies')
  })

  it('não tem violação do axe: a lista com a Ajuda e a raça com a sub-raça', async () => {
    const catalog = open(draftOf(null, null, { class: 'fighter' }), { help: true })
    expect(await axeViolations(catalog.container)).toEqual([])
    cleanup()
    const focus = open(draftOf('dwarf', null, { class: 'fighter' }), { help: true })
    expect(await axeViolations(focus.container)).toEqual([])
  }, 30_000)
})
