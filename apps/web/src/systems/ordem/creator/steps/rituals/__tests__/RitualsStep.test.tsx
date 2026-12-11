import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getCreatorStepPending } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { RITUALS } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { completeDraft, ritualOfCircle } from '@rpg/rules/test/ordemFixtures'
import { axeViolations } from '../../../../../../test/axe'
import { PENDING_TARGET } from '../../../../../../core/ui/creator/pendingTarget'
import { useOrdemStore } from '../../../../stores/characterStore'
import { RitualsStep } from '../RitualsStep'

function open(draft: OrdemCharacterDraft, { help = false, pending = [] as string[] } = {}) {
  useOrdemStore.setState({ view: 'wizard', currentId: null, currentStep: 'rituals', draft: structuredClone(draft) })
  return render(<RitualsStep help={help} onContinue={vi.fn()} pending={pending} />)
}

/** Um Ocultista no NEX 5% com os rituais por escolher (ou os dados). */
function occultist(ritualChoices: (string | null)[] = [], ritualElementChoices: OrdemCharacterDraft['ritualElementChoices'] = {}): OrdemCharacterDraft {
  return { ...completeDraft({ class: 'occultist', nex: 5 }), ritualChoices, ritualElementChoices }
}

const draft = () => useOrdemStore.getState().draft
const slotButton = (n: number) => screen.getByRole('button', { name: new RegExp(`Ritual ${n}\\b`) })
const panelOf = (button: HTMLElement) => document.getElementById(button.getAttribute('aria-controls')!)!
const name = (id: string) => RITUALS.find(r => r.id === id)!.name

