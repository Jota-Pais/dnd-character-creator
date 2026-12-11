import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { focusPendingTarget } from '../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../test/axe'
import { useCharacterStore } from '../../../../stores/characterStore'
import { SpellsStep } from '../SpellsStep'

const draftOf = (patch: Partial<CharacterDraft> = {}): CharacterDraft => ({ ...structuredClone(EMPTY_DRAFT), ...patch })
const classChoices = (patch: Partial<CharacterDraft['classChoices']> = {}) => ({ ...structuredClone(EMPTY_DRAFT.classChoices), ...patch })
const scores = (patch: Partial<CharacterDraft['abilityScores']> = {}) => ({ STR: 10, DEX: 14, CON: 13, INT: 15, WIS: 12, CHA: 8, ...patch })

/** O mago alto elfo de 1º nível: os truques e o grimório da classe, e o truque da raça. */
const wizard = (patch: Partial<CharacterDraft> = {}) =>
  draftOf({ class: 'wizard', race: 'elf', subrace: 'high-elf', abilityScores: scores(), ...patch })

function open(draft: CharacterDraft, { help = false, pending = [] as string[] } = {}) {
  useCharacterStore.setState({ view: 'wizard', currentId: null, currentStep: 'spells', draft: structuredClone(draft) })
  return render(<SpellsStep help={help} onContinue={vi.fn()} pending={pending} />)
}

