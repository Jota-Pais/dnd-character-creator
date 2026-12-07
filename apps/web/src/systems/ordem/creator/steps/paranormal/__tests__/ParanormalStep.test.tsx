import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getCreatorStepPending } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { completeDraft, incompleteDrafts } from '@rpg/rules/test/ordemFixtures'
import { focusPendingTarget } from '../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../test/axe'
import { useOrdemStore } from '../../../../stores/characterStore'
import { ParanormalStep } from '../ParanormalStep'
import type { SourceView } from '../sourceView'
import { getParanormalStepView, type ParanormalStepView } from '../useParanormalStepView'

interface OpenOptions {
  help?: boolean
  /** O que falta na etapa; sem ele, o que o motor diz da ficha. */
  pending?: string[]
}

/** O `onOpenStep` é só da Revisão: um espião que nunca deve ser chamado aqui. */
const onOpenStep = vi.fn()

function open(draft: OrdemCharacterDraft, { help = false, pending }: OpenOptions = {}) {
  useOrdemStore.setState({ view: 'wizard', currentId: null, currentStep: 'paranormal', draft: structuredClone(draft) })
  return render(
    <ParanormalStep
      help={help}
      onContinue={vi.fn()}
      pending={pending ?? getCreatorStepPending(draft, 'paranormal')}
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
/** O botão da seção, pelo começo do nome: o NEX (ou "Origem") e o título; depois vêm o escolhido e o estado. */
const section = (start: string) => screen.getByRole('button', { name: new RegExp(`^${escape(start)}`) })
const panel = (start: string) => document.getElementById(section(start).getAttribute('aria-controls')!)!

function sourceOf(view: ParanormalStepView, key: string): SourceView {
  const found = view.sections.flatMap(item => (item.kind === 'source' && item.view.key === key ? [item.view] : []))[0]
  if (!found) throw new Error(`sem a fonte ${key}`)
  return found
}

/** O começo do nome da seção do primeiro item que falta: "NEX 50% Afinidade", "NEX 30% Transcender". */
function pendingSection(view: ParanormalStepView): string {
  if (view.firstPending === 'affinity') return 'NEX 50% Afinidade'
  const source = sourceOf(view, view.firstPending!)
  return `${source.meta} ${source.title}`
}

const resistTranscend = () => completeDraft(
  { class: 'combatant', nex: 15 },
  { powers: ['transcend'], paranormal: { 'slot-0': { powerId: 'resist-element', element: 'death' } } },
)

beforeEach(() => {
  localStorage.clear()
  useOrdemStore.setState({ library: [] })
  onOpenStep.mockClear()
})
afterEach(() => cleanup())

describe('a etapa Poderes paranormais', () => {
  it('a fonte sem poder: a lista com o elemento de cada poder, o motivo do bloqueio e a busca pelo elemento', async () => {
    open(incomplete('Transcender sem poder'))
    expect(screen.getByRole('heading', { level: 2, name: 'Escolha os poderes paranormais' })).toBeInTheDocument()
    // Ao abrir, a etapa não toma o foco.
    expect(document.body).toHaveFocus()
    const header = section('NEX 15% Transcender')
    expect(header).toHaveAccessibleName('NEX 15% Transcender escolha 1')
    expect(header).toHaveAttribute('aria-expanded', 'true')
    const body = within(panel('NEX 15% Transcender'))
    const list = body.getByRole('radiogroup', { name: 'Poderes paranormais para o Transcender do NEX 15%' })
    const precognition = within(list).getByRole('radio', { name: 'Precognição' })
    expect(precognition).toHaveAttribute('aria-disabled', 'true')
    const view = getParanormalStepView(incomplete('Transcender sem poder'), false)
    const reason = sourceOf(view, 'slot-0').options.find(option => option.value === 'precognition')!.reason!
    expect(precognition).toHaveAccessibleDescription(expect.stringContaining(reason))
    // O elemento de cada poder vai com o ícone e o nome; os gerais dizem "Geral".
    expect(precognition).toHaveAccessibleDescription(expect.stringContaining('Conhecimento'))
    expect(within(list).getByRole('radio', { name: 'Aprender Ritual' })).toHaveAccessibleDescription(expect.stringContaining('Geral'))
    await userEvent.click(precognition)
    expect(draft().paranormalPowerChoices['slot-0']).toBeUndefined()

    await userEvent.type(body.getByRole('searchbox', { name: 'Buscar poder paranormal' }), 'Sangue')
    expect(within(list).queryByRole('radio', { name: 'Percepção Paranormal' })).toBeNull()
    await userEvent.click(within(list).getByRole('radio', { name: 'Arma de Sangue' }))
    expect(draft().paranormalPowerChoices['slot-0']).toEqual({ powerId: 'blood-weapon' })
    expect(section('NEX 15% Transcender')).toHaveAccessibleName('NEX 15% Transcender Arma de Sangue feito')
    expect(section('NEX 15% Transcender')).toHaveFocus()
  })

  it('o "Ler" abre o texto inteiro do poder, com o elemento e a linha Afinidade', async () => {
    open(incomplete('Transcender sem poder'))
    await userEvent.click(within(panel('NEX 15% Transcender')).getByRole('button', { name: 'Ler Percepção Paranormal' }))
    const sheet = screen.getByRole('dialog', { name: 'Percepção Paranormal' })
    expect(within(sheet).getByText('Elemento:')).toBeInTheDocument()
    expect(within(sheet).getByText('Conhecimento')).toBeInTheDocument()
    expect(within(sheet).getByText('Você pode rolar novamente até dois dados com resultado menor que 10.')).toBeInTheDocument()
  })

  it('trocar o poder com o elemento escolhido pergunta antes e diz o que se perde', async () => {
    open(resistTranscend())
    const header = section('NEX 15% Transcender')
    expect(header).toHaveAccessibleName('NEX 15% Transcender Resistir a Elemento (Morte) feito')
    expect(header).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(header)
    const body = within(panel('NEX 15% Transcender'))
    expect(body.getByRole('heading', { level: 4, name: 'Resistir a Elemento' })).toBeInTheDocument()
    expect(body.getByRole('radiogroup', { name: 'Elemento' })).toBeInTheDocument()
    expect(body.getByRole('radio', { name: 'Morte' })).toBeChecked()
    // A linha Afinidade que vem depois, em tom mais fraco, com quando ela vem.
    expect(body.getByText('Afinidade.').closest('[data-later]')).not.toBeNull()
    expect(body.getByText('A linha Afinidade vem na 2ª escolha deste poder, com afinidade com Morte.')).toBeInTheDocument()

    await userEvent.click(body.getByRole('button', { name: 'Trocar de poder' }))
    expect(body.getByRole('radio', { name: 'Resistir a Elemento' })).toHaveFocus()
    await userEvent.click(body.getByRole('radio', { name: 'Percepção Paranormal' }))
    const question = screen.getByRole('alertdialog', { name: 'Trocar Resistir a Elemento por Percepção Paranormal?' })
    expect(question).toHaveAccessibleDescription('A troca apaga o que dependia da escolha anterior: o elemento de Resistir a Elemento (Morte).')
    await userEvent.click(within(question).getByRole('button', { name: 'Manter Resistir a Elemento' }))
    expect(draft().paranormalPowerChoices['slot-0']).toEqual({ powerId: 'resist-element', element: 'death' })

    await userEvent.click(body.getByRole('radio', { name: 'Percepção Paranormal' }))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar por Percepção Paranormal' }))
    expect(draft().paranormalPowerChoices['slot-0']).toEqual({ powerId: 'paranormal-perception' })
    expect(section('NEX 15% Transcender')).toHaveFocus()
  })

  it('o poder sem o pré-requisito: o aviso com o "Escolher outro poder", que o "Resolver agora" alcança', async () => {
    open(incomplete('poder paranormal sem o pré-requisito'))
    expect(section('NEX 15% Transcender')).toHaveAccessibleName('NEX 15% Transcender Precognição trocar')
    expect(focusPendingTarget()).toBe(true)
    const button = screen.getByRole('button', { name: 'Escolher outro poder' })
    expect(button).toHaveFocus()
    await userEvent.click(button)
    const marked = screen.getByRole('radio', { name: 'Precognição' })
    expect(marked).toBeChecked()
    expect(marked).toHaveFocus()
  })

  it('a Expansão de Conhecimento: o poder de outra classe, com a busca, e o elemento dele', async () => {
    open(incomplete('Expansão sem poder de classe'))
    const body = within(panel('NEX 30% Transcender'))
    expect(body.getByRole('heading', { level: 4, name: 'Expansão de Conhecimento' })).toBeInTheDocument()
    const list = body.getByRole('radiogroup', { name: 'Poder de outra classe' })
    expect(focusPendingTarget()).toBe(true)
    expect(list.contains(document.activeElement)).toBe(true)
    await userEvent.type(body.getByRole('searchbox', { name: 'Buscar poder de outra classe' }), 'Ocultista')
    const specialist = within(list).getByRole('radio', { name: 'Especialista em Elemento' })
    expect(specialist).toHaveAccessibleDescription(expect.stringContaining('Poder do Ocultista'))
    await userEvent.click(specialist)
    expect(draft().paranormalPowerChoices['slot-1']).toEqual({ powerId: 'knowledge-expansion', classPowerId: 'element-specialist' })
    expect(body.getByRole('heading', { level: 5, name: 'Especialista em Elemento' })).toHaveFocus()
    expect(section('NEX 30% Transcender')).toHaveAccessibleName(expect.stringMatching(/ escolha 1$/))

    const element = body.getByRole('radiogroup', { name: 'Elemento' })
    await userEvent.click(within(element).getByRole('radio', { name: 'Energia' }))
    expect(draft().paranormalPowerChoices['slot-1']?.classPowerParams).toEqual(['energy'])
    expect(section('NEX 30% Transcender')).toHaveAccessibleName(
      'NEX 30% Transcender Expansão de Conhecimento · Especialista em Elemento (Energia) feito',
    )
    expect(section('NEX 30% Transcender')).toHaveFocus()
  })

  it('trocar o poder ensinado com elemento também pergunta antes', async () => {
    const start = completeDraft(
      { class: 'combatant', nex: 30 },
      {
        powers: ['transcend', 'transcend'],
        paranormal: {
          'slot-0': { powerId: 'paranormal-perception' },
          'slot-1': { powerId: 'knowledge-expansion', classPowerId: 'element-specialist', classPowerParams: ['blood'] },
        },
      },
    )
    open(start)
    await userEvent.click(section('NEX 30% Transcender'))
    const body = within(panel('NEX 30% Transcender'))
    await userEvent.click(body.getByRole('button', { name: 'Trocar de poder de outra classe' }))
    const other = sourceOf(getParanormalStepView(start, false), 'slot-1').chosen!.expansion!.options
      .find(option => !option.disabled && !option.checked)!
    await userEvent.click(body.getByRole('radio', { name: other.name }))
    const question = screen.getByRole('alertdialog', { name: `Trocar Especialista em Elemento por ${other.name}?` })
    expect(question).toHaveAccessibleDescription('A troca apaga o que dependia da escolha anterior: o elemento do Especialista em Elemento (Sangue).')
    await userEvent.click(within(question).getByRole('button', { name: `Trocar por ${other.name}` }))
    expect(draft().paranormalPowerChoices['slot-1']?.classPowerId).toBe(other.value)
    expect(draft().paranormalPowerChoices['slot-1']?.classPowerParams).toBeUndefined()
  })

  it('a afinidade do NEX 50%: o estado e os elementos com o nome; o "Resolver agora" vai a ela', async () => {
    open(incomplete('sem elemento de afinidade'))
    expect(screen.getByRole('heading', { level: 2, name: 'Escolha a afinidade' })).toBeInTheDocument()
    expect(section('NEX 50% Afinidade')).toHaveAccessibleName('NEX 50% Afinidade escolha 1')
    const body = within(panel('NEX 50% Afinidade'))
    expect(body.getByText('Na primeira vez que você transcender a partir do NEX 50%, a conexão com o elemento vira afinidade.')).toBeInTheDocument()
    const group = body.getByRole('radiogroup', { name: 'Elemento de afinidade' })
    expect(focusPendingTarget()).toBe(true)
    expect(group.contains(document.activeElement)).toBe(true)
    await userEvent.click(within(group).getByRole('radio', { name: 'Conhecimento' }))
    expect(draft().affinityElement).toBe('knowledge')
    expect(section('NEX 50% Afinidade')).toHaveAccessibleName('NEX 50% Afinidade Conhecimento feito')
    expect(section('NEX 50% Afinidade')).toHaveFocus()
  })

  it('sem fonte de poder: a nota de onde ele vem, e o guardado acima do NEX não some', () => {
    open({ ...resistTranscend(), nex: 10 }, { pending: [] })
    expect(screen.getByText(
      'Nenhum poder paranormal para escolher: ele vem do Transcender, na etapa Trilha e poderes, ou da origem Cultista Arrependido.',
    )).toBeInTheDocument()
    expect(screen.getByText('Acima do seu NEX, fica guardado e volta quando ele chegar lá: Resistir a Elemento (NEX 15%).')).toBeInTheDocument()
  })

  it('o "Resolver agora" vai ao ponto exato do primeiro item que falta, e só ele está marcado', () => {
    const labels = [
      'sem elemento de afinidade', 'Transcender sem poder', 'poder paranormal desconhecido', 'Resistir a Elemento sem elemento',
      'poder paranormal sem o pré-requisito', 'Expansão sem poder de classe', 'Expansão com poder de classe desconhecido',
      'Expansão com poder da própria classe', 'Expansão com poder sem o pré-requisito', 'Expansão com Especialista em Elemento sem elemento',
      'Expansão com Especialista em Elemento e dois elementos', 'Expansão sem um poder de Conhecimento antes', 'poder repetido sem afinidade',
    ]
    for (const label of labels) {
      const start = incomplete(label)
      expect(getCreatorStepPending(start, 'paranormal').length, label).toBeGreaterThan(0)
      open(start)
      expect(document.querySelectorAll('[data-pending-target]'), label).toHaveLength(1)
      expect(focusPendingTarget(), label).toBe(true)
      const active = document.activeElement as HTMLElement
      // O foco vai a uma opção ou a um botão, nunca ao campo de busca, que abriria o teclado.
      expect(active.getAttribute('type'), label).not.toBe('search')
      expect(panel(pendingSection(getParanormalStepView(start, false))).contains(active), label).toBe(true)
      cleanup()
    }
  })

  it('não tem violação do axe: a afinidade e a fonte com a Ajuda, a Expansão com o elemento e a lista', async () => {
    const affinity = open(incomplete('sem elemento de afinidade'), { help: true })
    expect(await axeViolations(affinity.container)).toEqual([])
    cleanup()
    const expansion = open(incomplete('Expansão com Especialista em Elemento sem elemento'), { help: true })
    expect(await axeViolations(expansion.container)).toEqual([])
    cleanup()
    const list = open(incomplete('Transcender sem poder'))
    expect(await axeViolations(list.container)).toEqual([])
    cleanup()
    const issue = open(incomplete('Expansão com poder da própria classe'))
    expect(await axeViolations(issue.container)).toEqual([])
    cleanup()
    const empty = open({ ...resistTranscend(), nex: 10 }, { pending: [] })
    expect(await axeViolations(empty.container)).toEqual([])
  }, 60_000)
})
