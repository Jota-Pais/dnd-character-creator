import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemClassId } from '@rpg/rules/systems/ordem/types/class'
import { getCreatorStepPending } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { completeDraft, ordemDraft } from '@rpg/rules/test/ordemFixtures'
import { focusPendingTarget } from '../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../test/axe'
import { useOrdemStore } from '../../../../stores/characterStore'
import { getClassChangeLosses } from '../classLosses'
import { ClassStep } from '../ClassStep'

interface OpenOptions {
  help?: boolean
  /** O que falta na etapa; sem ele, o que o motor diz da ficha. */
  pending?: string[]
}

function open(draft: OrdemCharacterDraft, { help = false, pending }: OpenOptions = {}) {
  useOrdemStore.setState({ view: 'wizard', currentId: null, currentStep: 'class', draft: structuredClone(draft) })
  return render(<ClassStep help={help} onContinue={vi.fn()} pending={pending ?? getCreatorStepPending(draft, 'class')} />)
}

const BALANCED = { agility: 2, strength: 1, intellect: 2, presence: 2, vigor: 2 }

const draft = () => useOrdemStore.getState().draft
const radio = (name: string) => screen.getByRole('radio', { name })
const heading = (name: string) => screen.getByRole('heading', { level: 2, name })
const classes = () => within(screen.getByRole('radiogroup', { name: 'Classes' })).getAllByRole('radio')

