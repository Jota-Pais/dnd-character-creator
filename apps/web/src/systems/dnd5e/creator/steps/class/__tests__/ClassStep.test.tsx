import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EMPTY_DRAFT, type CharacterDraft, type ClassChoiceSelections } from '@rpg/rules/systems/dnd5e/types/character'
import { focusPendingTarget } from '../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../test/axe'
import { useCharacterStore } from '../../../../stores/characterStore'
import { STYLE_HELP } from '../classChoiceBlocks'
import { ClassStep } from '../ClassStep'

const choices = (patch: Partial<ClassChoiceSelections> = {}): ClassChoiceSelections => ({ ...structuredClone(EMPTY_DRAFT.classChoices), ...patch })

function draftOf(classId: string | null, level: number, patch: Partial<CharacterDraft> = {}): CharacterDraft {
  return { ...structuredClone(EMPTY_DRAFT), class: classId, level, ...patch }
}

function open(draft: CharacterDraft, { help = false, pending = [] as string[] } = {}) {
  useCharacterStore.setState({ view: 'wizard', currentId: null, currentStep: 'class', draft: structuredClone(draft) })
  return render(<ClassStep help={help} onContinue={vi.fn()} pending={pending} />)
}

const draft = () => useCharacterStore.getState().draft
const radio = (name: string) => screen.getByRole('radio', { name })
const section = (name: RegExp) => screen.getByRole('button', { name })
/** O painel que o botão da seção abre e fecha. */
const panelOf = (button: HTMLElement) => document.getElementById(button.getAttribute('aria-controls') ?? '') as HTMLElement

