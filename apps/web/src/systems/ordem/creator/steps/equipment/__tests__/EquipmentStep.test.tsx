import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getCreatorStepPending } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { completeDraft, incompleteDrafts } from '@rpg/rules/test/ordemFixtures'
import { focusPendingTarget } from '../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../test/axe'
import { useOrdemStore } from '../../../../stores/characterStore'
import { EquipmentStep } from '../EquipmentStep'
import { getKnownRituals } from '../knownRituals'
import { geared, recruit } from './drafts'

interface OpenOptions {
  help?: boolean
  /** O que falta na etapa; sem ele, o que o motor diz da ficha. */
  pending?: string[]
}

/** O `onOpenStep` é só da Revisão: um espião que nunca deve ser chamado aqui. */
const onOpenStep = vi.fn()

function open(draft: OrdemCharacterDraft, { help = false, pending }: OpenOptions = {}) {
  useOrdemStore.setState({ view: 'wizard', currentId: null, currentStep: 'equipment', draft: structuredClone(draft) })
  return render(
    <EquipmentStep help={help} onContinue={vi.fn()} pending={pending ?? getCreatorStepPending(draft, 'equipment')} onOpenStep={onOpenStep} />,
  )
}

const draft = () => useOrdemStore.getState().draft
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** O botão de uma escolha da unidade, pelo começo do nome: depois do título vêm o escolhido e o estado. */
const section = (title: string) => screen.getByRole('button', { name: new RegExp(`^${escape(title)}`) })
const addButton = () => screen.getByRole('button', { name: 'Adicionar item' })
const catalog = () => screen.getByRole('dialog', { name: 'Adicionar item' })

/** As fichas incompletas do leque do motor, pelo nome do caso. */
const CASES = new Map(incompleteDrafts())
const caseDraft = (label: string) => CASES.get(label)!

beforeEach(() => {
  localStorage.clear()
  useOrdemStore.setState({ library: [] })
  onOpenStep.mockClear()
})
afterEach(() => cleanup())