beforeEach(() => {
  localStorage.clear()
  useOrdemStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a etapa Classe', () => {
  it('sem classe: a lista com o papel de cada uma e a linha da Ajuda, sem selo; o "Resolver agora" leva à primeira', () => {
    open(ordemDraft())
    expect(heading('Escolha a classe')).toBeInTheDocument()
    expect(screen.getByText('Primeira vez jogando? Toque em Ajuda, no topo.')).toBeInTheDocument()
    expect(classes()).toHaveLength(3)
    expect(radio('Combatente')).toHaveAccessibleDescription(
      'Treinado para lutar com todo tipo de armas, e com a força e a coragem para encarar os perigos de frente.',
    )
    expect(screen.queryByText('Boa para começar')).toBeNull()
    expect(document.body).toHaveFocus()
    expect(document.querySelector('[data-pending-target]')).toContainElement(screen.getByRole('radiogroup', { name: 'Classes' }))

    expect(focusPendingTarget()).toBe(true)
    expect(classes()[0]).toHaveFocus()
  })

  it('a escolha mostra só a classe, com o foco no nome; o "Trocar de classe" volta com o foco na marcada', async () => {
    open(ordemDraft({ attributes: { ...BALANCED }, nex: 20 }))
    await userEvent.click(radio('Ocultista'))
    expect(draft().class).toBe('occultist')
    expect(heading('Ocultista')).toHaveFocus()
    expect(screen.queryByRole('radiogroup', { name: 'Classes' })).toBeNull()
    expect(screen.getByRole('heading', { level: 3, name: 'Você ganha até o NEX 20%' })).toBeInTheDocument()
    expect(screen.getByText('20 no início e 5 a cada novo NEX')).toBeInTheDocument()
    expect(screen.getByText('Ocultismo e Vontade')).toBeInTheDocument()
    expect(screen.getByText('Escolhido pelo Outro Lado.')).toBeInTheDocument()
    expect(screen.getByText('NEX 20%: Aumento de atributo')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Nos próximos NEX' })).toBeInTheDocument()
    expect(screen.getByText('NEX 25%: Escolhido pelo Outro Lado (2º círculo)')).toBeInTheDocument()
    expect(screen.getByText('NEX 30%: Poder de ocultista')).toBeInTheDocument()
    expect(screen.getByText('Os rituais se escolhem na etapa Rituais.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Trocar de classe' }))
    expect(radio('Ocultista')).toHaveAttribute('aria-checked', 'true')
    expect(radio('Ocultista')).toHaveFocus()
    // A mesma classe volta a ela, sem perguntar nem apagar.
    await userEvent.click(radio('Ocultista'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(heading('Ocultista')).toHaveFocus()
  })

  it('a primeira escolha guarda os aumentos de atributo feitos na etapa Atributos', async () => {
    open(ordemDraft({ attributes: { ...BALANCED }, nex: 20, attributeIncreaseChoices: ['vigor'] }))
    await userEvent.click(radio('Combatente'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft()).toMatchObject({ class: 'combatant', attributeIncreaseChoices: ['vigor'] })
  })

  it('trocar com escolhas feitas pergunta antes, com a lista do que se perde; manter não muda nada', async () => {
    const combatant35 = completeDraft({ class: 'combatant', nex: 35 })
    open(combatant35)
    await userEvent.click(screen.getByRole('button', { name: 'Trocar de classe' }))
    await userEvent.click(radio('Especialista'))
    const dialog = screen.getByRole('alertdialog', { name: 'Trocar Combatente por Especialista?' })
    expect(dialog).toHaveAccessibleDescription(
      `A troca apaga o que dependia da escolha anterior: ${joinPt(getClassChangeLosses(combatant35).map(loss => loss.text))}.`,
    )

    await userEvent.click(within(dialog).getByRole('button', { name: 'Manter Combatente' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft()).toMatchObject({ class: 'combatant', trilha: combatant35.trilha, powerChoices: combatant35.powerChoices })
    expect(radio('Especialista')).toHaveFocus()

    await userEvent.click(radio('Especialista'))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar por Especialista' }))
    expect(draft()).toMatchObject({
      class: 'specialist',
      trilha: null,
      powerChoices: [],
      classFreeSkillChoices: [],
      attributeIncreaseChoices: combatant35.attributeIncreaseChoices,
    })
    expect(heading('Especialista')).toHaveFocus()
  })

  it('a classe que o app não conhece: o aviso e a lista; a escolha resolve a pendência', async () => {
    const unknown = ordemDraft({ attributes: { ...BALANCED }, origin: 'academic', class: 'mago' as OrdemClassId })
    expect(getCreatorStepPending(unknown, 'class')).toEqual(['Trocar a classe desconhecida (mago)'])
    open(unknown)
    expect(screen.getByText('A ficha guarda a classe "mago", que este app não conhece: escolha uma da lista.')).toBeInTheDocument()
    expect(focusPendingTarget()).toBe(true)
    expect(radio('Combatente')).toHaveFocus()

    await userEvent.click(radio('Especialista'))
    expect(draft().class).toBe('specialist')
    expect(getCreatorStepPending(draft(), 'class')).toEqual([])
    expect(heading('Especialista')).toHaveFocus()
  })

  it('com a Ajuda: os PV e os PE ao lado de cada classe e a conta no escolhido', async () => {
    open(ordemDraft({ attributes: { ...BALANCED }, nex: 5 }), { help: true })
    expect(screen.queryByText('Primeira vez jogando? Toque em Ajuda, no topo.')).toBeNull()
    expect(screen.getByText('Com Vigor 2 e Presença 2, no NEX 5%: os PV e os PE de cada classe, pela fórmula dela.')).toBeInTheDocument()
    expect(radio('Combatente')).toHaveAccessibleDescription(/28 PV e 8 PE$/)
    expect(radio('Ocultista')).toHaveAccessibleDescription(/18 PV e 12 PE$/)

    await userEvent.click(radio('Combatente'))
    expect(screen.getByText('20 + 2 + (4 + 2) × 1 = 28')).toBeInTheDocument()
    expect(screen.getByText('2 + 2 + (2 + 2) × 1 = 8')).toBeInTheDocument()
  })

  it('não tem violação do axe: a lista com a Ajuda, a classe desconhecida, o escolhido com a conta e o diálogo', async () => {
    const catalog = open(ordemDraft({ attributes: { ...BALANCED }, nex: 5 }), { help: true })
    expect(await axeViolations(catalog.container)).toEqual([])
    cleanup()
    const unknown = open(ordemDraft({ class: 'mago' as OrdemClassId }))
    expect(await axeViolations(unknown.container)).toEqual([])
    cleanup()
    const focus = open(completeDraft({ class: 'specialist', nex: 40 }), { help: true })
    expect(await axeViolations(focus.container)).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Trocar de classe' }))
    await userEvent.click(radio('Combatente'))
    expect(await axeViolations(document.body)).toEqual([])
  }, 30_000)
})