/** Clérigo 2 do Conhecimento, com as perícias e os idiomas que o domínio abriu. */
const knowledgeCleric = draftOf('cleric', 2, {
  classChoices: choices({ subclass: 'knowledge-domain', subclassExtras: { skills: ['arcana', 'history'], languages: ['elvish', 'dwarvish'] } }),
})

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a etapa Classe', () => {
  it('sem classe: o pedido, onde fica a Ajuda e a lista, que não toma o foco ao abrir', () => {
    open(draftOf(null, 1), { pending: ['Escolher a classe'] })
    expect(screen.getByRole('heading', { level: 2, name: 'Escolha a classe' })).toBeInTheDocument()
    expect(screen.getByText('Primeira vez jogando? Toque em Ajuda, no topo.')).toBeInTheDocument()
    const classes = within(screen.getByRole('radiogroup', { name: 'Classes' })).getAllByRole('radio')
    expect(classes).toHaveLength(12)
    expect(classes.some(item => item.getAttribute('aria-checked') === 'true')).toBe(false)
    expect(screen.queryByText('Boa para começar')).toBeNull()
    expect(document.body).toHaveFocus()

    // O "Resolver agora" leva à primeira classe.
    expect(focusPendingTarget()).toBe(true)
    expect(classes[0]).toHaveFocus()
  })

  it('a seta só leva o foco; a escolha mostra só a classe, com o foco no nome e o Estilo de Luta embaixo', async () => {
    open(draftOf(null, 1))
    radio('Bárbaro').focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(radio('Bardo')).toHaveFocus()
    expect(draft().class).toBeNull()

    await userEvent.click(radio('Guerreiro'))
    expect(draft().class).toBe('fighter')
    expect(screen.getByRole('heading', { level: 2, name: 'Guerreiro' })).toHaveFocus()
    expect(screen.queryByRole('radiogroup', { name: 'Classes' })).toBeNull()
    expect(screen.getByRole('heading', { level: 3, name: 'Você ganha no 1º nível' })).toBeInTheDocument()
    expect(screen.getByText('testes de Força e Constituição')).toBeInTheDocument()
    expect(screen.getByText('Escolha abaixo.').closest('li')).toHaveTextContent(/^Estilo de Luta\./)
    expect(screen.getByRole('heading', { level: 3, name: 'Nos próximos níveis' })).toBeInTheDocument()
    expect(screen.getByText('3º nível: Arquétipo Marcial')).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: 'Estilo de Luta' })).toHaveAccessibleDescription('escolha 1')
  })

  it('com a Ajuda: a faixa, as mais simples primeiro com o selo; na classe, a faixa dela e a do Estilo de Luta', async () => {
    open(draftOf(null, 1), { help: true })
    expect(screen.getByText(/As classes destacadas são as mais simples/)).toBeInTheDocument()
    const classes = within(screen.getByRole('radiogroup', { name: 'Classes' })).getAllByRole('radio')
    expect(classes.slice(0, 4).every(item => item.textContent?.includes('Boa para começar'))).toBe(true)
    expect(classes[4]).not.toHaveTextContent('Boa para começar')

    await userEvent.click(radio('Guerreiro'))
    expect(screen.getByText('Guerreiro é das classes mais simples para começar.')).toBeInTheDocument()
    expect(screen.getByText(STYLE_HELP)).toBeInTheDocument()
  })

  it('o Estilo de Luta à vista no 1º nível: o "Resolver agora" leva a ele, e marcar grava', async () => {
    open(draftOf('fighter', 1), { pending: ['Escolher o Estilo de Luta do Guerreiro (ganho no 1º nível)'] })
    expect(focusPendingTarget()).toBe(true)
    expect(radio('Arquearia')).toHaveFocus()

    await userEvent.click(radio('Defesa'))
    expect(draft().classChoices.fightingStyle).toBe('defense')
    expect(radio('Defesa')).toHaveAttribute('aria-checked', 'true')
    expect(radio('Defesa')).toHaveFocus()
    expect(screen.getByRole('radiogroup', { name: 'Estilo de Luta' })).toHaveAccessibleDescription('feito')
  })

  it('o "Trocar de classe" volta à lista, com o foco na marcada; a mesma classe volta sem perguntar', async () => {
    open(draftOf('fighter', 1))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar de classe' }))
    expect(radio('Guerreiro')).toHaveAttribute('aria-checked', 'true')
    expect(radio('Guerreiro')).toHaveFocus()

    await userEvent.click(radio('Guerreiro'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.getByRole('heading', { level: 2, name: 'Guerreiro' })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Trocar de classe' }))
    await userEvent.click(radio('Mago'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().class).toBe('wizard')
    expect(screen.getByRole('heading', { level: 2, name: 'Mago' })).toHaveFocus()
  })

  it('trocar de classe com escolhas feitas pergunta antes, com o que se perde; manter não muda nada', async () => {
    open(draftOf('fighter', 1, { classChoices: choices({ fightingStyle: 'defense', skills: ['athletics', 'perception'] }) }))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar de classe' }))
    await userEvent.click(radio('Mago'))
    const dialog = screen.getByRole('alertdialog', { name: 'Trocar Guerreiro por Mago?' })
    expect(dialog).toHaveAccessibleDescription('Trocar de classe apaga o que depende dela: o Estilo de Luta (Defesa) e as perícias da classe.')

    await userEvent.click(within(dialog).getByRole('button', { name: 'Manter Guerreiro' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().class).toBe('fighter')
    expect(radio('Mago')).toHaveFocus()

    await userEvent.click(radio('Mago'))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar por Mago' }))
    expect(draft().class).toBe('wizard')
    expect(draft().classChoices.fightingStyle).toBeNull()
    expect(screen.getByRole('heading', { level: 2, name: 'Mago' })).toHaveFocus()
  })

  it('acima do 1º nível, por nível: a feita fechada, a que falta aberta; completar fecha e leva o foco ao botão', async () => {
    open(draftOf('fighter', 3, { classChoices: choices({ fightingStyle: 'defense' }) }), { pending: ['Escolher o Arquétipo Marcial do Guerreiro (ganho no 3º nível)'] })
    expect(screen.getByRole('heading', { level: 3, name: 'Escolhas por nível' })).toBeInTheDocument()
    const style = section(/Estilo de Luta/)
    expect(style).toHaveAttribute('aria-expanded', 'false')
    expect(style).toHaveAccessibleName('1º nível Estilo de Luta Defesa feito')
    const archetype = section(/Arquétipo Marcial/)
    expect(archetype).toHaveAttribute('aria-expanded', 'true')
    expect(archetype).toHaveTextContent('escolha 1')

    expect(focusPendingTarget()).toBe(true)
    expect(radio('Campeão')).toHaveFocus()
    expect(radio('Campeão')).toHaveAccessibleDescription(/No 3º nível: Crítico Aprimorado\./)

    await userEvent.click(radio('Campeão'))
    expect(draft().classChoices.subclass).toBe('champion')
    expect(archetype).toHaveAttribute('aria-expanded', 'false')
    expect(archetype).toHaveTextContent('Campeão')
    expect(archetype).toHaveFocus()
  })

  it('trocar a subclasse que abriu escolhas pergunta antes; confirmada, a seção fecha com o foco no botão', async () => {
    open(knowledgeCleric)
    const domain = section(/Domínio Divino/)
    expect(domain).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(domain)
    await userEvent.click(radio('Domínio da Vida'))
    const dialog = screen.getByRole('alertdialog', { name: 'Trocar Domínio do Conhecimento por Domínio da Vida?' })
    expect(dialog).toHaveAccessibleDescription('A troca apaga o que dependia da escolha anterior: 2 perícias e 2 idiomas.')
    expect(draft().classChoices.subclass).toBe('knowledge-domain')

    await userEvent.click(within(dialog).getByRole('button', { name: 'Trocar por Domínio da Vida' }))
    expect(draft().classChoices.subclass).toBe('life-domain')
    expect(draft().classChoices.subclassExtras).toEqual({})
    expect(domain).toHaveAttribute('aria-expanded', 'false')
    expect(domain).toHaveTextContent('Domínio da Vida')
    expect(domain).toHaveFocus()
  })

  it('a invocação sem o pré-requisito diz por quê, à vista; a seção pede a troca, e o contador não se repete dentro', () => {
    open(
      draftOf('warlock', 3, {
        classChoices: choices({
          subclass: 'the-fiend',
          progressionChoices: { 'warlock-pact-boon-3': ['pact-of-the-tome'], 'warlock-invocations-2': ['lamina-sedenta', 'explosao-agonizante'] },
        }),
      }),
    )
    const invocations = section(/Invocações Místicas/)
    expect(invocations).toHaveAttribute('aria-expanded', 'true')
    expect(invocations).toHaveTextContent('trocar')
    const panel = panelOf(invocations)
    expect(within(panel).getByText('Sem o pré-requisito: requer Pacto da Lâmina (Dádiva do Pacto, 3º nível). Não vale até ser cumprido.')).toBeVisible()
    expect(within(panel).queryByText('trocar')).toBeNull()
    expect(screen.getByRole('checkbox', { name: 'Sorvedor de Vida' })).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('checkbox', { name: 'Armadura de Sombras' })).toHaveAccessibleDescription(/Já são 2: desmarque uma para trocar\./)
  })

  it('os Segredos Mágicos: a busca na seção, o "Resolver agora" nas opções, e completos, a seção fecha', async () => {
    const user = userEvent.setup()
    open(draftOf('bard', 10, { classChoices: choices({ subclass: 'college-of-valor' }) }))
    const secrets = section(/Segredos Mágicos/)
    expect(secrets).toHaveAttribute('aria-expanded', 'true')
    const panel = panelOf(secrets)
    const search = within(panel).getByRole('searchbox', { name: 'Buscar magia' })

    await user.type(search, 'bola')
    await user.click(within(panel).getByRole('checkbox', { name: 'Bola de Fogo' }))
    expect(draft().classChoices.progressionChoices['bard-magical-secrets-10']).toEqual(['fireball'])
    expect(secrets).toHaveAttribute('aria-expanded', 'true')

    // O que falta se resolve nas opções: o campo de busca abriria o teclado do celular sem resolver nada.
    search.focus()
    focusPendingTarget()
    expect(document.activeElement).toHaveAttribute('role', 'checkbox')
    expect(panel).toContainElement(document.activeElement as HTMLElement)

    await user.clear(search)
    await user.type(search, 'contramagica')
    await user.click(within(panel).getByRole('checkbox', { name: 'Contramágica' }))
    expect(draft().classChoices.progressionChoices['bard-magical-secrets-10']).toEqual(['fireball', 'counterspell'])
    expect(secrets).toHaveAttribute('aria-expanded', 'false')
    expect(secrets).toHaveTextContent('Bola de Fogo, Contramágica')
    expect(secrets).toHaveFocus()
  })

  it('não tem violação do axe: a lista com a Ajuda, a classe no 1º nível e as escolhas por nível', async () => {
    const catalog = open(draftOf(null, 1), { help: true })
    expect(await axeViolations(catalog.container)).toEqual([])
    cleanup()
    const flat = open(draftOf('fighter', 1), { help: true })
    expect(await axeViolations(flat.container)).toEqual([])
    cleanup()
    const levels = open(knowledgeCleric)
    expect(await axeViolations(levels.container)).toEqual([])
  }, 30_000)
})
