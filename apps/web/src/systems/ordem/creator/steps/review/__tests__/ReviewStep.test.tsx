import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { CreatorStep } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { completeDraft, ordemDraft } from '@rpg/rules/test/ordemFixtures'
import { axeViolations } from '../../../../../../test/axe'
import { useOrdemStore } from '../../../../stores/characterStore'
import { ReviewStep } from '../ReviewStep'

function open(draft: OrdemCharacterDraft, { help = false, onOpenStep }: { help?: boolean; onOpenStep?: (step: CreatorStep) => void } = {}) {
  useOrdemStore.setState({
    view: 'wizard', currentId: 'ficha-teste', currentStep: 'review', draft: structuredClone(draft), returnToReview: false, ready: false,
  })
  return render(<ReviewStep help={help} onContinue={vi.fn()} pending={[]} onOpenStep={onOpenStep} />)
}

/** O valor de um número da grade: o `dd` logo depois do rótulo, no `dl` do `StatGrid`. */
const stat = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling as HTMLElement
const store = () => useOrdemStore.getState()
const LIA = () => completeDraft({ name: 'Agente Lia', class: 'combatant', nex: 5 })

beforeEach(() => {
  localStorage.clear()
  useOrdemStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a Revisão do Ordem', () => {
  it('com pendência: o que falta no topo, cada item com "Resolver", e os números esperam em "—"', async () => {
    open(ordemDraft())
    expect(screen.getByText('Faltam 4 coisas')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Sem nome ainda' })).toHaveAttribute('data-unnamed')
    for (const label of ['PV', 'PE', 'Sanidade', 'Defesa']) {
      expect(stat(label)).toHaveTextContent('—sem valor ainda')
      expect(within(stat(label)).getByText('—')).toHaveAttribute('aria-hidden', 'true')
    }
    expect(screen.getByText('Os números com — dependem do que ainda falta escolher.')).toBeInTheDocument()
    // Quem diz quanto falta para concluir é a casca: a Revisão não tem região viva.
    expect(screen.queryByRole('status')).toBeNull()

    // Sem a casca, o "Resolver" vai à etapa pelo store, com a volta à Revisão.
    await userEvent.click(screen.getByRole('button', { name: 'Resolver: Classe, escolher a classe' }))
    expect(store()).toMatchObject({ currentStep: 'class', returnToReview: true })
  })

  it('sem pendência: sem a faixa do que falta, os números da ficha, e o "Alterar" leva à etapa e volta', async () => {
    open(LIA())
    expect(screen.queryByText(/^Faltam? \d/)).toBeNull()
    expect(screen.getByRole('heading', { name: 'Agente Lia' })).not.toHaveAttribute('data-unnamed')
    expect(screen.getByText('Acadêmico · Combatente · NEX 5%')).toBeInTheDocument()
    expect(stat('PV')).toHaveTextContent('28')
    expect(stat('PE')).toHaveTextContent('8')
    expect(stat('Sanidade')).toHaveTextContent('15')
    expect(stat('Defesa')).toHaveTextContent('12')
    expect(screen.queryByText(/dependem do que ainda falta escolher/)).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Alterar Classe' }))
    expect(store()).toMatchObject({ currentStep: 'class', returnToReview: true })
  })

  it('com a casca, o "Resolver" e o "Alterar" são dela (onOpenStep)', async () => {
    const onOpenStep = vi.fn()
    open(ordemDraft(), { onOpenStep })
    await userEvent.click(screen.getByRole('button', { name: 'Resolver: Nome e NEX, dar um nome ao personagem' }))
    await userEvent.click(screen.getByRole('button', { name: 'Alterar Origem' }))
    expect(onOpenStep.mock.calls).toEqual([['name'], ['origin']])
    expect(store()).toMatchObject({ currentStep: 'review', returnToReview: false })
  })

  it('a seção de cada etapa: o que falta em laranja, os avisos que não travam e o "ver mais" da longa', async () => {
    open(completeDraft({ class: 'combatant', nex: 5, equipmentChoices: ['escudo', 'faca', 'faca#2', 'faca#3', 'faca#4'] }))
    expect(screen.getByText('Recruta · 5 itens · 6 de 5 espaços')).toBeInTheDocument()
    expect(screen.getByText(/^Sobrecarregado: 6 de 5 espaços\./)).toBeInTheDocument()
    expect(screen.getByText(/^Sem proficiência em Escudo:/)).toBeInTheDocument()
    const more = screen.getByRole('button', { name: 'Ver o equipamento' })
    expect(more).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(more)
    expect(more).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Carga: 6 de 5 espaços')).toBeVisible()
    cleanup()

    open(ordemDraft())
    expect(screen.getByText('Falta: escolher a classe.')).toHaveClass('text-warning')
  })

  it('a Ajuda ligada traz as contas que o motor dá', () => {
    open(completeDraft({ origin: 'repentant-cultist', class: 'occultist', nex: 5 }), { help: true })
    expect(screen.getByText('Ajuda ligada.')).toBeInTheDocument()
    expect(screen.getByText(/^Limite de PE por turno: \d+\.$/)).toBeInTheDocument()
    expect(screen.getByText('A Sanidade já vem com −10: Traços do Outro Lado, −10 (metade da Sanidade inicial da classe).')).toBeInTheDocument()
  })

  it('não tem violação do axe, com e sem pendência', async () => {
    const blank = open(ordemDraft(), { help: true })
    expect(await axeViolations(blank.container)).toEqual([])
    cleanup()
    const done = open(completeDraft({ class: 'combatant', nex: 5, equipmentChoices: ['escudo', 'faca', 'faca#2', 'faca#3', 'faca#4'] }), { help: true })
    expect(await axeViolations(done.container)).toEqual([])
  })
})
