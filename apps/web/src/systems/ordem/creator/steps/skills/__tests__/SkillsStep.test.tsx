import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getCreatorStepPending } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { completeDraft, ordemDraft } from '@rpg/rules/test/ordemFixtures'
import { focusPendingTarget } from '../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../test/axe'
import { useOrdemStore } from '../../../../stores/characterStore'
import { SkillsStep } from '../SkillsStep'

interface OpenOptions {
  help?: boolean
  /** O que falta na etapa; sem ele, o que o motor diz da ficha. */
  pending?: string[]
}

/** O `onOpenStep` é só da Revisão: um espião que nunca deve ser chamado aqui. */
const onOpenStep = vi.fn()

function open(draft: OrdemCharacterDraft, { help = false, pending }: OpenOptions = {}) {
  useOrdemStore.setState({ view: 'wizard', currentId: null, currentStep: 'skills', draft: structuredClone(draft) })
  return render(
    <SkillsStep
      help={help}
      onContinue={vi.fn()}
      pending={pending ?? getCreatorStepPending(draft, 'skills')}
      onOpenStep={onOpenStep}
    />,
  )
}

const draft = () => useOrdemStore.getState().draft
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** O botão da seção, pelo começo do nome: depois do título vêm o escolhido e o estado. */
const section = (title: string) => screen.getByRole('button', { name: new RegExp(`^${escape(title)}`) })
/** O painel da seção: a mesma perícia aparece em mais de uma escolha, então cada busca fica dentro de uma. */
const panel = (title: string) => document.getElementById(section(title).getAttribute('aria-controls')!)!
const choices = (title: string) => within(panel(title))

// As fichas completas do corpus do motor, com o campo que o teste esvazia ou estraga por cima.
const combatant5 = () => completeDraft({ class: 'combatant', nex: 5 })
const specialist5 = () => completeDraft({ class: 'specialist', nex: 5 })
const amnesiacWithoutClass = (): OrdemCharacterDraft => ({
  ...completeDraft({ origin: 'amnesiac', class: 'specialist', nex: 5 }), class: null, originGmSkillChoices: [],
})

beforeEach(() => {
  localStorage.clear()
  useOrdemStore.setState({ library: [] })
  onOpenStep.mockClear()
})
afterEach(() => cleanup())

