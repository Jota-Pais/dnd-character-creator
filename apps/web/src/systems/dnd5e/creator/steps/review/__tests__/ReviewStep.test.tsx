import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import type { CreatorStep } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { focusPendingTarget } from '../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../test/axe'
import { useCharacterStore } from '../../../../stores/characterStore'
import { ReviewStep } from '../ReviewStep'
import { KRUSK_3, THALINDRA, added } from './reviewDrafts'

type Options = { help?: boolean; pending?: string[]; onOpenStep?: ((step: CreatorStep) => void) | null }

/** A Revisão aberta, como a casca a monta: o "Alterar" e o "Resolver" vão ao `onOpenStep` dela. */
function open(draft: CharacterDraft, { help = false, pending = [], onOpenStep = vi.fn() }: Options = {}) {
  useCharacterStore.setState({ view: 'wizard', currentId: null, currentStep: 'review', draft: structuredClone(draft), returnToReview: false, ready: false })
  const result = render(<ReviewStep help={help} onContinue={vi.fn()} pending={pending} onOpenStep={onOpenStep ?? undefined} />)
  return { ...result, onOpenStep }
}

const draft = () => useCharacterStore.getState().draft
const hpMethod = () => screen.getByRole('radiogroup', { name: 'Pontos de vida depois do 1º nível' })

