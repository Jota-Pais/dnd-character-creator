import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getCreatorStepPending } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { ordemDraft } from '@rpg/rules/test/ordemFixtures'
import { focusPendingTarget } from '../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../test/axe'
import { useOrdemStore } from '../../../../stores/characterStore'
import { OriginStep } from '../OriginStep'

interface OpenOptions {
  help?: boolean
  /** O que falta na etapa; sem ele, o que o motor diz da ficha. */
  pending?: string[]
}

function open(draft: OrdemCharacterDraft, { help = false, pending }: OpenOptions = {}) {
  useOrdemStore.setState({ view: 'wizard', currentId: null, currentStep: 'origin', draft: structuredClone(draft) })
  return render(<OriginStep help={help} onContinue={vi.fn()} pending={pending ?? getCreatorStepPending(draft, 'origin')} />)
}

const BALANCED = { agility: 2, strength: 1, intellect: 2, presence: 2, vigor: 2 }

const draft = () => useOrdemStore.getState().draft
const radio = (name: string) => screen.getByRole('radio', { name })
const heading = (name: string) => screen.getByRole('heading', { level: 2, name })
const origins = () => within(screen.getByRole('radiogroup', { name: 'Origens' })).getAllByRole('radio')

beforeEach(() => {
  localStorage.clear()
  useOrdemStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a etapa Origem', () => {
  it('sem origem: a lista, que não toma o foco ao abrir; o "Resolver agora" leva à primeira origem, não à busca', () => {
    open(ordemDraft())
    expect(heading('Escolha a origem')).toBeInTheDocument()
    expect(origins()).toHaveLength(26)
    expect(radio('Acadêmico')).toHaveAccessibleDescription(/^Perícias: Ciências e Investigação Pesquisador ou professor universitário/)
    expect(document.body).toHaveFocus()
    expect(document.querySelector('[data-pending-target]')).toContainElement(screen.getByRole('radiogroup', { name: 'Origens' }))

    expect(focusPendingTarget()).toBe(true)
    expect(origins()[0]).toHaveFocus()
  })

  it('a busca acha a origem pela perícia que ela treina', async () => {
    open(ordemDraft())
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar origem' }), 'Furtividade')
    expect(origins()).toEqual([radio('Criminoso')])
  })

  it('a escolha troca a lista pela origem, com o foco no nome; o "Trocar de origem" volta com o foco na marcada', async () => {
    open(ordemDraft())
    await userEvent.click(radio('Acadêmico'))
    expect(draft().origin).toBe('academic')
    expect(heading('Acadêmico')).toHaveFocus()
    expect(screen.queryByRole('radiogroup', { name: 'Origens' })).toBeNull()
    expect(screen.getByRole('heading', { level: 3, name: 'Você ganha' })).toBeInTheDocument()
    expect(screen.getByText('Ciências e Investigação')).toBeInTheDocument()
    expect(screen.getByText('Saber é Poder.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Trocar de origem' }))
    expect(radio('Acadêmico')).toHaveAttribute('aria-checked', 'true')
    expect(radio('Acadêmico')).toHaveFocus()
    // A mesma origem volta a ela, sem perguntar.
    await userEvent.click(radio('Acadêmico'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(heading('Acadêmico')).toHaveFocus()
  })

  it('o Amnésico diz que as perícias do Mestre ficam na etapa Perícias; trocar com elas marcadas pergunta antes', async () => {
    open(ordemDraft({ origin: 'amnesiac', originGmSkillChoices: ['stealth', 'perception'] }))
    expect(screen.getByText('2 à escolha do Mestre: Furtividade e Percepção')).toBeInTheDocument()
    expect(screen.getByText('O Mestre escolhe as 2 perícias treinadas, e você as marca na etapa Perícias.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Trocar de origem' }))
    await userEvent.click(radio('Acadêmico'))
    const dialog = screen.getByRole('alertdialog', { name: 'Trocar Amnésico por Acadêmico?' })
    expect(dialog).toHaveAccessibleDescription(
      'A troca apaga o que dependia da escolha anterior: as perícias à escolha do Mestre (Furtividade e Percepção).',
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'Manter Amnésico' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft()).toMatchObject({ origin: 'amnesiac', originGmSkillChoices: ['stealth', 'perception'] })
    expect(radio('Acadêmico')).toHaveFocus()

    await userEvent.click(radio('Acadêmico'))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar por Acadêmico' }))
    expect(draft()).toMatchObject({ origin: 'academic', originGmSkillChoices: [] })
    expect(heading('Acadêmico')).toHaveFocus()
  })

  it('sem escolha a perder, a troca não pergunta', async () => {
    open(ordemDraft({ origin: 'academic' }))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar de origem' }))
    await userEvent.click(radio('Atleta'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().origin).toBe('athlete')
    expect(heading('Atleta')).toHaveFocus()
  })

  it('a origem que o app não conhece: o aviso e a lista, que é o item que falta', async () => {
    open(ordemDraft({ origin: 'pirata' }))
    expect(screen.getByText('A ficha guarda a origem "pirata", que este app não conhece: escolha outra da lista.')).toBeInTheDocument()
    expect(focusPendingTarget()).toBe(true)
    expect(origins()[0]).toHaveFocus()
    await userEvent.click(radio('Vítima'))
    expect(draft().origin).toBe('victim')
    expect(heading('Vítima')).toHaveFocus()
  })

  it('com a Ajuda: a faixa e o teste das perícias ao lado de cada origem', () => {
    open(ordemDraft({ attributes: { ...BALANCED } }), { help: true })
    expect(screen.getByText('Ajuda ligada.')).toBeInTheDocument()
    expect(radio('Atleta')).toHaveAccessibleDescription(/Acrobacia 2d20 \+5 · Atletismo 1d20 \+5$/)
  })

  it('não tem violação do axe: a lista com a Ajuda, a origem desconhecida e o Amnésico escolhido', async () => {
    const catalog = open(ordemDraft({ attributes: { ...BALANCED } }), { help: true })
    expect(await axeViolations(catalog.container)).toEqual([])
    cleanup()
    const unknown = open(ordemDraft({ origin: 'pirata' }))
    expect(await axeViolations(unknown.container)).toEqual([])
    cleanup()
    const focus = open(ordemDraft({ origin: 'repentant-cultist', attributes: { ...BALANCED } }), { help: true })
    expect(await axeViolations(focus.container)).toEqual([])
  }, 30_000)
})