describe('a etapa Equipamento e patente', () => {
  it('sem item: a lista vazia e a patente em cima; ao abrir, a etapa não toma o foco', () => {
    open(recruit())
    expect(screen.getByRole('heading', { level: 2, name: 'Requisite o equipamento' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Patente e limites' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Recruta' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('meter', { name: 'Carga' })).toHaveAttribute('aria-valuetext', '0 de 5 espaços')
    expect(screen.getByText('Nenhum item ainda. Adicione armas, proteções e o que mais a missão pedir.')).toBeInTheDocument()
    expect(document.body).toHaveFocus()
  })

  it('o catálogo adiciona e conta; remover a unidade sem escolha tira na hora, com o foco no "Adicionar item"', async () => {
    open(recruit())
    await userEvent.click(addButton())
    await userEvent.type(within(catalog()).getByRole('searchbox', { name: 'Buscar item' }), 'faca')
    await userEvent.click(within(catalog()).getByRole('button', { name: 'Adicionar Faca' }))
    expect(draft().equipmentChoices).toEqual(['faca'])
    expect(within(catalog()).getByText('Faca: agora você tem 1.')).toBeInTheDocument()
    await userEvent.click(within(catalog()).getByRole('button', { name: 'Adicionar Faca' }))
    expect(draft().equipmentChoices).toEqual(['faca', 'faca#2'])
    expect(within(catalog()).getByText('Faca: agora você tem 2.')).toBeInTheDocument()

    await userEvent.click(within(catalog()).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(addButton()).toHaveFocus()
    expect(screen.getByRole('heading', { level: 4, name: 'Faca #1' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Remover Faca #2' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().equipmentChoices).toEqual(['faca'])
    expect(screen.getByRole('heading', { level: 4, name: 'Faca' })).toBeInTheDocument()
    expect(screen.getByText('Faca #2 saiu da lista.')).toBeInTheDocument()
    expect(addButton()).toHaveFocus()
  })

  it('remover a unidade com escolhas pergunta antes, com o que se perde; confirmado, o foco vai ao "Adicionar item"', async () => {
    open(geared())
    await userEvent.click(screen.getByRole('button', { name: 'Remover Vestimenta' }))
    let dialog = screen.getByRole('alertdialog', { name: 'Remover Vestimenta?' })
    expect(dialog).toHaveAccessibleDescription(
      'Remover apaga o que você escolheu no item: a modificação Função Adicional e as perícias Diplomacia e Intimidação.',
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'Manter Vestimenta' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().equipmentChoices).toContain('vestimenta')
    expect(screen.getByRole('button', { name: 'Remover Vestimenta' })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Remover Vestimenta' }))
    dialog = screen.getByRole('alertdialog', { name: 'Remover Vestimenta?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Remover Vestimenta' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().equipmentChoices).not.toContain('vestimenta')
    expect(draft().accessorySkillChoices).toEqual({ utensilio: ['stealth'] })
    expect(draft().equipmentModifications).toEqual({ utensilio: ['instrumental'] })
    expect(screen.queryByRole('heading', { level: 4, name: 'Vestimenta' })).toBeNull()
    expect(addButton()).toHaveFocus()
  })

  it('a folha Modificar: marca e desmarca modificação e maldição, diz a categoria nova e o motivo do que não cabe', async () => {
    open(geared())
    const modify = screen.getByRole('button', { name: 'Modificar Faca #1' })
    await userEvent.click(modify)
    const sheet = screen.getByRole('dialog', { name: 'Modificar Faca #1' })
    expect(within(sheet).getByText('Categoria II')).toBeInTheDocument()

    await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Certeira' }))
    expect(draft().equipmentModifications.faca).toEqual(['certeira'])
    expect(within(sheet).getByText('Categoria III')).toBeInTheDocument()

    const ritualistica = within(sheet).getByRole('checkbox', { name: 'Ritualística' })
    expect(ritualistica).toHaveAttribute('aria-disabled', 'true')
    expect(ritualistica).toHaveAccessibleDescription(/Oposta a Lancinante, de Sangue: elementos opostos não ficam no mesmo item \(p\. 144\)\.$/)
    await userEvent.click(ritualistica)
    expect(draft().equipmentCurses.faca).toEqual(['lancinante'])

    await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Lancinante' }))
    expect(draft().equipmentCurses.faca).toBeUndefined()
    await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Ritualística' }))
    expect(draft().equipmentCurses.faca).toEqual(['ritualistica'])

    await userEvent.click(within(sheet).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(modify).toHaveFocus()
  })

  it('a vaga cheia: o item que não cabe fica apagado no catálogo, com o motivo, e o toque não faz nada', async () => {
    open(recruit(['revolver', 'katana']))
    expect(screen.getByText('2 de 2 em uso')).toBeInTheDocument()
    await userEvent.click(addButton())
    await userEvent.type(within(catalog()).getByRole('searchbox', { name: 'Buscar item' }), 'pistola')
    const pistol = within(catalog()).getByRole('button', { name: 'Adicionar Pistola' })
    expect(pistol).toHaveAttribute('aria-disabled', 'true')
    expect(pistol).toHaveAccessibleDescription('Sem vaga: Recruta tem 2 vagas de categoria I ou maior para 3 itens.')
    await userEvent.click(pistol)
    expect(draft().equipmentChoices).toEqual(['revolver', 'katana'])
  })

  it('o item que só cabe com A Favorita: o "Adicionar como" põe a unidade e marca o item', async () => {
    open(completeDraft({ class: 'combatant', nex: 10, trilha: 'annihilator', equipmentChoices: ['revolver', 'pistola'] }))
    await userEvent.click(addButton())
    await userEvent.type(within(catalog()).getByRole('searchbox', { name: 'Buscar item' }), 'katana')
    expect(within(catalog()).getByRole('button', { name: 'Adicionar Katana' })).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(within(catalog()).getByRole('button', { name: 'Adicionar como A Favorita' }))
    expect(draft().equipmentChoices).toEqual(['revolver', 'pistola', 'katana'])
    expect(draft().favoriteWeapon).toBe('katana')
  })

  it('a perícia do acessório: aberta enquanto falta, sem Luta nem Pontaria; escolhida, fecha com o escolhido e o foco no botão', async () => {
    open(recruit(['utensilio']))
    expect(section('Perícia (+2)')).toHaveAttribute('aria-expanded', 'true')
    expect(section('Perícia (+2)')).toHaveAccessibleName(/^Perícia \(\+2\)\s+escolha 1$/)
    const group = screen.getByRole('radiogroup', { name: 'Perícia (+2): Utensílio' })
    expect(within(group).queryByRole('radio', { name: 'Luta' })).toBeNull()
    expect(within(group).queryByRole('radio', { name: 'Pontaria' })).toBeNull()
    await userEvent.click(within(group).getByRole('radio', { name: 'Furtividade' }))
    expect(draft().accessorySkillChoices).toEqual({ utensilio: ['stealth'] })
    expect(section('Perícia (+2)')).toHaveAttribute('aria-expanded', 'false')
    expect(section('Perícia (+2)')).toHaveAccessibleName(/^Perícia \(\+2\)\s+Furtividade\s+feito$/)
    expect(section('Perícia (+2)')).toHaveFocus()
  })

  it('a perícia do acessório que não vale (uma ficha de fora) fica marcada, com o motivo, e o estado diz "trocar"', () => {
    open(recruit(['utensilio'], { accessorySkillChoices: { utensilio: ['fighting'] } }))
    expect(section('Perícia (+2)')).toHaveAccessibleName(/trocar$/)
    expect(section('Perícia (+2)')).toHaveAttribute('aria-expanded', 'true')
    const luta = within(screen.getByRole('radiogroup', { name: 'Perícia (+2): Utensílio' })).getByRole('radio', { name: 'Luta' })
    expect(luta).toHaveAttribute('aria-checked', 'true')
    expect(luta).toHaveAccessibleDescription('Um acessório não beneficia Luta nem Pontaria.')
  })

  it('a Ritualística: o ritual guardado na arma é opcional, entre os que você conhece', async () => {
    const occultist = completeDraft({ class: 'occultist', nex: 5, patente: 'agente-especial', equipmentChoices: ['faca'], equipmentCurses: { faca: ['ritualistica'] } })
    const [ritual] = getKnownRituals(occultist)
    open(occultist)
    expect(section('Ritual armazenado (Ritualística)')).toHaveAttribute('aria-expanded', 'false')
    expect(section('Ritual armazenado (Ritualística)')).toHaveAccessibleName(/Nenhum\s+feito$/)
    await userEvent.click(section('Ritual armazenado (Ritualística)'))
    const group = screen.getByRole('radiogroup', { name: 'Ritual armazenado (Ritualística): Faca' })
    expect(within(group).getByRole('radio', { name: 'Nenhum' })).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(within(group).getByRole('radio', { name: ritual.name }))
    expect(draft().equipmentCurseChoices).toEqual({ 'faca:ritualistica': ritual.id })
    expect(section('Ritual armazenado (Ritualística)')).toHaveAttribute('aria-expanded', 'false')
    expect(section('Ritual armazenado (Ritualística)')).toHaveAccessibleName(new RegExp(`${escape(ritual.name)}\\s+feito$`))
    expect(section('Ritual armazenado (Ritualística)')).toHaveFocus()

    // O rádio marcado continua marcado, como em todo rádio das duas fichas; o "Nenhum" tira o ritual.
    await userEvent.click(section('Ritual armazenado (Ritualística)'))
    const again = screen.getByRole('radiogroup', { name: 'Ritual armazenado (Ritualística): Faca' })
    await userEvent.click(within(again).getByRole('radio', { name: ritual.name }))
    expect(draft().equipmentCurseChoices).toEqual({ 'faca:ritualistica': ritual.id })
    await userEvent.click(within(again).getByRole('radio', { name: 'Nenhum' }))
    expect(draft().equipmentCurseChoices).toEqual({})
  })

  it('a Lâmina Maldita: a perícia de ataque troca para Ocultismo, e a Ajuda faz a conta das duas', async () => {
    open(completeDraft({ class: 'occultist', nex: 10, trilha: 'paranormal-blade', equipmentChoices: ['faca'] }), { help: true })
    expect(screen.getByText(/^Ataque: Luta /)).toBeInTheDocument()
    await userEvent.click(section('Perícia de ataque'))
    const group = screen.getByRole('radiogroup', { name: 'Perícia de ataque: Faca' })
    await userEvent.click(within(group).getByRole('radio', { name: 'Ocultismo' }))
    expect(draft().weaponSkillChoices).toEqual({ faca: 'occultism' })
    expect(section('Perícia de ataque')).toHaveAccessibleName(/Ocultismo\s+feito$/)
    expect(screen.getByText(/^Ataque: Luta .+\. Com Amaldiçoar Arma: Ocultismo /)).toBeInTheDocument()
  })

  describe('o que falta: o data-pending-target marca um item só, e o "Resolver agora" o alcança', () => {
    const marks = () => document.querySelectorAll('[data-pending-target]')

    it('a escolha que falta: a primeira opção dela', () => {
      open(caseDraft('acessório sem perícia'))
      expect(marks()).toHaveLength(1)
      expect(focusPendingTarget()).toBe(true)
      const group = screen.getByRole('radiogroup', { name: 'Perícia (+2): Utensílio' })
      expect(group).toContainElement(document.activeElement as HTMLElement)
      expect(document.activeElement).toHaveAttribute('role', 'radio')
    })

    it('a patente estourada: a patente marcada', () => {
      open(caseDraft('itens demais para a patente'))
      expect(marks()).toHaveLength(1)
      expect(focusPendingTarget()).toBe(true)
      expect(screen.getByRole('radio', { name: 'Recruta' })).toHaveFocus()
      expect(screen.getByText('Itens demais para a patente.')).toBeInTheDocument()
    })

    it('a carga acima do dobro: a lista dos itens', () => {
      open(caseDraft('carga acima do dobro'))
      expect(marks()).toHaveLength(1)
      expect(focusPendingTarget()).toBe(true)
      expect(screen.getByRole('group', { name: 'Seus itens' })).toHaveFocus()
      expect(screen.getByText('Carga acima do dobro.')).toBeInTheDocument()
    })

    it('a maldição que não vale: o "Modificar" da unidade; o item desconhecido: o "Remover"', () => {
      open(caseDraft('maldição desconhecida'))
      expect(marks()).toHaveLength(1)
      expect(focusPendingTarget()).toBe(true)
      expect(screen.getByRole('button', { name: 'Modificar Faca #1' })).toHaveFocus()
      cleanup()

      open(caseDraft('maldição em item desconhecido'))
      expect(marks()).toHaveLength(1)
      expect(focusPendingTarget()).toBe(true)
      expect(screen.getByRole('button', { name: 'Remover canhao' })).toHaveFocus()
    })

    it('a escolha da maldição: as opções dela, abertas', () => {
      open(caseDraft('maldição sem a escolha'))
      expect(marks()).toHaveLength(1)
      expect(section('Elemento da maldição Antielemento')).toHaveAttribute('aria-expanded', 'true')
      expect(focusPendingTarget()).toBe(true)
      expect(screen.getByRole('radiogroup', { name: 'Elemento da maldição Antielemento: Faca #2' })).toContainElement(
        document.activeElement as HTMLElement,
      )
    })

    it('sem nada pendente na etapa, nada se marca', () => {
      open(caseDraft('acessório sem perícia'), { pending: [] })
      expect(marks()).toHaveLength(0)
      cleanup()
      open(geared())
      expect(marks()).toHaveLength(0)
    })
  })

  // O axe sobre a etapa inteira, quatro vezes, leva uns 3 s sozinho, e passa dos 5 s do padrão com a suíte
  // toda rodando junto: o segundo teste começava com o axe do primeiro ainda rodando.
  it('não tem violação do axe: a etapa com a Ajuda, o catálogo, a folha Modificar e a pergunta antes de remover', async () => {
    const { container } = open(geared(), { help: true })
    expect(await axeViolations(container)).toEqual([])
    await userEvent.click(addButton())
    expect(await axeViolations(container)).toEqual([])
    await userEvent.click(within(catalog()).getByRole('button', { name: 'Fechar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Modificar Faca #1' }))
    expect(await axeViolations(container)).toEqual([])
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Modificar Faca #1' })).getByRole('button', { name: 'Fechar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Remover Vestimenta' }))
    expect(await axeViolations(container)).toEqual([])
  }, 30_000)

  it('não tem violação do axe com o que falta à vista: a patente estourada e a carga acima do dobro', async () => {
    const { container } = open(caseDraft('itens demais para a patente'))
    expect(await axeViolations(container)).toEqual([])
    cleanup()
    const tooMuch = open(caseDraft('carga acima do dobro'))
    expect(await axeViolations(tooMuch.container)).toEqual([])
  }, 30_000)
})