const draft = () => useCharacterStore.getState().draft
/** O botão da seção que abre e fecha, pelo começo do nome. */
const section = (title: string) => screen.getByRole('button', { name: new RegExp(`^${title.replace(/[()]/g, '\\$&')}`) })
const group = (label: string) => screen.getByRole('group', { name: label })
const radios = (label: string) => screen.getByRole('radiogroup', { name: label })

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a etapa Magias', () => {
  it('cada fonte numa seção, com o que vem pronto em texto e cada escolha aberta enquanto falta', () => {
    open(wizard())
    expect(screen.getByRole('heading', { level: 2, name: 'Escolha as magias' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 3 }).map(heading => heading.textContent)).toEqual(['Espaços de magia', 'Mago', 'Alto Elfo (raça)'])
    expect(section('Truques')).toHaveAccessibleName('Truques escolha 3')
    expect(section('Truques')).toHaveAttribute('aria-expanded', 'true')
    expect(section('Grimório')).toHaveAccessibleName('Grimório escolha 6')
    expect(within(group('Truques de Mago')).getByRole('checkbox', { name: 'Luz' })).toHaveAccessibleDescription(/^evocação Você toca um objeto/)
    expect(document.body).toHaveFocus()
  })

  it('o toque marca na ficha; completa, a seção fecha com o foco no botão dela e o escolhido à vista', async () => {
    open(wizard())
    const cantrips = group('Truques de Mago')
    await userEvent.click(within(cantrips).getByRole('checkbox', { name: 'Luz' }))
    expect(draft().spellChoices.cantrips).toEqual(['light'])
    await userEvent.click(within(cantrips).getByRole('checkbox', { name: 'Raio de Fogo' }))
    await userEvent.click(within(cantrips).getByRole('checkbox', { name: 'Raio de Gelo' }))
    expect(draft().spellChoices.cantrips).toEqual(['light', 'fire-bolt', 'ray-of-frost'])
    const button = section('Truques')
    expect(button).toHaveFocus()
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveAccessibleName('Truques Luz, Raio de Fogo e Raio de Gelo feito')
  })

  it('o "Ler" abre o texto da magia sem marcar nada, e o foco volta a ele ao fechar', async () => {
    open(wizard())
    const read = within(group('Truques de Mago')).getByRole('button', { name: 'Ler Luz' })
    await userEvent.click(read)
    const sheet = screen.getByRole('dialog', { name: 'Luz' })
    expect(within(sheet).getByText('Truque de evocação')).toBeInTheDocument()
    expect(within(sheet).getByText('Tempo de conjuração')).toBeInTheDocument()
    expect(draft().spellChoices.cantrips).toEqual([])
    await userEvent.click(within(sheet).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(read).toHaveFocus()
  })

  it('o truque da raça grava nas escolhas da raça', async () => {
    open(wizard({ spellChoices: { cantrips: ['light', 'fire-bolt', 'ray-of-frost'], spells: [] } }))
    await userEvent.click(within(radios('Truque de Alto Elfo')).getByRole('radio', { name: 'Prestidigitação' }))
    expect(draft().raceChoices.cantrip).toBe('prestidigitation')
    expect(screen.getByRole('button', { name: 'Truque Prestidigitação feito' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('as preparadas pedem o número do livro, com a conta, e a seção fecha com elas completas', async () => {
    open(draftOf({ class: 'cleric', abilityScores: scores({ WIS: 16 }), spellChoices: { cantrips: ['guidance', 'light', 'sacred-flame'], spells: [] } }))
    expect(section('Magias preparadas')).toHaveAccessibleName('Magias preparadas escolha 4')
    const options = group('Magias preparadas de Clérigo')
    expect(options).toHaveAccessibleDescription(/^Você prepara 4 magias de 1º nível: modificador de Sabedoria \(\+3\) \+ nível de clérigo \(1\) = 4\./)
    for (const name of ['Bênção', 'Curar Ferimentos', 'Detectar Magia']) {
      await userEvent.click(within(options).getByRole('checkbox', { name }))
    }
    expect(section('Magias preparadas')).toHaveAccessibleName('Magias preparadas Bênção, Curar Ferimentos e Detectar Magia escolha 1')
    await userEvent.click(within(options).getByRole('checkbox', { name: 'Palavra Curativa' }))
    expect(draft().spellChoices.spells).toEqual(['bless', 'cure-wounds', 'detect-magic', 'healing-word'])
    expect(section('Magias preparadas')).toHaveAttribute('aria-expanded', 'false')
    expect(section('Magias preparadas')).toHaveAccessibleName('Magias preparadas Bênção, Curar Ferimentos, Detectar Magia e Palavra Curativa feito')
    expect(section('Magias preparadas')).toHaveFocus()
  })

  it('o truque da raça fora da lista fica marcado, com o motivo, e o toque num da lista o troca', async () => {
    open(wizard({ raceChoices: { cantrip: 'sacred-flame' } }))
    expect(screen.getByRole('button', { name: 'Truque Chama Sagrada trocar' })).toHaveAttribute('aria-expanded', 'true')
    const stray = within(radios('Truque de Alto Elfo')).getByRole('radio', { name: 'Chama Sagrada' })
    expect(stray).toHaveAttribute('aria-checked', 'true')
    expect(stray).toHaveAccessibleDescription(/Não é truque de mago: escolha um da lista\.$/)
    await userEvent.click(within(radios('Truque de Alto Elfo')).getByRole('radio', { name: 'Prestidigitação' }))
    expect(draft().raceChoices.cantrip).toBe('prestidigitation')
  })

  it('o truque do Domínio da Natureza grava nas escolhas da subclasse, sem mexer nas outras', async () => {
    open(draftOf({
      class: 'cleric', abilityScores: scores({ WIS: 16 }),
      classChoices: classChoices({ subclass: 'nature-domain', subclassExtras: { skills: ['nature'] } }),
      spellChoices: { cantrips: ['guidance', 'light', 'sacred-flame'], spells: ['bless'] },
    }))
    expect(section('Domínio da Natureza')).toHaveAccessibleName('Domínio da Natureza Truque de druida escolha 1')
    await userEvent.click(within(radios('Truque de druida (Domínio da Natureza)')).getByRole('radio', { name: 'Druidismo' }))
    expect(draft().classChoices.subclassExtras).toEqual({ skills: ['nature'], cantrip: 'druidcraft' })
    expect(draft().spellChoices.spells).toEqual(['bless'])
  })

  it('trocar a classe do Iniciado em Magia com magias escolhidas pergunta antes', async () => {
    open(draftOf({
      class: 'fighter', race: 'human', subrace: 'variant-human', abilityScores: scores(),
      raceChoices: { feat: 'iniciado-em-magia' },
      featSelections: { 'iniciado-em-magia': { spellClass: 'wizard', cantrips: ['light'] } },
    }))
    await userEvent.click(section('Classe das magias'))
    await userEvent.click(within(radios('Classe das magias de Iniciado em Magia')).getByRole('radio', { name: 'Clérigo' }))
    const dialog = screen.getByRole('alertdialog', { name: 'Trocar Mago por Clérigo?' })
    expect(draft().featSelections['iniciado-em-magia'].spellClass).toBe('wizard')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Trocar por Clérigo' }))
    expect(draft().featSelections['iniciado-em-magia']).toEqual({ spellClass: 'cleric', cantrips: [], spells: [] })
  })

  it('as magias da raça que vêm prontas ficam em texto, uma por linha, sem marcador', async () => {
    open(draftOf({ class: 'warlock', race: 'tiefling', level: 5, abilityScores: scores({ CHA: 15 }) }))
    const race = screen.getByRole('region', { name: 'Tiefling (raça)' })
    expect(within(race).getByText('Conjura com').nextElementSibling).toHaveTextContent('Carisma')
    expect(within(race).getAllByRole('listitem').map(item => item.textContent)).toEqual([
      'Taumaturgia (Tiefling): truque, à vontade',
      'Repreensão Infernal (Tiefling): 1 uso por descanso longo, como magia de 2º nível',
      'Escuridão (Tiefling): 1 uso por descanso longo',
    ])
    expect(within(race).queryByRole('checkbox')).toBeNull()
    expect(within(race).queryByRole('radio')).toBeNull()
    expect(await axeViolations(race)).toEqual([])
  })

  it('o "Resolver agora" leva o foco à primeira opção livre do primeiro grupo que falta', () => {
    open(wizard({ spellChoices: { cantrips: ['light', 'fire-bolt', 'ray-of-frost'], spells: [] } }), { pending: ['Escolher 6 magias para o grimório da classe Mago'] })
    expect(focusPendingTarget()).toBe(true)
    expect(document.activeElement).toHaveAttribute('role', 'checkbox')
    expect(group('Grimório de Mago')).toContainElement(document.activeElement as HTMLElement)
  })

  it('sem a classe, o aviso e o caminho até ela, com as outras fontes à mão', async () => {
    open(draftOf({ race: 'elf', subrace: 'high-elf' }))
    expect(screen.getByText('Falta escolher a classe.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Alto Elfo (raça)' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ir para Classe' }))
    expect(useCharacterStore.getState().currentStep).toBe('class')
  })

  // O bruxo, com listas curtas: o axe no jsdom passa dos 5 s nas listas inteiras do mago.
  it('sem violações de acessibilidade, com a Ajuda e com a folha aberta', async () => {
    const { container } = open(draftOf({ class: 'warlock', abilityScores: scores({ CHA: 15 }) }), { help: true })
    expect(screen.getAllByText('Sugestão do livro')).toHaveLength(4)
    expect(await axeViolations(container)).toEqual([])
    await userEvent.click(within(group('Truques de Bruxo')).getByRole('button', { name: 'Ler Rajada Mística' }))
    expect(await axeViolations(screen.getByRole('dialog', { name: 'Rajada Mística' }))).toEqual([])
  })
})