beforeEach(() => {
  localStorage.clear()
  useOrdemStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a etapa Rituais', () => {
  it('o espaço vazio começa aberto; marcar o ritual o fecha, com o escolhido no botão e o foco nele', async () => {
    open(occultist())
    const first = slotButton(1)
    expect(first).toHaveAttribute('aria-expanded', 'true')
    expect(first).toHaveTextContent('escolha 1')
    const id = ritualOfCircle(1)
    await userEvent.click(within(panelOf(first)).getByRole('radio', { name: name(id) }))
    expect(draft().ritualChoices[0]).toBe(id)
    expect(slotButton(1)).toHaveAttribute('aria-expanded', 'false')
    expect(slotButton(1)).toHaveTextContent(name(id))
    expect(slotButton(1)).toHaveTextContent('feito')
    expect(slotButton(1)).toHaveFocus()
    // Nos outros espaços, o ritual marcado fica bloqueado, com o motivo.
    expect(within(panelOf(slotButton(2))).getByRole('radio', { name: name(id) })).toHaveAttribute('aria-disabled', 'true')
    expect(within(panelOf(slotButton(2))).getAllByText('Já conhecido: Ritual 1 do Ocultista.').length).toBeGreaterThan(0)
  })

  it('a lista abre uma por vez: os espaços vazios depois do primeiro esperam fechados e abrem na vez deles', async () => {
    open(occultist())
    expect(slotButton(1)).toHaveAttribute('aria-expanded', 'true')
    for (const n of [2, 3]) {
      expect(slotButton(n)).toHaveAttribute('aria-expanded', 'false')
      expect(slotButton(n)).toHaveTextContent('escolha 1')
    }
    expect(screen.getAllByRole('radiogroup')).toHaveLength(1)

    await userEvent.click(within(panelOf(slotButton(1))).getByRole('radio', { name: name(ritualOfCircle(1)) }))
    expect(slotButton(1)).toHaveAttribute('aria-expanded', 'false')
    expect(slotButton(2)).toHaveAttribute('aria-expanded', 'true')
    expect(slotButton(3)).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getAllByRole('radiogroup')).toHaveLength(1)
  })

  it('o Amaldiçoar Arma pede o elemento: as pílulas entram com o foco, e o elemento fecha o espaço', async () => {
    open(occultist())
    await userEvent.click(within(panelOf(slotButton(1))).getByRole('radio', { name: 'Amaldiçoar Arma' }))
    expect(draft().ritualChoices[0]).toBe('amaldicoar-arma')
    const panel = panelOf(slotButton(1))
    const elements = within(panel).getByRole('radiogroup', { name: 'Elemento de Amaldiçoar Arma' })
    expect(within(elements).getAllByRole('radio')[0]).toHaveFocus()
    expect(slotButton(1)).toHaveTextContent('escolha 1')
    await userEvent.click(within(elements).getByRole('radio', { name: 'Sangue' }))
    expect(draft().ritualElementChoices).toEqual({ 0: 'blood' })
    expect(slotButton(1)).toHaveTextContent('Amaldiçoar Arma de Sangue')
    expect(slotButton(1)).toHaveFocus()
  })

  it('trocar o ritual que já tem elemento pergunta antes, porque o elemento sai junto', async () => {
    open(occultist(['amaldicoar-arma'], { 0: 'blood' }))
    await userEvent.click(slotButton(1))
    const other = ritualOfCircle(1)
    await userEvent.click(within(panelOf(slotButton(1))).getByRole('radio', { name: name(other) }))
    const dialog = screen.getByRole('alertdialog', { name: `Trocar Amaldiçoar Arma de Sangue por ${name(other)}?` })
    expect(dialog).toHaveTextContent('A troca apaga o que dependia da escolha anterior: o elemento Sangue.')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Manter Amaldiçoar Arma de Sangue' }))
    expect(draft().ritualChoices[0]).toBe('amaldicoar-arma')

    await userEvent.click(within(panelOf(slotButton(1))).getByRole('radio', { name: name(other) }))
    await userEvent.click(screen.getByRole('button', { name: `Trocar por ${name(other)}` }))
    expect(draft().ritualChoices[0]).toBe(other)
    expect(draft().ritualElementChoices).toEqual({})
  })

  it('"Ler" abre o texto inteiro numa folha, sem marcar nada, e o foco volta ao "Ler"', async () => {
    open(occultist())
    const read = within(panelOf(slotButton(1))).getByRole('button', { name: 'Ler Amaldiçoar Arma' })
    await userEvent.click(read)
    const sheet = screen.getByRole('dialog', { name: 'Amaldiçoar Arma' })
    expect(sheet).toHaveTextContent('Ritual de 1º círculo')
    expect(within(sheet).getByText('Custo')).toBeInTheDocument()
    expect(draft().ritualChoices).toEqual([])
    await userEvent.click(within(sheet).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(read).toHaveFocus()
  })

  it('o "Resolver agora" cai no primeiro espaço que o motor cobra', () => {
    const d = occultist([ritualOfCircle(1)])
    const { container } = open(d, { pending: getCreatorStepPending(d, 'rituals') })
    const marked = container.querySelectorAll(`[${PENDING_TARGET}]`)
    expect(marked).toHaveLength(1)
    expect(within(marked[0] as HTMLElement).getAllByRole('radiogroup')[0]).toHaveAccessibleName('Ritual 2, Inicial · 1º círculo')
    cleanup()
    const none = open(d)
    expect(none.container.querySelector(`[${PENDING_TARGET}]`)).toBeNull()
  })

  it('a Ajuda ligada traz o custo por círculo e a DT', () => {
    open(occultist(), { help: true })
    expect(screen.getByText('Custo pela Tabela 5.2: 1º círculo, 1 PE; 2º, 3 PE; 3º, 6 PE; 4º, 10 PE.')).toBeInTheDocument()
    expect(screen.getByText(/^DT para resistir aos seus rituais \(p\. 121\): 10 \+ limite de PE/)).toBeInTheDocument()
  })

  it('a trilha ensina o Amaldiçoar Arma: texto, com o elemento à escolha', async () => {
    open(completeDraft({ class: 'occultist', nex: 10, trilha: 'paranormal-blade' }))
    const section = screen.getByRole('region', { name: 'Rituais da trilha' })
    expect(section).toHaveTextContent('Fonte: Lâmina Maldita (Trilha Lâmina Paranormal)')
    await userEvent.click(within(section).getByRole('radio', { name: 'Morte' }))
    expect(draft().ritualElementChoices).toMatchObject({ 'granted:amaldicoar-arma': 'death' })
  })

  // M18 da sexta auditoria: o motor cobra o elemento do Amaldiçoar Arma que a trilha ensina (p. 124).
  it('sem o elemento do Amaldiçoar Arma da trilha, o "Resolver agora" cai nele, com o contador', () => {
    const d = completeDraft({ class: 'occultist', nex: 10, trilha: 'paranormal-blade' })
    delete d.ritualElementChoices['granted:amaldicoar-arma']
    const { container } = open(d, { pending: getCreatorStepPending(d, 'rituals') })
    const marked = container.querySelectorAll(`[${PENDING_TARGET}]`)
    expect(marked).toHaveLength(1)
    expect(within(marked[0] as HTMLElement).getByRole('radiogroup')).toHaveAccessibleName('Elemento de Amaldiçoar Arma')
    expect(marked[0]).toHaveTextContent('escolha 1')
  })

  // O axe sobre a etapa inteira, com a Ajuda, leva perto de 2 s sozinho, e passou dos 5 s do padrão com a
  // suíte toda rodando junto.
  it('não tem violação do axe', async () => {
    const { container } = open(occultist(['amaldicoar-arma']), { help: true })
    expect(await axeViolations(container)).toEqual([])
  }, 30_000)
})
