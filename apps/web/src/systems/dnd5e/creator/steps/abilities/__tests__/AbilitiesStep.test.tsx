import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { focusPendingTarget } from '../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../test/axe'
import { useCharacterStore } from '../../../../stores/characterStore'
import { AbilitiesStep } from '../AbilitiesStep'

// Os dados do motor, com as faces fixas: cada rolagem tira o próximo resultado da fila.
const dice = vi.hoisted(() => ({ results: [] as number[] }))
vi.mock('@rpg/rules/systems/dnd5e/utils/abilityScoreUtils', async importOriginal => {
  const actual = await importOriginal<typeof import('@rpg/rules/systems/dnd5e/utils/abilityScoreUtils')>()
  return { ...actual, rollAbilityScore: () => ({ rolls: [], result: dice.results.shift() ?? 10 }) }
})

const draftOf = (patch: Partial<CharacterDraft> = {}): CharacterDraft => ({ ...structuredClone(EMPTY_DRAFT), ...patch })

function open(draft: CharacterDraft, { help = false, pending = [] as string[] } = {}) {
  useCharacterStore.setState({ view: 'wizard', currentId: null, currentStep: 'abilities', draft: structuredClone(draft) })
  return render(<AbilitiesStep help={help} onContinue={vi.fn()} pending={pending} />)
}

const draft = () => useCharacterStore.getState().draft
const row = (name: string) => screen.getByRole('button', { name })
const method = (name: string) => screen.getByRole('radio', { name })
const said = (text: string) => expect(screen.getByText(text)).toBeInTheDocument()

