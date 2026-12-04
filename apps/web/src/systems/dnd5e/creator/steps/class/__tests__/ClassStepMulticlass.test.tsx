import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EMPTY_DRAFT, type CharacterDraft, type ClassChoiceSelections, type ClassEntry } from '@rpg/rules/systems/dnd5e/types/character'
import { focusPendingTarget } from '../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../test/axe'
import { useCharacterStore } from '../../../../stores/characterStore'
import { ClassStep } from '../ClassStep'

const choices = (patch: Partial<ClassChoiceSelections> = {}): ClassChoiceSelections => ({ ...structuredClone(EMPTY_DRAFT.classChoices), ...patch })

const added = (classId: string, level: number, patch: Partial<ClassEntry> = {}): ClassEntry => ({
  classId,
  level,
  classChoices: choices(),
  spellChoices: { cantrips: [], spells: [] },
  asiChoices: [],
  hpRolls: [],
  ...patch,
})

function draftOf(classId: string, level: number, ...entries: ClassEntry[]): CharacterDraft {
  return { ...structuredClone(EMPTY_DRAFT), class: classId, level, multiclass: entries.length > 0, additionalClasses: entries }
}

function open(draft: CharacterDraft, pending: string[] = []) {
  useCharacterStore.setState({ view: 'wizard', currentId: null, currentStep: 'class', draft: structuredClone(draft) })
  return render(<ClassStep help={false} onContinue={vi.fn()} pending={pending} />)
}

