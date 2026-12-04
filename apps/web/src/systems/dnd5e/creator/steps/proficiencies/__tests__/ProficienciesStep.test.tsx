import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { focusPendingTarget } from '../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../test/axe'
import { useCharacterStore } from '../../../../stores/characterStore'
import { ProficienciesStep } from '../ProficienciesStep'

const draftOf = (patch: Partial<CharacterDraft> = {}): CharacterDraft => ({ ...structuredClone(EMPTY_DRAFT), ...patch })
const classChoices = (patch: Partial<CharacterDraft['classChoices']> = {}) => ({ ...structuredClone(EMPTY_DRAFT.classChoices), ...patch })
const scores = { STR: 15, DEX: 14, CON: 13, INT: 8, WIS: 12, CHA: 10 }

/** O guerreiro meio-orc soldado: a Intimidação vem da raça e do antecedente, e o Atletismo, do antecedente. */
const fighter = (patch: Partial<CharacterDraft> = {}) => draftOf({ class: 'fighter', race: 'half-orc', background: 'soldier', ...patch })

function open(draft: CharacterDraft, { help = false, pending = [] as string[] } = {}) {
  useCharacterStore.setState({ view: 'wizard', currentId: null, currentStep: 'proficiencies', draft: structuredClone(draft) })
  return render(<ProficienciesStep help={help} onContinue={vi.fn()} pending={pending} />)
}