describe('a etapa Perícias', () => {
  it('sem a origem e a classe: o que falta e o caminho até a origem, que o "Resolver agora" alcança', async () => {
    open(ordemDraft(), { pending: ['Escolher a origem'] })
    expect(screen.getByRole('heading', { level: 2, name: 'Escolha as perícias' })).toBeInTheDocument()
    expect(screen.getByText('Falta escolher a origem e a classe.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Escolhas' })).toBeNull()
    const button = screen.getByRole('button', { name: 'Escolher a origem' })
    expect(focusPendingTarget()).toBe(true)
    expect(button).toHaveFocus()
    await userEvent.click(button)
    // Pelo store, sem o "Voltar à Revisão": o `onOpenStep` é só do "Alterar" da Revisão.
    expect(useOrdemStore.getState().currentStep).toBe('origin')
    expect(useOrdemStore.getState().returnToReview).toBe(false)
    expect(onOpenStep).not.toHaveBeenCalled()
  })

  it('só com a origem: o fixo dela em texto, e o botão até a classe', async () => {
    open(ordemDraft({ origin: 'academic' }))
    expect(screen.getByText('Falta escolher a classe.')).toBeInTheDocument()
    expect(screen.getByText('Ciências e Investigação (Acadêmico)')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Escolher a classe' }))
    expect(useOrdemStore.getState().currentStep).toBe('class')
  })

  it('o Amnésico sem a classe: as 2 do Mestre já se escolhem aqui; completas, a seção fecha com o foco no botão', async () => {
    open(amnesiacWithoutClass())
    expect(screen.getByText('Falta escolher a classe.')).toBeInTheDocument()
    const button = section('Amnésico: escolha do Mestre')
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(button).toHaveAccessibleName('Amnésico: escolha do Mestre escolha 2')
    expect(screen.getByRole('group', { name: 'Perícias da origem Amnésico' })).toHaveAccessibleDescription(
      'O Mestre escolhe 2 perícias treinadas para a origem. Marque as que ele escolher.',
    )
    expect(focusPendingTarget()).toBe(true)
    expect(screen.getByRole('checkbox', { name: 'Acrobacia' })).toHaveFocus()

    await userEvent.click(screen.getByRole('checkbox', { name: 'Furtividade' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Percepção' }))
    expect(draft().originGmSkillChoices).toEqual(['stealth', 'perception'])
    const done = section('Amnésico: escolha do Mestre')
    expect(done).toHaveFocus()
    expect(done).toHaveAttribute('aria-expanded', 'false')
    expect(done).toHaveAccessibleName('Amnésico: escolha do Mestre Furtividade e Percepção feito')
  })

  it('o grupo da classe não mostra o que a origem já dá, e diz quem dá', async () => {
    open({ ...completeDraft({ origin: 'brawler', class: 'combatant', nex: 5 }), classChoiceGroupPicks: [] })
    const first = choices('Luta ou Pontaria (Combatente)')
    expect(first.getAllByRole('radio').map(item => item.textContent)).toEqual(['Pontaria'])
    expect(first.getByText('Luta não aparece: já vem da origem Lutador.')).toBeInTheDocument()
    await userEvent.click(first.getByRole('radio', { name: 'Pontaria' }))
    expect(draft().classChoiceGroupPicks).toEqual(['aim'])
    expect(section('Luta ou Pontaria (Combatente)')).toHaveAccessibleName('Luta ou Pontaria (Combatente) Pontaria feito')
  })

  it('no rádio, tocar na marcada não a desmarca; tocar em outra troca e fecha a seção', async () => {
    open(combatant5())
    expect(document.body).toHaveFocus()
    await userEvent.click(section('Luta ou Pontaria (Combatente)'))
    const first = choices('Luta ou Pontaria (Combatente)')
    await userEvent.click(first.getByRole('radio', { name: 'Luta' }))
    expect(draft().classChoiceGroupPicks).toEqual(['fighting', 'fortitude'])
    await userEvent.click(first.getByRole('radio', { name: 'Pontaria' }))
    expect(draft().classChoiceGroupPicks).toEqual(['aim', 'fortitude'])
    expect(section('Luta ou Pontaria (Combatente)')).toHaveFocus()
  })

  it('cheia a escolha de caixa, as livres se bloqueiam com o motivo; desmarcar libera', async () => {
    open(combatant5())
    const button = section('Perícias livres (Combatente)')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveAccessibleName('Perícias livres (Combatente) Acrobacia, Adestramento e Artes feito')
    await userEvent.click(button)
    const free = choices('Perícias livres (Combatente)')
    expect(free.getByText(/^Ciências e Investigação não aparecem: já vêm da origem Acadêmico\./)).toBeInTheDocument()
    const crime = free.getByRole('checkbox', { name: 'Crime' })
    expect(crime).toHaveAttribute('aria-disabled', 'true')
    expect(crime).toHaveAccessibleDescription('Já são 3: desmarque uma para trocar.')
    await userEvent.click(crime)
    expect(draft().classFreeSkillChoices).toEqual(['acrobatics', 'animal-handling', 'arts'])

    await userEvent.click(free.getByRole('checkbox', { name: 'Artes' }))
    expect(draft().classFreeSkillChoices).toEqual(['acrobatics', 'animal-handling'])
    await userEvent.click(free.getByRole('checkbox', { name: 'Crime' }))
    expect(draft().classFreeSkillChoices).toEqual(['acrobatics', 'animal-handling', 'crime'])
    expect(section('Perícias livres (Combatente)')).toHaveFocus()
  })

  it('a marcada que não vale fica, com o motivo à vista, e a seção pede a troca', async () => {
    open({ ...combatant5(), classFreeSkillChoices: ['science', 'acrobatics', 'animal-handling'] })
    const button = section('Perícias livres (Combatente)')
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(button).toHaveAccessibleName('Perícias livres (Combatente) Ciências, Acrobacia e Adestramento trocar')
    const science = choices('Perícias livres (Combatente)').getByRole('checkbox', { name: 'Ciências' })
    expect(science).toHaveAttribute('aria-checked', 'true')
    expect(science).toHaveAccessibleDescription('Ciências já vem da origem Acadêmico: troque por outra.')
    await userEvent.click(science)
    expect(draft().classFreeSkillChoices).toEqual(['acrobatics', 'animal-handling'])
  })

  it('o Perito: a marcada que não vale sai, e a nova completa a escolha', async () => {
    open({ ...specialist5(), expertSkillChoices: ['science', 'fighting'] })
    expect(section('Perito (Especialista)')).toHaveAccessibleName('Perito (Especialista) Ciências e Luta trocar')
    const expert = choices('Perito (Especialista)')
    expect(expert.getByRole('group', { name: 'Perito' })).toHaveAccessibleDescription(
      'Escolha 2 perícias treinadas, exceto Luta e Pontaria: no teste delas, você pode gastar 2 PE para somar +1d6. O dado cresce com o NEX.',
    )
    const fighting = expert.getByRole('checkbox', { name: 'Luta' })
    expect(fighting).toHaveAccessibleDescription('Luta e Pontaria não valem no Perito: troque por outra.')
    await userEvent.click(fighting)
    expect(draft().expertSkillChoices).toEqual(['science'])
    await userEvent.click(expert.getByRole('checkbox', { name: 'Investigação' }))
    expect(draft().expertSkillChoices).toEqual(['science', 'investigation'])
    expect(section('Perito (Especialista)')).toHaveFocus()
  })

  it('as escolhas de grupo que a classe não tem: só para desmarcar', async () => {
    open({ ...specialist5(), classChoiceGroupPicks: ['fighting'] })
    expect(section('Perícias de grupo a mais (Especialista)')).toHaveAccessibleName('Perícias de grupo a mais (Especialista) Luta desmarque 1')
    const fighting = choices('Perícias de grupo a mais (Especialista)').getByRole('checkbox', { name: 'Luta' })
    expect(fighting).toHaveAccessibleDescription('Não vale na classe Especialista: desmarque.')
    await userEvent.click(fighting)
    expect(draft().classChoiceGroupPicks).toEqual([])
    expect(screen.queryByRole('button', { name: /^Perícias de grupo a mais/ })).toBeNull()
  })

  it('o Grau de Treinamento do NEX 35%: o "Resolver agora" leva à primeira opção, e a escolha grava no espaço dele', async () => {
    open({ ...completeDraft({ class: 'combatant', nex: 35 }), skillGradeChoices: [] })
    expect(section('Grau de Treinamento, NEX 35%')).toHaveAccessibleName('Grau de Treinamento, NEX 35% escolha 3')
    expect(focusPendingTarget()).toBe(true)
    expect(screen.getByRole('checkbox', { name: 'Acrobacia' })).toHaveFocus()
    const grade = choices('Grau de Treinamento, NEX 35%')
    await userEvent.click(grade.getByRole('checkbox', { name: 'Luta' }))
    await userEvent.click(grade.getByRole('checkbox', { name: 'Ciências' }))
    await userEvent.click(grade.getByRole('checkbox', { name: 'Acrobacia' }))
    expect(draft().skillGradeChoices).toEqual([['fighting', 'science', 'acrobatics']])
    expect(section('Grau de Treinamento, NEX 35%')).toHaveFocus()
  })

  it('o "Resolver agora" segue a ordem das pendências do motor, não a da tela', () => {
    const at35 = completeDraft({ class: 'specialist', nex: 35 }, { powers: ['skill-training'] })
    open({ ...at35, skillGradeChoices: [], powerParams: { ...at35.powerParams, 'slot-0': [] } })
    // Na tela, o Treinamento do NEX 15% vem antes do Grau do 35%; o motor cobra o grau primeiro.
    expect(focusPendingTarget()).toBe(true)
    expect(document.activeElement?.closest('[data-pending-target]')).toBe(panel('Grau de Treinamento, NEX 35%'))
  })

  it('o Treinamento em Perícia grava no parâmetro do poder, sem tocar no do outro espaço', async () => {
    const training = completeDraft({ class: 'specialist', nex: 30 }, { powers: ['skill-training', 'skill-training'] })
    const other = training.powerParams['slot-1']
    open({ ...training, powerParams: { ...training.powerParams, 'slot-0': [] } })
    expect(section('Treinamento em Perícia (NEX 15%)')).toHaveAttribute('aria-expanded', 'true')
    const first = choices('Treinamento em Perícia (NEX 15%)')
    await userEvent.click(first.getByRole('checkbox', { name: 'Furtividade' }))
    await userEvent.click(first.getByRole('checkbox', { name: 'Iniciativa' }))
    expect(draft().powerParams['slot-0']).toEqual(['stealth', 'initiative'])
    expect(draft().powerParams['slot-1']).toEqual(other)
  })

  it('com a Ajuda: a faixa, o teste ao lado de cada perícia e o destaque', () => {
    open({ ...combatant5(), classChoiceGroupPicks: [] }, { help: true })
    expect(screen.getByText(/^No teste de perícia, você rola 1d20 por ponto do atributo dela/)).toBeInTheDocument()
    const first = choices('Luta ou Pontaria (Combatente)')
    expect(first.getByRole('radio', { name: 'Pontaria 2d20 +5' })).toHaveAttribute('data-suggested')
    expect(first.getByRole('radio', { name: 'Luta 1d20 +5' })).not.toHaveAttribute('data-suggested')
  })

  it('os bônus que valem só numa situação ficam numa nota, nas palavras do motor', () => {
    open(completeDraft({ origin: 'religious', class: 'combatant', nex: 5 }))
    expect(screen.getByText('Bônus só em algumas situações: Religião +5 (Acalentar, para acalmar).')).toBeInTheDocument()
  })

  it('não tem violação do axe: com a Ajuda, com a marcada a trocar, em branco e o Amnésico sem a classe', async () => {
    const help = open({ ...combatant5(), classChoiceGroupPicks: [] }, { help: true })
    expect(await axeViolations(help.container)).toEqual([])
    cleanup()
    const invalid = open({ ...combatant5(), classFreeSkillChoices: ['science', 'acrobatics', 'animal-handling'] })
    expect(await axeViolations(invalid.container)).toEqual([])
    cleanup()
    const blank = open(ordemDraft(), { pending: ['Escolher a origem'] })
    expect(await axeViolations(blank.container)).toEqual([])
    cleanup()
    const amnesiac = open(amnesiacWithoutClass())
    expect(await axeViolations(amnesiac.container)).toEqual([])
  }, 30_000)
})