beforeEach(() => {
  localStorage.clear()
  dice.results = []
  useCharacterStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a etapa Atributos', () => {
  it('abre com o arranjo padrão marcado, sem tomar o foco; o "Resolver agora" leva ao primeiro atributo sem valor', () => {
    open(draftOf(), { pending: ['Distribuir 6 valores do arranjo padrão'] })
    expect(screen.getByRole('heading', { level: 2, name: 'Defina os atributos' })).toBeInTheDocument()
    expect(method('Arranjo padrão')).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText('Os valores 15, 14, 13, 12, 10 e 8, um em cada atributo (PHB p. 13).')).toBeInTheDocument()
    expect(row('Força')).toHaveAttribute('aria-pressed', 'false')
    expect(row('Força')).toHaveAccessibleDescription('tocar final —')
    expect(document.body).toHaveFocus()

    expect(focusPendingTarget()).toBe(true)
    expect(row('Força')).toHaveFocus()
  })

  it('cada toque dá o maior valor que sobrou e o de novo o devolve; o último entra sozinho', async () => {
    open(draftOf({ race: 'half-orc' }))
    await userEvent.click(row('Força'))
    expect(draft().abilityMethod).toBe('standard-array')
    expect(draft().abilityScores.STR).toBe(15)
    expect(row('Força')).toHaveAttribute('aria-pressed', 'true')
    expect(row('Força')).toHaveAccessibleDescription('15 final 17 (+3)')
    expect(row('Força')).toHaveFocus()
    said('15 em Força. Sobram 14, 13, 12, 10 e 8.')

    await userEvent.click(row('Força'))
    expect(draft().abilityScores.STR).toBeNull()
    said('Força devolveu o 15. Sobram 15, 14, 13, 12, 10 e 8.')

    for (const name of ['Destreza', 'Constituição', 'Força', 'Sabedoria', 'Inteligência']) await userEvent.click(row(name))
    expect(draft().abilityScores).toEqual({ STR: 13, DEX: 15, CON: 14, INT: 10, WIS: 12, CHA: 8 })
    said('10 em Inteligência. 8 em Carisma, o último. Os seis valores estão distribuídos.')
    expect(screen.getByText('O final soma ao valor o bônus da raça (+2 em Força e +1 em Constituição).')).toBeInTheDocument()
  })

  it('o "Recomeçar a distribuição" tira todos os valores e se apaga no lugar, com o foco', async () => {
    open(draftOf({ abilityMethod: 'standard-array', abilityScores: { ...EMPTY_DRAFT.abilityScores, STR: 15, DEX: 14 } }))
    const reset = screen.getByRole('button', { name: 'Recomeçar a distribuição' })
    await userEvent.click(reset)
    expect(draft().abilityScores).toEqual(EMPTY_DRAFT.abilityScores)
    expect(reset).toHaveAttribute('aria-disabled', 'true')
    expect(reset).toHaveFocus()
    said('Os atributos ficaram sem valor. Sobram 15, 14, 13, 12, 10 e 8.')
  })

  it('a Ajuda põe os dois maiores onde o livro sugere, sem apagar o resto', async () => {
    open(draftOf({ class: 'fighter', abilityMethod: 'standard-array', abilityScores: { ...EMPTY_DRAFT.abilityScores, STR: 14, WIS: 8 } }), { help: true })
    expect(screen.getByText('O livro sugere o maior valor em Força ou Destreza e o segundo em Constituição (PHB p. 84).')).toBeInTheDocument()
    const suggestion = screen.getByRole('button', { name: 'Pôr 15 em Destreza e 14 em Constituição' })
    expect(suggestion).toHaveAccessibleDescription('arquearia (ou em armas de acuidade)')
    await userEvent.click(suggestion)
    // O 14 da Força foi para a Constituição; o 8 da Sabedoria ficou.
    expect(draft().abilityScores).toEqual({ STR: null, DEX: 15, CON: 14, INT: null, WIS: 8, CHA: null })
    said('15 em Destreza e 14 em Constituição. Sobram 13, 12 e 10.')
  })

  it('trocar de método com valores postos pergunta antes; o "Manter" não muda nada', async () => {
    open(draftOf({ abilityMethod: 'standard-array', abilityScores: { ...EMPTY_DRAFT.abilityScores, STR: 15 } }))
    await userEvent.click(method('Compra de pontos'))
    const dialog = screen.getByRole('alertdialog', { name: 'Trocar Arranjo padrão por Compra de pontos?' })
    expect(dialog).toHaveAccessibleDescription('Trocar de método apaga a distribuição dos valores.')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Manter Arranjo padrão' }))
    expect(draft().abilityMethod).toBe('standard-array')
    expect(draft().abilityScores.STR).toBe(15)

    await userEvent.click(method('Compra de pontos'))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar por Compra de pontos' }))
    expect(draft().abilityMethod).toBe('point-buy')
    expect(draft().abilityScores.STR).toBe(8)
  })

  it('a compra: o "+" gasta, o que sobra é dito, e o "Resolver agora" leva ao primeiro "+"', async () => {
    open(draftOf({ abilityMethod: 'point-buy', abilityScores: { STR: 8, DEX: 8, CON: 8, INT: 8, WIS: 8, CHA: 8 } }), { pending: ['Gastar os 27 pontos'] })
    expect(screen.getByText('Sobram 27 pontos de 27.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Diminuir Força' })).toHaveAttribute('aria-disabled', 'true')
    // O 8 é o começo da tabela de custos, na nota embaixo: o motivo do "−" apagado, dito com ele.
    expect(screen.getByRole('button', { name: 'Diminuir Força' })).toHaveAccessibleDescription(/^O custo de cada valor \(PHB p\. 13\): 8 custa 0/)
    expect(screen.getByRole('button', { name: 'Aumentar Força' })).toHaveAccessibleDescription('')
    expect(focusPendingTarget()).toBe(true)
    expect(screen.getByRole('button', { name: 'Aumentar Força' })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Aumentar Força' }))
    expect(draft().abilityScores.STR).toBe(9)
    // À vista e dito pelo anunciador, que só fala na mudança.
    expect(screen.getAllByText('Sobram 26 pontos de 27.')).toHaveLength(2)
    expect(screen.getByText('custa 1')).toBeInTheDocument()
  })

  it('a compra sem pontos apaga o "+" de quem não cabe', () => {
    open(draftOf({ abilityMethod: 'point-buy', abilityScores: { STR: 15, DEX: 15, CON: 15, INT: 8, WIS: 8, CHA: 8 } }))
    expect(screen.getByText('Os 27 pontos foram gastos.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Aumentar Inteligência' })).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('button', { name: 'Aumentar Força' })).toHaveAttribute('aria-disabled', 'true')
    // Sem pontos, o motivo é o que sobra, com os custos; no 15, o fim da tabela de custos.
    expect(screen.getByRole('button', { name: 'Aumentar Inteligência' })).toHaveAccessibleDescription(/^Os 27 pontos foram gastos\. O custo de cada valor/)
    expect(screen.getByRole('button', { name: 'Aumentar Força' })).toHaveAccessibleDescription(/^O custo de cada valor/)
  })

  it('o livre vai de 3 a 18, sem pergunta para trocar quando nada mudou', async () => {
    open(draftOf())
    await userEvent.click(method('Livre'))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(draft().abilityMethod).toBe('custom')
    expect(screen.getByText('Cada atributo vai de 3 a 18, a faixa dos dados.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Diminuir Carisma' }))
    expect(draft().abilityScores.CHA).toBe(9)
  })

  it('a rolagem: o "Rolar" vira "Rolar de novo" no lugar, e rolar de novo pergunta antes', async () => {
    open(draftOf({ abilityMethod: 'roll' }), { pending: ['Rolar os seis valores dos atributos'] })
    expect(screen.queryByRole('button', { name: 'Força' })).toBeNull()
    expect(focusPendingTarget()).toBe(true)
    const rollButton = screen.getByRole('button', { name: 'Rolar os seis valores' })
    expect(rollButton).toHaveFocus()

    dice.results = [9, 16, 12, 7, 12, 14]
    await userEvent.click(rollButton)
    expect(draft().rolledValues).toEqual([9, 16, 12, 7, 12, 14])
    expect(rollButton).toHaveAccessibleName('Rolar de novo')
    expect(rollButton).toHaveFocus()
    said('Rolados 16, 14, 12, 12, 9 e 7.')
    await userEvent.click(row('Destreza'))
    expect(draft().abilityScores.DEX).toBe(16)

    await userEvent.click(rollButton)
    const dialog = screen.getByRole('alertdialog', { name: 'Rolar de novo?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Manter os valores' }))
    expect(draft().abilityScores.DEX).toBe(16)

    dice.results = [15, 15, 15, 15, 15, 15]
    await userEvent.click(rollButton)
    await userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Rolar de novo' }))
    expect(draft().rolledValues).toEqual([15, 15, 15, 15, 15, 15])
    expect(draft().abilityScores.DEX).toBeNull()
  })

  it('sem método na ficha, o toque no marcado o grava com os valores de agora', async () => {
    const scores = { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 }
    open(draftOf({ abilityScores: scores }), { pending: ['Escolher como gerar os atributos'] })
    expect(focusPendingTarget()).toBe(true)
    expect(method('Arranjo padrão')).toHaveFocus()
    await userEvent.click(method('Arranjo padrão'))
    expect(draft().abilityMethod).toBe('standard-array')
    expect(draft().abilityScores).toEqual(scores)
  })

  it('o bônus à escolha da raça: dois no meio-elfo, com o limite dito', async () => {
    const scores = { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 }
    open(draftOf({ race: 'half-elf', abilityMethod: 'standard-array', abilityScores: scores }), { pending: ['Escolher 2 atributos'] })
    const group = screen.getByRole('group', { name: 'Bônus da raça: +1 em 2 atributos' })
    expect(within(group).queryByRole('checkbox', { name: 'Carisma' })).toBeNull()
    expect(focusPendingTarget()).toBe(true)
    expect(within(group).getByRole('checkbox', { name: 'Força' })).toHaveFocus()

    await userEvent.click(within(group).getByRole('checkbox', { name: 'Força' }))
    await userEvent.click(within(group).getByRole('checkbox', { name: 'Constituição' }))
    expect(draft().raceChoices.abilityBonuses).toEqual(['STR', 'CON'])
    const blocked = within(group).getByRole('checkbox', { name: 'Destreza' })
    expect(blocked).toHaveAttribute('aria-disabled', 'true')
    expect(blocked).toHaveAccessibleDescription('Já são 2: desmarque um para trocar.')
    expect(row('Força')).toHaveAccessibleDescription('15 final 16 (+3)')

    await userEvent.click(within(group).getByRole('checkbox', { name: 'Força' }))
    expect(draft().raceChoices.abilityBonuses).toEqual(['CON'])
  })

  it('não tem violação do axe: o arranjo com a Ajuda e o bônus da raça, a compra e a rolagem antes de rolar', async () => {
    const half = draftOf({ race: 'half-elf', class: 'fighter', abilityMethod: 'standard-array', abilityScores: { ...EMPTY_DRAFT.abilityScores, STR: 15 } })
    const assign = open(half, { help: true })
    expect(await axeViolations(assign.container)).toEqual([])
    cleanup()
    const buy = open(draftOf({ abilityMethod: 'point-buy', abilityScores: { STR: 8, DEX: 8, CON: 8, INT: 8, WIS: 8, CHA: 8 } }))
    expect(await axeViolations(buy.container)).toEqual([])
    cleanup()
    const roll = open(draftOf({ abilityMethod: 'roll', class: 'barbarian' }), { help: true })
    expect(await axeViolations(roll.container)).toEqual([])
  }, 30_000)
})
