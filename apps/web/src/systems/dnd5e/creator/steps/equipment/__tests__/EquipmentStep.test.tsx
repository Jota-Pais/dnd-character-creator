import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import type { EquipmentDraft } from '@rpg/rules/systems/dnd5e/types/equipment'
import { focusPendingTarget } from '../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../test/axe'
import { useCharacterStore } from '../../../../stores/characterStore'
import { EquipmentStep } from '../EquipmentStep'

// O sorteio do app com as faces fixas: 3 + 4 + 1 + 2 + 2 = 12.
vi.mock('../wealth', async importOriginal => ({
  ...(await importOriginal<typeof import('../wealth')>()),
  rollWealth: () => ({ faces: [3, 4, 1, 2, 2], sum: 12 }),
}))

const draftOf = (patch: Partial<CharacterDraft> = {}): CharacterDraft => ({ ...structuredClone(EMPTY_DRAFT), ...patch })
const equipmentOf = (patch: Partial<EquipmentDraft> = {}): EquipmentDraft => ({ ...structuredClone(EMPTY_DRAFT.equipment), ...patch })
const scores = { STR: 15, DEX: 14, CON: 13, INT: 8, WIS: 12, CHA: 10 }
const OPEN = { optionIndex: -1, pickedIds: [] }

/** O guerreiro humano soldado, com os seis valores. */
const fighter = (patch: Partial<CharacterDraft> = {}) =>
  draftOf({ class: 'fighter', race: 'human', background: 'soldier', abilityMethod: 'standard-array', abilityScores: scores, ...patch })
const fighterResolved = [
  { optionIndex: 0, pickedIds: [] },
  { optionIndex: 0, pickedIds: ['longsword'] },
  { optionIndex: 0, pickedIds: [] },
  { optionIndex: 0, pickedIds: [] },
]

function open(draft: CharacterDraft, { help = false, pending = [] as string[] } = {}) {
  useCharacterStore.setState({ view: 'wizard', currentId: null, currentStep: 'equipment', draft: structuredClone(draft) })
  return render(<EquipmentStep help={help} onContinue={vi.fn()} pending={pending} />)
}