const draft = () => useCharacterStore.getState().draft
const section = (title: string) => screen.getByRole('button', { name: new RegExp(`^${title.replace(/[()]/g, '\\$&')}`) })
const options = (label: string) => screen.getByRole('group', { name: label })
/** O painel da seção: a substituta aberta repete as perícias e a nota, então cada busca fica dentro de uma seção. */
const panel = (title: string) => document.getElementById(section(title).getAttribute('aria-controls')!)!
const classSkill = (name: string) => within(options('Perícias da classe')).getByRole('checkbox', { name })

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a etapa Perícias e idiomas', () => {
  it('sem a classe: o aviso e o caminho até ela, que o "Resolver agora" alcança', async () => {
    open(draftOf({ background: 'soldier' }), { pending: ['Escolher a classe'] })
    expect(screen.getByRole('heading', { level: 2, name: 'Escolha perícias, ferramentas e idiomas' })).toBeInTheDocument()
    expect(screen.getByText('Falta escolher a classe.')).toBeInTheDocument()
    const button = screen.getByRole('button', { name: 'Ir para Classe' })
    expect(focusPendingTarget()).toBe(true)
    expect(button).toHaveFocus()
    await userEvent.click(button)
    expect(useCharacterStore.getState().currentStep).toBe('class')
  })

  it('o que já tem em texto, e cada escolha numa seção aberta enquanto falta', () => {
    open(fighter())
    expect(screen.getByText('Intimidação (Meio-Orc); Atletismo e Intimidação (Soldado)')).toBeInTheDocument()
    expect(section('Perícias da classe (Guerreiro)')).toHaveAttribute('aria-expanded', 'true')
    expect(section('Perícias da classe (Guerreiro)')).toHaveAccessibleName('Perícias da classe (Guerreiro) escolha 2')
    expect(within(options('Perícias da classe')).getAllByRole('checkbox').map(item => item.textContent)).toEqual([
      'Acrobacia', 'Adestrar Animais', 'História', 'Intuição', 'Percepção', 'Sobrevivência',
    ])
    expect(within(panel('Perícias da classe (Guerreiro)')).getByText(
      'Intimidação não aparece: já vem da raça Meio-Orc. Atletismo não aparece: já vem do antecedente Soldado.',
    )).toBeInTheDocument()
    expect(document.body).toHaveFocus()
  })

  it('o toque marca na ficha; completa, a seção fecha com o foco no botão dela e o escolhido à vista', async () => {
    open(fighter())
    await userEvent.click(classSkill('Acrobacia'))
    expect(draft().classChoices.skills).toEqual(['acrobatics'])
    await userEvent.click(classSkill('Percepção'))
    expect(draft().classChoices.skills).toEqual(['acrobatics', 'perception'])
    const button = section('Perícias da classe (Guerreiro)')
    expect(button).toHaveFocus()
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveAccessibleName('Perícias da classe (Guerreiro) Acrobacia e Percepção feito')
  })

  it('cheia a escolha de caixa, as livres se bloqueiam com o motivo', async () => {
    open(fighter({ classChoices: classChoices({ skills: ['acrobatics', 'perception'] }) }))
    await userEvent.click(section('Perícias da classe (Guerreiro)'))
    const history = classSkill('História')
    expect(history).toHaveAttribute('aria-disabled', 'true')
    expect(history).toHaveAccessibleDescription('Já são 2: desmarque uma para trocar.')
    await userEvent.click(history)
    expect(draft().classChoices.skills).toEqual(['acrobatics', 'perception'])
  })

  it('com marcadas a mais na de 1, tocar em outra não apaga as duas: as livres esperam a desmarcada', async () => {
    open(draftOf({
      class: 'fighter', race: 'human', subrace: 'variant-human', background: 'sage',
      raceChoices: { abilityBonuses: ['STR', 'CON'], skills: ['athletics', 'perception'] },
    }))
    const race = within(options('Perícias da raça'))
    const acrobatics = race.getByRole('checkbox', { name: 'Acrobacia' })
    expect(acrobatics).toHaveAccessibleDescription('Só cabe uma: desmarque para trocar.')
    await userEvent.click(acrobatics)
    expect(draft().raceChoices.skills).toEqual(['athletics', 'perception'])
    await userEvent.click(race.getByRole('checkbox', { name: 'Percepção' }))
    expect(draft().raceChoices.skills).toEqual(['athletics'])
  })

  it('no rádio, tocar na marcada não a desmarca; tocar em outra troca', async () => {
    open(fighter({ backgroundChoices: { tools: ['dice-set'] } }))
    await userEvent.click(section('Ferramenta do antecedente (Soldado)'))
    await userEvent.click(screen.getByRole('radio', { name: 'Conjunto de Dados' }))
    expect(draft().backgroundChoices.tools).toEqual(['dice-set'])
    await userEvent.click(screen.getByRole('radio', { name: 'Baralho de Cartas' }))
    expect(draft().backgroundChoices.tools).toEqual(['playing-card-set'])
  })

  it('a substituta do antecedente é opcional: aberta, sem contador, e a outra opção troca a marcada', async () => {
    open(fighter())
    expect(screen.getByRole('heading', { level: 4, name: 'Perícia no lugar da repetida (opcional)' })).toBeInTheDocument()
    const substitute = options('Perícia no lugar da repetida')
    expect(substitute).toHaveAccessibleDescription(
      'Intimidação vem também da raça Meio-Orc. Pelo livro, você pode escolher outra perícia no lugar (PHB p. 127).',
    )
    await userEvent.click(within(substitute).getByRole('checkbox', { name: 'Furtividade' }))
    expect(draft().backgroundChoices.substituteSkills).toEqual(['stealth'])
    await userEvent.click(within(substitute).getByRole('checkbox', { name: 'Medicina' }))
    expect(draft().backgroundChoices.substituteSkills).toEqual(['medicine'])
    await userEvent.click(within(substitute).getByRole('checkbox', { name: 'Medicina' }))
    expect(draft().backgroundChoices.substituteSkills).toEqual([])
  })

  it('o "Resolver agora" leva à primeira opção livre da primeira escolha que falta', () => {
    open(fighter({ classChoices: classChoices({ skills: ['acrobatics', 'perception'] }) }), { pending: ['Escolher a ferramenta do antecedente'] })
    expect(focusPendingTarget()).toBe(true)
    expect(screen.getByRole('radio', { name: 'Baralho de Cartas' })).toHaveFocus()
  })

  it('a marcada que não vale fica, com o motivo à vista, e a seção pede a troca', () => {
    open(draftOf({ class: 'monk', race: 'dwarf', subrace: 'hill-dwarf', background: 'hermit', classChoices: classChoices({ tools: ['herbalism-kit'] }) }))
    const button = section('Ferramenta da classe (Monge)')
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(button).toHaveAccessibleName('Ferramenta da classe (Monge) Kit de Herbalismo trocar')
    expect(screen.getByRole('radio', { name: 'Kit de Herbalismo' })).toHaveAccessibleDescription(
      'Kit de Herbalismo não é ferramenta de artesão ou instrumento musical — troque',
    )
  })

  it('com a Ajuda: a faixa, o bônus ao lado de cada perícia e o destaque', () => {
    open(fighter({ abilityScores: scores }), { help: true })
    expect(screen.getByText(/^Perícia é aquilo em que você é treinado/)).toBeInTheDocument()
    const acrobatics = classSkill('Acrobacia +4')
    expect(acrobatics).toHaveAttribute('data-suggested')
    expect(classSkill('História +1')).not.toHaveAttribute('data-suggested')
  })

  it('não tem violação do axe: com a Ajuda, com a marcada a trocar e sem a classe', async () => {
    const help = open(fighter({ abilityScores: scores }), { help: true })
    expect(await axeViolations(help.container)).toEqual([])
    cleanup()
    const monk = open(draftOf({ class: 'monk', race: 'dwarf', subrace: 'hill-dwarf', background: 'hermit', classChoices: classChoices({ tools: ['herbalism-kit'] }) }))
    expect(await axeViolations(monk.container)).toEqual([])
    cleanup()
    const missing = open(draftOf({ race: 'human' }))
    expect(await axeViolations(missing.container)).toEqual([])
  }, 30_000)
})