const draft = () => useCharacterStore.getState().draft
const button = (name: string) => screen.getByRole('button', { name })

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a multiclasse na etapa Classe', () => {
  it('no 1º nível não aparece', () => {
    open(draftOf('bard', 1))
    expect(screen.queryByRole('heading', { name: 'Multiclasse' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Adicionar classe' })).toBeNull()
  })

  it('numa classe só, o convite; a folha traz as outras, e a escolhida entra com 1 nível e o foco no nome', async () => {
    const user = userEvent.setup()
    open(draftOf('bard', 5))
    expect(screen.getByRole('heading', { level: 3, name: 'Multiclasse' })).toBeInTheDocument()
    expect(screen.getByText('Opcional: dividir os 5 níveis com outra classe.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Escolhas por nível' })).toBeInTheDocument()

    await user.click(button('Adicionar classe'))
    const sheet = screen.getByRole('dialog', { name: 'Adicionar classe' })
    expect(within(sheet).getByText(/^A classe nova começa com 1 nível, tirado do Bardo/)).toBeInTheDocument()
    expect(within(sheet).queryByRole('button', { name: 'Bardo' })).toBeNull()
    const rogue = within(sheet).getByRole('button', { name: 'Ladino' })
    expect(rogue).toHaveAccessibleDescription('Pré-requisito: DES 13. Ao entrar: armaduras leves, uma perícia da lista do Ladino e ferramentas de ladrão.')

    await user.click(rogue)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(draft().additionalClasses.map(entry => [entry.classId, entry.level])).toEqual([['rogue', 1]])
    expect(screen.getByRole('heading', { level: 4, name: 'Ladino' })).toHaveFocus()
    expect(screen.getByText('4 níveis de Bardo e 1 de Ladino, que somam o 5º nível.')).toBeInTheDocument()
    expect(screen.getByText('A primeira classe também tem pré-requisito: o Bardo pede CAR 13.')).toBeInTheDocument()
    expect(screen.getByText('Especialização, Ataque Furtivo e Gíria de Ladrão')).toBeInTheDocument()
    // As escolhas da primeira dizem de quem são; o Bardo, agora com 4 níveis, ganha até o 4º.
    expect(screen.getByRole('heading', { level: 3, name: 'Escolhas de Bardo por nível' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Você ganha até o 4º nível' })).toBeInTheDocument()
  })

  it('os níveis: sem nada a perder, mudam na hora; com magias escolhidas, perguntam antes, e o foco fica no contador', async () => {
    const user = userEvent.setup()
    open(draftOf('fighter', 5, added('wizard', 1)))
    const more = button('Aumentar os níveis de Mago')
    await user.click(more)
    expect(draft().additionalClasses[0].level).toBe(2)
    expect(screen.getByText('3 níveis de Guerreiro e 2 de Mago, que somam o 5º nível.')).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).toBeNull()

    useCharacterStore.setState(state => ({
      draft: {
        ...state.draft,
        additionalClasses: [{ ...state.draft.additionalClasses[0], spellChoices: { cantrips: ['fire-bolt'], spells: ['magic-missile'] } }],
      },
    }))
    await user.click(more)
    const dialog = screen.getByRole('alertdialog', { name: 'Mudar Mago para 3 níveis?' })
    expect(dialog).toHaveAccessibleDescription('Mudar os níveis de Mago apaga o que depende deles: as magias escolhidas.')
    await user.click(within(dialog).getByRole('button', { name: 'Manter 2 níveis' }))
    expect(draft().additionalClasses[0].level).toBe(2)
    expect(more).toHaveFocus()

    await user.click(more)
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Mudar os níveis' }))
    expect(draft().additionalClasses[0]).toMatchObject({ level: 3, spellChoices: { cantrips: [], spells: [] } })
    expect(more).toHaveFocus()
  })

  it('remover sem escolhas sai na hora; com escolhas, pergunta; removida, o foco vai ao "Adicionar classe"', async () => {
    const user = userEvent.setup()
    open(draftOf('bard', 5, added('rogue', 1), added('cleric', 1, { classChoices: choices({ subclass: 'life-domain' }) })))

    await user.click(button('Remover Ladino'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().additionalClasses.map(entry => entry.classId)).toEqual(['cleric'])
    expect(button('Adicionar classe')).toHaveFocus()

    const remove = button('Remover Clérigo')
    await user.click(remove)
    const dialog = screen.getByRole('alertdialog', { name: 'Remover Clérigo?' })
    expect(dialog).toHaveAccessibleDescription(
      'Remover a classe apaga as escolhas dela: a subclasse (Domínio da Vida). Os níveis dela voltam para o Bardo.',
    )
    await user.click(within(dialog).getByRole('button', { name: 'Manter Clérigo' }))
    expect(draft().additionalClasses).toHaveLength(1)
    expect(remove).toHaveFocus()

    await user.click(remove)
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Remover Clérigo' }))
    expect(draft().additionalClasses).toEqual([])
    expect(button('Adicionar classe')).toHaveFocus()
    expect(screen.getByText('Opcional: dividir os 5 níveis com outra classe.')).toBeInTheDocument()
  })

  it('sem espaço para outra classe, o "Adicionar classe" se apaga e diz por quê', async () => {
    const user = userEvent.setup()
    open(draftOf('bard', 2, added('rogue', 1)))
    const add = button('Adicionar classe')
    expect(add).toHaveAttribute('aria-disabled', 'true')
    expect(add).toHaveAccessibleDescription('Os 2 níveis já estão divididos, um em cada classe.')
    await user.click(add)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(button('Aumentar os níveis de Ladino')).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByText('Até 1 nível: o Bardo fica com pelo menos 1.')).toBeInTheDocument()
  })

  it('as escolhas da adicionada, com o nome dela no título: marcar grava nela, não na primeira', async () => {
    const user = userEvent.setup()
    open(draftOf('bard', 5, added('cleric', 1)))
    expect(screen.getByRole('heading', { level: 3, name: 'Escolhas de Clérigo por nível' })).toBeInTheDocument()
    const domain = screen.getByRole('button', { name: /Domínio Divino/ })
    expect(domain).toHaveAttribute('aria-expanded', 'true')

    await user.click(screen.getByRole('radio', { name: 'Domínio da Vida' }))
    expect(draft().additionalClasses[0].classChoices.subclass).toBe('life-domain')
    expect(draft().classChoices.subclass).toBeNull()
    expect(domain).toHaveAttribute('aria-expanded', 'false')
    expect(domain).toHaveFocus()
  })

  it('os níveis que passam do total (a ficha importada): a divisão diz o que fazer, e o "Resolver agora" vai ao contador', () => {
    open(draftOf('bard', 3, added('rogue', 4)), [
      'Reduzir os níveis das classes adicionais: somados aos da primeira classe, passam do nível 3 do personagem',
    ])
    expect(screen.getByText(/^As classes adicionadas somam 4 níveis/)).toBeInTheDocument()
    expect(focusPendingTarget()).toBe(true)
    expect(button('Diminuir os níveis de Ladino')).toHaveFocus()
  })

  it('não tem violação do axe: com outra classe e com a folha aberta', async () => {
    const user = userEvent.setup()
    const { container } = open(draftOf('bard', 5, added('cleric', 1)))
    expect(await axeViolations(container)).toEqual([])
    await user.click(button('Adicionar classe'))
    expect(await axeViolations(container)).toEqual([])
  }, 30_000)
})
