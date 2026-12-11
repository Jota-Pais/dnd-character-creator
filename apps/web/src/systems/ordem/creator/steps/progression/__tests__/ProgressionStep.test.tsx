import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getCreatorStepPending } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { completeDraft, incompleteDrafts, ordemDraft } from '@rpg/rules/test/ordemFixtures'
import { focusPendingTarget } from '../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../test/axe'
import { useOrdemStore } from '../../../../stores/characterStore'
import { ProgressionStep } from '../ProgressionStep'
import { getProgressionStepView } from '../useProgressionStepView'

interface OpenOptions {
  help?: boolean
  /** O que falta na etapa; sem ele, o que o motor diz da ficha. */
  pending?: string[]
}

/** O `onOpenStep` é só da Revisão: um espião que nunca deve ser chamado aqui. */
const onOpenStep = vi.fn()

function open(draft: OrdemCharacterDraft, { help = false, pending }: OpenOptions = {}) {
  useOrdemStore.setState({ view: 'wizard', currentId: null, currentStep: 'progression', draft: structuredClone(draft) })
  return render(
    <ProgressionStep
      help={help}
      onContinue={vi.fn()}
      pending={pending ?? getCreatorStepPending(draft, 'progression')}
      onOpenStep={onOpenStep}
    />,
  )
}

const CASES = new Map(incompleteDrafts())
function incomplete(label: string): OrdemCharacterDraft {
  const draft = CASES.get(label)
  if (!draft) throw new Error(`sem o caso "${label}"`)
  return structuredClone(draft)
}

const draft = () => useOrdemStore.getState().draft
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** O botão da seção, pelo começo do nome: o NEX e o título; depois vêm o escolhido e o estado. */
const section = (start: string) => screen.getByRole('button', { name: new RegExp(`^${escape(start)}`) })
const panel = (start: string) => document.getElementById(section(start).getAttribute('aria-controls')!)!

beforeEach(() => {
  localStorage.clear()
  useOrdemStore.setState({ library: [] })
  onOpenStep.mockClear()
})
afterEach(() => cleanup())