/** O Mago sem INT 13 para multiclassar: o que falta na própria Revisão (p. 163). */
const lowIntWizard: CharacterDraft = {
  ...structuredClone(COMPLETE_DRAFT),
  abilityScores: { STR: 15, DEX: 14, CON: 13, INT: 8, WIS: 10, CHA: 12 },
  additionalClasses: [added('wizard', 1)],
  multiclass: true,
  level: 2,
}

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a etapa Revisão', () => {
  it('o que falta vem no topo, cada item com "Resolver"; cada etapa tem a sua seção, com "Alterar"', async () => {
    const { onOpenStep } = open(EMPTY_DRAFT)
    expect(screen.getByRole('heading', { level: 2, name: 'Confira as respostas' })).toBeInTheDocument()
    expect(screen.getByText('Faltam 6 coisas')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Resolver: Classe, escolher a classe' }))
    expect(onOpenStep).toHaveBeenLastCalledWith('class')
    await userEvent.click(screen.getByRole('button', { name: 'Alterar Raça' }))
    expect(onOpenStep).toHaveBeenLastCalledWith('race')

    // Os números sem o que eles usam ficam em "—", com as palavras para o leitor de tela.
    expect(screen.getByRole('heading', { level: 3, name: 'Sem nome ainda' })).toBeInTheDocument()
    expect(screen.getAllByText('sem valor ainda')).toHaveLength(4)
    expect(screen.getByText('Os números com — dependem do que ainda falta escolher.')).toBeInTheDocument()
    expect(screen.getByText('Falta: escolher a classe.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Perícias e idiomas' })).toBeInTheDocument()
  })

  it('sem a casca, o "Alterar" vai à etapa pela store, que volta à Revisão pelo rodapé', async () => {
    open(COMPLETE_DRAFT, { onOpenStep: null })
    expect(screen.queryByText(/^Falta \d/)).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Alterar Antecedente' }))
    expect(useCharacterStore.getState()).toMatchObject({ currentStep: 'background', returnToReview: true })
  })

  it('a ficha completa mostra o nome, a linha e os números em grade', () => {
    open(COMPLETE_DRAFT)
    expect(screen.getByRole('heading', { level: 3, name: 'Krusk' })).toBeInTheDocument()
    expect(screen.getByText('Meio-Orc · Bárbaro · nível 1')).toBeInTheDocument()
    const terms = screen.getAllByRole('term').map(term => term.textContent)
    const values = screen.getAllByRole('definition').map(value => value.textContent)
    expect(terms).toEqual(['PV', 'CA', 'Iniciativa', 'Desloc.'])
    expect(values).toEqual(['14', '14', '+2', '9 m'])
    expect(screen.queryByText(/dependem do que ainda falta/)).toBeNull()
    // No 1º nível, os pontos de vida não têm o que escolher.
    expect(screen.queryByRole('radiogroup')).toBeNull()
  })

  it('a seção longa fica fechada no "ver mais", e o aviso que não trava fica na seção dona', async () => {
    open(THALINDRA)
    expect(screen.getByText('Mago: 3 truques e 6 magias. Alto Elfo: 1 truque')).toBeInTheDocument()
    expect(screen.getByText(/^Mãos Mágicas aparece em Mago e Alto Elfo \(raça\)\./)).toBeInTheDocument()
    expect(screen.getByText(/^Usando Cota de Malha sem proficiência/)).toBeInTheDocument()

    const more = screen.getByRole('button', { name: 'Ver as magias' })
    expect(more).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('Truque de Alto Elfo: Mãos Mágicas')).not.toBeVisible()
    await userEvent.click(more)
    expect(more).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Truque de Alto Elfo: Mãos Mágicas')).toBeVisible()
  })

  it('o "Resolver agora" da casca leva ao "Resolver" do que falta na própria Revisão, que vem primeiro', () => {
    open(lowIntWizard, { pending: ['Ajustar os atributos ou as classes: Mago exige INT 13 para multiclassar (p. 163)'] })
    const resolves = screen.getAllByRole('button', { name: /^Resolver: / })
    expect(resolves[0]).toHaveAccessibleName(/^Resolver: Classe, ajustar os atributos ou as classes: Mago exige INT 13/)
    expect(focusPendingTarget()).toBe(true)
    expect(resolves[0]).toHaveFocus()
  })

  it('sem o que falta na própria Revisão, nada se marca para o "Resolver agora"', () => {
    open(EMPTY_DRAFT)
    expect(document.querySelector('[data-pending-target]')).toBeNull()
  })

  it('os pontos de vida acima do 1º nível: os dados, a rolagem e a volta à média, que pergunta antes de apagar', async () => {
    open({ ...KRUSK_3, hpMethod: 'average', hpRolls: [] })
    expect(within(hpMethod()).getByRole('radio', { name: 'Média' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getAllByRole('definition')[0]).toHaveTextContent('32')

    await userEvent.click(within(hpMethod()).getByRole('radio', { name: 'Rolar' }))
    expect(draft().hpMethod).toBe('roll')
    await userEvent.click(screen.getByRole('button', { name: 'Rolar os dados de vida' }))
    expect(draft().hpRolls).toHaveLength(2)
    expect(draft().hpRolls.every(roll => roll >= 1 && roll <= 12)).toBe(true)
    const [second, third] = draft().hpRolls
    expect(screen.getByText(`Rolagens do d12: ${second} e ${third}`)).toBeInTheDocument()
    // O PV novo só muda no número: a região viva diz as rolagens e o PV (14 + cada dado + 2).
    expect(screen.getByText(`Rolagens do d12: ${second} e ${third}. PV ${14 + second + 2 + third + 2}`)).toHaveAttribute('aria-live', 'polite')

    // Rolar de novo e voltar à média apagam as rolagens: perguntam antes.
    await userEvent.click(screen.getByRole('button', { name: 'Rolar de novo' }))
    expect(screen.getByRole('alertdialog', { name: 'Rolar de novo?' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Manter as rolagens' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().hpRolls).toEqual([second, third])

    await userEvent.click(within(hpMethod()).getByRole('radio', { name: 'Média' }))
    const question = screen.getByRole('alertdialog', { name: 'Usar a média?' })
    expect(await axeViolations(document.body)).toEqual([])
    await userEvent.click(within(question).getByRole('button', { name: 'Usar a média' }))
    expect(draft()).toMatchObject({ hpMethod: 'average', hpRolls: [] })
    expect(screen.queryByRole('button', { name: /^Rolar/ })).toBeNull()
  })

  it('a Ajuda ligada abre a conta da CA, com de onde vem cada parte', () => {
    open(COMPLETE_DRAFT, { help: true })
    expect(screen.getByText('Ajuda ligada.')).toBeInTheDocument()
    expect(screen.getByText(/^CA 14 = 10 \(Defesa sem Armadura\) \+ 2 \(DES\) \+ 2 \(CON\)\./)).toBeInTheDocument()
  })

  it('não tem violação do axe, com o que falta e com a seção longa aberta', async () => {
    const { container } = open(EMPTY_DRAFT)
    expect(await axeViolations(container)).toEqual([])
    cleanup()
    const second = open(THALINDRA, { help: true })
    await userEvent.click(screen.getByRole('button', { name: 'Ver as magias' }))
    expect(await axeViolations(second.container)).toEqual([])
  })
})