const draft = () => useCharacterStore.getState().draft
const section = (title: string) => screen.getByRole('button', { name: new RegExp(`^${title.replace(/[()]/g, '\\$&')}`) })
const options = (label: string) => screen.getByRole('radiogroup', { name: label })
const option = (label: string, name: string | RegExp) => within(options(label)).getByRole('radio', { name })

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a etapa Equipamento', () => {
  it('sem a classe: o aviso, o caminho até ela, que o "Resolver agora" alcança, e o item do antecedente', async () => {
    open(draftOf({ background: 'soldier' }), { pending: ['Escolher a classe, de onde vem o equipamento inicial'] })
    expect(screen.getByRole('heading', { level: 2, name: 'Escolha o equipamento' })).toBeInTheDocument()
    expect(screen.getByText('Falta escolher a classe.')).toBeInTheDocument()
    expect(section('Dados de Osso ou Baralho (Soldado)')).toBeInTheDocument()
    const button = screen.getByRole('button', { name: 'Ir para Classe' })
    expect(focusPendingTarget()).toBe(true)
    expect(button).toHaveFocus()
    await userEvent.click(button)
    expect(useCharacterStore.getState().currentStep).toBe('class')
  })

  it('o equipamento inicial vem marcado, e cada escolha aberta mostra o que cada opção dá', () => {
    open(fighter())
    expect(option('Como se equipar', 'Equipamento inicial')).toHaveAttribute('aria-checked', 'true')
    expect(draft().equipment.method).toBeNull()
    expect(section('Escolha 1 de 4')).toHaveAttribute('aria-expanded', 'true')
    expect(section('Escolha 1 de 4')).toHaveAccessibleName('Escolha 1 de 4 escolha 1')
    expect(option('Escolha 1 de 4', 'Cota de Malha')).toHaveAccessibleDescription('CA 16 · Força 13, desv. em Furtividade')
    expect(option('Escolha 2 de 4', '2 armas marciais quaisquer')).toBeInTheDocument()
    expect(document.body).toHaveFocus()
  })

  it('o toque no equipamento inicial marcado o grava na ficha', async () => {
    open(fighter())
    await userEvent.click(option('Como se equipar', 'Equipamento inicial'))
    expect(draft().equipment.method).toBe('standard')
  })

  it('o toque numa opção a grava com o método; completa, a seção fecha com o foco no botão e o escolhido à vista', async () => {
    open(fighter())
    await userEvent.click(option('Escolha 1 de 4', 'Cota de Malha'))
    expect(draft().equipment.method).toBe('standard')
    expect(draft().equipment.classResolutions[0]).toEqual({ optionIndex: 0, pickedIds: [] })
    const button = section('Escolha 1 de 4')
    expect(button).toHaveFocus()
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveAccessibleName('Escolha 1 de 4 Cota de Malha feito')
  })

  it('a arma à escolha com o escudo: a de duas mãos avisa, e a escolhida completa a seção', async () => {
    open(fighter({ equipment: equipmentOf({ method: 'standard', classResolutions: [{ optionIndex: 0, pickedIds: [] }] }) }))
    await userEvent.click(option('Escolha 2 de 4', 'Qualquer arma marcial + Escudo'))
    expect(draft().equipment.classResolutions[1]).toEqual({ optionIndex: 0, pickedIds: [] })
    // A opção marcada continua na tela, com o foco, e a arma aparece embaixo.
    expect(option('Escolha 2 de 4', 'Qualquer arma marcial + Escudo')).toHaveFocus()
    // A nota da ordem vem antes da lista, e o grupo a leva na descrição.
    expect(options('Arma marcial')).toHaveAccessibleDescription(
      'Com o escudo, as de uma mão vêm primeiro: a de duas mãos pede as duas para atacar (PHB p. 149).',
    )
    expect(option('Arma marcial', 'Espada Grande')).toHaveAccessibleDescription(
      '2d6 cortante · pesada, duas mãos Não dá para atacar com ela usando o escudo.',
    )
    await userEvent.click(option('Arma marcial', 'Espada Longa'))
    expect(draft().equipment.classResolutions[1]).toEqual({ optionIndex: 0, pickedIds: ['longsword'] })
    expect(section('Escolha 2 de 4')).toHaveFocus()
    expect(section('Escolha 2 de 4')).toHaveAccessibleName('Escolha 2 de 4 Espada Longa + Escudo feito')
  })

  it('as duas armas: a escolha de caixa vai até o limite, e a segunda completa a seção', async () => {
    open(fighter({ equipment: equipmentOf({ method: 'standard', classResolutions: [OPEN, { optionIndex: 1, pickedIds: ['longsword'] }] }) }))
    const weapons = screen.getByRole('group', { name: '2 armas marciais' })
    expect(within(weapons).getByRole('checkbox', { name: 'Espada Longa' })).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(within(weapons).getByRole('checkbox', { name: 'Rapieira' }))
    expect(draft().equipment.classResolutions[1]).toEqual({ optionIndex: 1, pickedIds: ['longsword', 'rapier'] })
    expect(section('Escolha 2 de 4')).toHaveFocus()
    expect(section('Escolha 2 de 4')).toHaveAccessibleName('Escolha 2 de 4 Espada Longa + Rapieira feito')
  })

  it('o "Resolver agora" leva à primeira opção livre da primeira escolha que falta', () => {
    open(fighter({ equipment: equipmentOf({ classResolutions: [{ optionIndex: 0, pickedIds: [] }] }) }), { pending: ['…'] })
    expect(focusPendingTarget()).toBe(true)
    expect(option('Escolha 2 de 4', 'Qualquer arma marcial + Escudo')).toHaveFocus()
  })

  it('com a opção marcada, o "Resolver agora" leva ao que falta dentro dela', () => {
    open(fighter({ equipment: equipmentOf({ classResolutions: [{ optionIndex: 0, pickedIds: [] }, { optionIndex: 0, pickedIds: [] }] }) }), { pending: ['…'] })
    expect(focusPendingTarget()).toBe(true)
    expect(option('Arma marcial', 'Cimitarra')).toHaveFocus()
  })

  it('o item do antecedente, com o que falta de proficiência à vista', async () => {
    open(fighter({ equipment: equipmentOf({ method: 'standard', classResolutions: fighterResolved }) }), { pending: ['…'] })
    expect(focusPendingTarget()).toBe(true)
    const dice = option('Dados de Osso ou Baralho', 'Dados de Osso · sem proficiência')
    expect(dice).toHaveFocus()
    await userEvent.click(dice)
    expect(draft().backgroundChoices.items).toEqual({ 'gaming-set': 'bone-dice' })
    expect(section('Dados de Osso ou Baralho (Soldado)')).toHaveFocus()
  })

  it('a Ajuda ligada: a CA e o ataque de cada opção, com os atributos da ficha', () => {
    open(fighter(), { help: true })
    expect(screen.getByText(/O livro não sugere equipamento\./)).toBeInTheDocument()
    expect(option('Escolha 1 de 4', 'Couro + Arco Longo + Flechas (20)')).toHaveAccessibleDescription(
      'Couro: CA 11 + Des Arco Longo: 1d8 perfurante · munição (45/180 m), pesada, duas mãos ' +
        'CA 13: 11 (Couro) + 2 (DES) Arco Longo: +4 para acertar, 1d8+2 perfurante',
    )
  })

  it('comprar com ouro: a soma digitada vira o ouro; a que não vale diz o intervalo e não apaga o ouro', async () => {
    open(fighter())
    await userEvent.click(option('Como se equipar', 'Comprar com ouro'))
    expect(draft().equipment.method).toBe('wealth')
    expect(screen.queryByRole('button', { name: /^Escolha 1 de 4/ })).not.toBeInTheDocument()
    const field = screen.getByRole('textbox', { name: 'Soma dos 5d4' })
    await userEvent.type(field, '12')
    expect(draft().equipment.rolledGold).toBe(120)
    expect(screen.getByText('Ouro inicial:').parentElement).toHaveTextContent('Ouro inicial: 120 po')
    await userEvent.type(field, '5')
    expect(field).toHaveAccessibleDescription(/A soma de 5d4 vai de 5 a 20\./)
    expect(draft().equipment.rolledGold).toBe(120)
    await userEvent.clear(field)
    expect(draft().equipment.rolledGold).toBeNull()
  })

  it('o número curto que não ganhou o outro algarismo diz o intervalo ao sair do campo', async () => {
    open(fighter({ equipment: equipmentOf({ method: 'wealth' }) }))
    const field = screen.getByRole('textbox', { name: 'Soma dos 5d4' })
    await userEvent.type(field, '1')
    expect(field).not.toHaveAccessibleDescription(/vai de 5 a 20/)
    await userEvent.tab()
    expect(field).toHaveAccessibleDescription(/A soma de 5d4 vai de 5 a 20\./)
    expect(draft().equipment.rolledGold).toBeNull()
  })

  it('o sorteio do app grava o ouro e diz as faces, numa região viva que já estava na tela', async () => {
    open(fighter({ equipment: equipmentOf({ method: 'wealth' }) }), { pending: ['Rolar o ouro inicial'] })
    expect(focusPendingTarget()).toBe(true)
    expect(screen.getByRole('textbox', { name: 'Soma dos 5d4' })).toHaveFocus()
    const said = screen.getByText((_, element) => element?.getAttribute('aria-live') === 'polite' && element.tagName === 'P' && element.textContent === '')
    await userEvent.click(screen.getByRole('button', { name: 'Rolar 5d4 pelo app' }))
    expect(draft().equipment.rolledGold).toBe(120)
    expect(said).toHaveTextContent('Os dados deram 3, 4, 1, 2 e 2: 12 × 10 = 120 po.')
    expect(screen.getByRole('textbox', { name: 'Soma dos 5d4' })).toHaveValue('12')
    expect(screen.getByRole('button', { name: 'Rolar de novo pelo app' })).toBeInTheDocument()
    // A soma digitada depois vale, e as faces do sorteio saem da tela.
    await userEvent.type(screen.getByRole('textbox', { name: 'Soma dos 5d4' }), '{backspace}{backspace}15')
    expect(draft().equipment.rolledGold).toBe(150)
    expect(screen.queryByText(/Os dados deram/)).not.toBeInTheDocument()
  })

  it('a loja: o "+" compra até onde o ouro paga, e o "−" devolve', async () => {
    open(fighter({ equipment: equipmentOf({ method: 'wealth', rolledGold: 20 }) }))
    expect(screen.getByText('Sobram 20 po de 20 po.')).toBeInTheDocument()
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar item' }), 'espada longa')
    await userEvent.click(screen.getByRole('button', { name: 'Comprar Espada Longa' }))
    expect(draft().equipment.purchasedItems).toEqual([{ itemId: 'longsword', quantity: 1, source: 'purchased' }])
    // O que sobra, à vista e dito ao leitor de tela, que não o ouviu ao abrir.
    expect(screen.getAllByText('Sobram 5 po de 20 po.').map(element => element.className)).toEqual(['text-body text-ink', 'sr-only'])
    // A segunda custaria 15 po, e sobram 5: o "+" se apaga e continua no lugar.
    const buy = screen.getByRole('button', { name: 'Comprar Espada Longa' })
    expect(buy).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(buy)
    expect(draft().equipment.purchasedItems).toEqual([{ itemId: 'longsword', quantity: 1, source: 'purchased' }])
    await userEvent.click(screen.getByRole('button', { name: 'Devolver Espada Longa' }))
    expect(draft().equipment.purchasedItems).toEqual([])
  })

  it('as compras que passam do ouro avisam, e voltar ao equipamento inicial não apaga nada', async () => {
    open(fighter({
      equipment: equipmentOf({ method: 'wealth', rolledGold: 10, purchasedItems: [{ itemId: 'longsword', quantity: 1, source: 'purchased' }] }),
    }))
    expect(screen.getByText('As compras passam do ouro em 5 po: devolva algum item.')).toBeInTheDocument()
    await userEvent.click(option('Como se equipar', 'Equipamento inicial'))
    expect(draft().equipment).toMatchObject({ method: 'standard', rolledGold: 10, purchasedItems: [{ itemId: 'longsword', quantity: 1 }] })
  })

  it('sem violação de acessibilidade: com a Ajuda, na compra e sem a classe', async () => {
    const standard = open(fighter({ equipment: equipmentOf({ classResolutions: [{ optionIndex: 0, pickedIds: [] }, { optionIndex: 0, pickedIds: [] }] }) }), { help: true })
    expect(await axeViolations(standard.container)).toEqual([])
    cleanup()
    const wealth = open(fighter({ equipment: equipmentOf({ method: 'wealth', rolledGold: 120 }) }))
    expect(await axeViolations(wealth.container)).toEqual([])
    cleanup()
    const missing = open(draftOf({ background: 'soldier' }))
    expect(await axeViolations(missing.container)).toEqual([])
  }, 30_000)
})