describe('a etapa Trilha e poderes', () => {
  it('sem a classe: o que falta e o botão até a Classe, pelo store, que o "Resolver agora" alcança', async () => {
    open(ordemDraft({ nex: 10 }), { pending: ['Escolher a classe'] })
    expect(screen.getByRole('heading', { level: 2, name: 'Escolha a trilha e os poderes' })).toBeInTheDocument()
    expect(screen.getByText('Falta escolher a classe.')).toBeInTheDocument()
    const button = screen.getByRole('button', { name: 'Escolher a classe' })
    expect(focusPendingTarget()).toBe(true)
    expect(button).toHaveFocus()
    await userEvent.click(button)
    expect(useOrdemStore.getState().currentStep).toBe('class')
    expect(useOrdemStore.getState().returnToReview).toBe(false)
    expect(onOpenStep).not.toHaveBeenCalled()
  })

  it('o catálogo das trilhas mostra o que cada uma dá; escolhida, só ela, e o "Trocar de trilha" volta à lista', async () => {
    open({ ...completeDraft({ class: 'combatant', nex: 35 }), trilha: null })
    expect(screen.getByRole('heading', { level: 2, name: 'Escolha a trilha' })).toBeInTheDocument()
    // Ao abrir, a etapa não toma o foco.
    expect(document.body).toHaveFocus()
    const list = screen.getByRole('radiogroup', { name: 'Trilhas' })
    const warrior = within(list).getByRole('radio', { name: 'Guerreiro' })
    expect(warrior).toHaveAccessibleDescription(expect.stringContaining('NEX 40% · Revidar.'))
    // A habilidade que o NEX 35% ainda não alcança vem mais apagada.
    expect(within(list).getByText('NEX 40% · Revidar.').closest('[data-later]')).not.toBeNull()
    expect(within(list).getByText('NEX 10% · Técnica Letal.').closest('[data-later]')).toBeNull()

    await userEvent.click(warrior)
    expect(draft().trilha).toBe('warrior')
    expect(screen.queryByRole('radiogroup', { name: 'Trilhas' })).toBeNull()
    expect(screen.getByRole('heading', { level: 2, name: 'Guerreiro' })).toHaveFocus()
    expect(within(screen.getByRole('region', { name: 'Você ganha' })).getByText('NEX 10% · Técnica Letal.')).toBeInTheDocument()
    const later = screen.getByRole('region', { name: 'Nos próximos NEX' })
    expect(within(later).getByRole('list')).toHaveAttribute('data-later')
    expect(within(later).getByText('NEX 99% · Potência Máxima.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Trocar de trilha' }))
    const back = screen.getByRole('radio', { name: 'Guerreiro' })
    expect(back).toBeChecked()
    expect(back).toHaveFocus()
  })

  it('uma lista por vez: com a trilha por escolher, o espaço de poder espera fechado e abre depois dela', async () => {
    open({ ...completeDraft({ class: 'combatant', nex: 15 }), trilha: null, powerChoices: [] })
    expect(screen.getByRole('radiogroup', { name: 'Trilhas' })).toBeInTheDocument()
    expect(section('NEX 15% Poder de Combatente')).toHaveAttribute('aria-expanded', 'false')
    expect(section('NEX 15% Poder de Combatente')).toHaveAccessibleName('NEX 15% Poder de Combatente escolha 1')

    await userEvent.click(screen.getByRole('radio', { name: 'Guerreiro' }))
    expect(draft().trilha).toBe('warrior')
    expect(section('NEX 15% Poder de Combatente')).toHaveAttribute('aria-expanded', 'true')
    expect(within(panel('NEX 15% Poder de Combatente')).getByRole('radio', { name: 'Incansável' })).toBeVisible()
  })

  it('o "Ler" abre o texto inteiro da trilha numa folha, sem sair da etapa', async () => {
    open({ ...completeDraft({ class: 'combatant', nex: 35 }), trilha: null })
    await userEvent.click(screen.getByRole('button', { name: 'Ler Guerreiro' }))
    const sheet = screen.getByRole('dialog', { name: 'Guerreiro' })
    expect(within(sheet).getByText('NEX 99% · Potência Máxima.')).toBeInTheDocument()
    await userEvent.click(within(sheet).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(draft().trilha).toBeNull()
  })

  it('a trilha sem o requisito: o aviso com as duas saídas, e o "Ir para Perícias" vai pelo store', async () => {
    open(incomplete('Médico de Campo sem Medicina'))
    expect(screen.getByRole('heading', { level: 2, name: 'Médico de Campo' })).toBeInTheDocument()
    expect(screen.getByText('Médico de Campo pede treino em Medicina: troque de trilha ou treine Medicina na etapa Perícias.')).toBeInTheDocument()
    expect(focusPendingTarget()).toBe(true)
    expect(screen.getByRole('button', { name: 'Escolher outra trilha' })).toHaveFocus()
    await userEvent.click(screen.getByRole('button', { name: 'Ir para Perícias' }))
    expect(useOrdemStore.getState().currentStep).toBe('skills')
    expect(onOpenStep).not.toHaveBeenCalled()
  })

  it('o poder bloqueado fica apagado, com o motivo à vista; a busca acha pelo nome; escolher fecha a seção', async () => {
    const start = { ...completeDraft({ class: 'combatant', nex: 15 }), powerChoices: [] }
    open(start)
    const reason = getProgressionStepView(start, false).slots[0].options.find(option => option.value === 'two-weapon-fighting')!.reason!
    expect(section('NEX 15% Poder de Combatente')).toHaveAccessibleName('NEX 15% Poder de Combatente escolha 1')
    const slot = within(panel('NEX 15% Poder de Combatente'))
    const blocked = slot.getByRole('radio', { name: 'Combater com Duas Armas' })
    expect(blocked).toHaveAttribute('aria-disabled', 'true')
    expect(blocked).toHaveAccessibleDescription(expect.stringContaining(reason))
    await userEvent.click(blocked)
    expect(draft().powerChoices).toEqual([])

    await userEvent.type(slot.getByRole('searchbox', { name: 'Buscar poder' }), 'Incansável')
    expect(slot.queryByRole('radio', { name: 'Combater com Duas Armas' })).toBeNull()
    await userEvent.click(slot.getByRole('radio', { name: 'Incansável' }))
    expect(draft().powerChoices).toEqual(['tireless'])
    expect(section('NEX 15% Poder de Combatente')).toHaveAccessibleName('NEX 15% Poder de Combatente Incansável feito')
    expect(section('NEX 15% Poder de Combatente')).toHaveFocus()
  })

  it('o "Ler" do poder abre o texto inteiro, com o pré-requisito', async () => {
    open({ ...completeDraft({ class: 'combatant', nex: 15 }), powerChoices: [] })
    await userEvent.click(within(panel('NEX 15% Poder de Combatente')).getByRole('button', { name: 'Ler Combater com Duas Armas' }))
    const sheet = screen.getByRole('dialog', { name: 'Combater com Duas Armas' })
    expect(within(sheet).getByText('Pré-requisito:')).toBeInTheDocument()
    expect(within(sheet).getByText('Agilidade 3, treinado em Luta ou Pontaria.')).toBeInTheDocument()
  })

  it('trocar o poder com elemento pergunta antes e diz o que se perde; "Manter" não muda nada', async () => {
    const start = completeDraft({ class: 'occultist', nex: 45 }, { powers: ['element-specialist'] })
    open(start)
    const header = section('NEX 15% Poder de Ocultista')
    expect(header).toHaveAccessibleName(expect.stringContaining('Especialista em Elemento (Sangue)'))
    expect(header).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(header)
    const slot = within(panel('NEX 15% Poder de Ocultista'))
    expect(slot.getByRole('radio', { name: 'Sangue' })).toBeChecked()
    await userEvent.click(slot.getByRole('button', { name: 'Trocar de poder' }))
    expect(slot.getByRole('radio', { name: 'Especialista em Elemento' })).toHaveFocus()

    const other = getProgressionStepView(start, false).slots[0].options.find(option => !option.disabled && !option.checked)!
    await userEvent.click(slot.getByRole('radio', { name: other.name }))
    const question = screen.getByRole('alertdialog', { name: `Trocar Especialista em Elemento por ${other.name}?` })
    expect(question).toHaveAccessibleDescription('A troca apaga o que dependia da escolha anterior: o elemento do Especialista em Elemento (Sangue).')
    await userEvent.click(within(question).getByRole('button', { name: 'Manter Especialista em Elemento' }))
    expect(draft().powerChoices[0]).toBe('element-specialist')
    expect(draft().powerParams['slot-0']).toEqual(['blood'])

    await userEvent.click(slot.getByRole('radio', { name: other.name }))
    await userEvent.click(screen.getByRole('button', { name: `Trocar por ${other.name}` }))
    expect(draft().powerChoices[0]).toBe(other.value)
    expect(draft().powerParams['slot-0'] ?? []).toEqual([])
    // A seção se completa e fecha: o foco vai ao botão dela, e não ao body.
    expect(section('NEX 15% Poder de Ocultista')).toHaveFocus()
  })

  it('o elemento do poder: as pílulas com o nome do elemento, e escolher completa a seção', async () => {
    open(incomplete('Especialista em Elemento sem elemento'))
    const slot = within(panel('NEX 15% Poder de Ocultista'))
    const element = slot.getByRole('radiogroup', { name: 'Elemento' })
    expect(within(element).getAllByRole('radio').map(radio => radio.textContent)).toEqual(
      expect.arrayContaining(['Conhecimento', 'Energia', 'Morte', 'Sangue']),
    )
    expect(focusPendingTarget()).toBe(true)
    expect(element.contains(document.activeElement)).toBe(true)
    await userEvent.click(within(element).getByRole('radio', { name: 'Morte' }))
    expect(draft().powerParams['slot-0']).toEqual(['death'])
    expect(section('NEX 15% Poder de Ocultista')).toHaveAccessibleName('NEX 15% Poder de Ocultista Especialista em Elemento (Morte) feito')
    expect(section('NEX 15% Poder de Ocultista')).toHaveFocus()
  })

  it('o elemento do Mestre em Elemento: só o do Especialista fica livre, e o marcado noutro pede a troca (p. 34)', async () => {
    open(incomplete('Mestre em Elemento com outro elemento'))
    expect(section('NEX 45% Poder de Ocultista')).toHaveAccessibleName(/^NEX 45% Poder de Ocultista Mestre em Elemento \(Morte\)/)
    const slot = within(panel('NEX 45% Poder de Ocultista'))
    const element = slot.getByRole('radiogroup', { name: 'Elemento' })
    expect(slot.getAllByText('O pré-requisito pede o elemento do seu Especialista em Elemento: Sangue.').length).toBeGreaterThan(0)
    expect(within(element).getByRole('radio', { name: 'Morte' })).toBeChecked()
    // Bloqueada e focável, com o motivo ligado (DESIGN.md, Escolha); o toque não muda nada.
    const energy = within(element).getByRole('radio', { name: 'Energia' })
    expect(energy).toHaveAttribute('aria-disabled', 'true')
    expect(energy).toHaveAccessibleDescription('O pré-requisito pede o elemento do seu Especialista em Elemento: Sangue.')
    await userEvent.click(energy)
    expect(draft().powerParams['slot-2']).toEqual(['death'])
    expect(focusPendingTarget()).toBe(true)
    expect(element.contains(document.activeElement)).toBe(true)
    await userEvent.click(within(element).getByRole('radio', { name: 'Sangue' }))
    expect(draft().powerParams['slot-2']).toEqual(['blood'])
    expect(getCreatorStepPending(draft(), 'progression')).toEqual([])
  })

  it('a Versatilidade: o que ela dá hoje e a outra trilha, com a habilidade do NEX 10%', async () => {
    open(completeDraft({ class: 'specialist', nex: 50 }, { versatility: { kind: 'trilha', trilhaId: 'negotiator' } }))
    const header = section('NEX 50% Versatilidade')
    expect(header).toHaveAccessibleName('NEX 50% Versatilidade Negociador · Eloquência feito')
    await userEvent.click(header)
    const body = within(panel('NEX 50% Versatilidade'))
    expect(body.getByRole('heading', { level: 5, name: 'Negociador' })).toBeInTheDocument()
    expect(body.getByText('NEX 10% · Eloquência.')).toBeInTheDocument()
    // Olhar o outro modo não muda a ficha: a nota diz o que a Versatilidade dá hoje.
    await userEvent.click(body.getByRole('radio', { name: 'Poder de classe' }))
    expect(body.getByText('Hoje a Versatilidade dá o 1º poder da trilha Negociador. Escolher um poder troca a escolha.')).toBeInTheDocument()
    expect(draft().versatilityChoice).toEqual({ kind: 'trilha', trilhaId: 'negotiator' })
  })

  it('o "Resolver agora" vai ao ponto exato do primeiro item que falta, e só ele está marcado', () => {
    const labels = [
      'sem trilha', 'trilha de outra classe', 'trilha desconhecida', 'Médico de Campo sem Medicina', 'sem os poderes', 'um poder vazio',
      'poder sem o pré-requisito', 'poder de outra classe', 'poder repetido', 'sem a Versatilidade', 'Versatilidade com poder já escolhido',
      'Versatilidade com trilha de outra classe', 'Especialista em Elemento sem elemento', 'Mestre em Elemento com outro elemento',
    ]
    for (const label of labels) {
      const start = incomplete(label)
      expect(getCreatorStepPending(start, 'progression').length, label).toBeGreaterThan(0)
      open(start)
      expect(document.querySelectorAll('[data-pending-target]'), label).toHaveLength(1)
      expect(focusPendingTarget(), label).toBe(true)
      const active = document.activeElement as HTMLElement
      // O foco vai a uma opção ou a um botão, nunca ao campo de busca, que abriria o teclado.
      expect(active.getAttribute('type'), label).not.toBe('search')
      const view = getProgressionStepView(start, false)
      const target = view.firstPending
      if (target === 'trilha') {
        const where = screen.queryByRole('radiogroup', { name: 'Trilhas' }) ?? screen.getByRole('button', { name: 'Escolher outra trilha' }).parentElement!
        expect(where.contains(active), label).toBe(true)
      } else if (target === 'versatility') {
        expect(panel('NEX 50% Versatilidade').contains(active), label).toBe(true)
      } else {
        const slot = view.slots.find(item => item.key === target)!
        expect(panel(`NEX ${slot.nex}% Poder de ${view.className}`).contains(active), label).toBe(true)
      }
      cleanup()
    }
  })

  it('não tem violação do axe: o catálogo com a Ajuda, o elemento a escolher, o preso ao do Especialista, a Versatilidade e sem a classe', async () => {
    const catalog = open({ ...completeDraft({ class: 'combatant', nex: 35 }), trilha: null }, { help: true })
    expect(await axeViolations(catalog.container)).toEqual([])
    cleanup()
    const element = open(incomplete('Especialista em Elemento sem elemento'), { help: true })
    expect(await axeViolations(element.container)).toEqual([])
    cleanup()
    const tied = open(incomplete('Mestre em Elemento com outro elemento'))
    expect(await axeViolations(tied.container)).toEqual([])
    cleanup()
    const versatility = open(incomplete('Versatilidade com trilha de outra classe'), { help: true })
    expect(await axeViolations(versatility.container)).toEqual([])
    cleanup()
    const medic = open(incomplete('Médico de Campo sem Medicina'))
    expect(await axeViolations(medic.container)).toEqual([])
    cleanup()
    const missing = open(ordemDraft({ nex: 10 }), { pending: ['Escolher a classe'] })
    expect(await axeViolations(missing.container)).toEqual([])
  }, 60_000)
})
