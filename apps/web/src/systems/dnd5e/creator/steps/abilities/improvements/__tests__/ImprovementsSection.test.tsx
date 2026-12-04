import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EMPTY_DRAFT, type AsiChoice, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { focusPendingTarget } from '../../../../../../../core/ui/creator/pendingTarget'
import { axeViolations } from '../../../../../../../test/axe'
import { useCharacterStore } from '../../../../../stores/characterStore'
import { AbilitiesStep } from '../../AbilitiesStep'

const SCORES = { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 }
const draftOf = (patch: Partial<CharacterDraft> = {}): CharacterDraft => ({
  ...structuredClone(EMPTY_DRAFT),
  abilityMethod: 'standard-array',
  abilityScores: { ...SCORES },
  ...patch,
})
const fighter = (level: number, asiChoices: AsiChoice[] = [], patch: Partial<CharacterDraft> = {}) => draftOf({ class: 'fighter', level, asiChoices, ...patch })
const variantHuman = (patch: Partial<CharacterDraft> = {}) =>
  draftOf({ race: 'human', subrace: 'variant-human', raceChoices: { abilityBonuses: ['STR', 'CON'] }, ...patch })

function open(draft: CharacterDraft, pending: string[] = []) {
  useCharacterStore.setState({ view: 'wizard', currentId: null, currentStep: 'abilities', draft: structuredClone(draft) })
  return render(<AbilitiesStep help={false} onContinue={vi.fn()} pending={pending} />)
}

const draft = () => useCharacterStore.getState().draft
/** O botão de um espaço, pelo começo do nome ("4º nível Incremento…"), e o espaço inteiro. */
const header = (start: string) => screen.getByRole('button', { name: new RegExp(`^${start.replace(/[()]/g, '\\$&')}`) })
const slotOf = (button: HTMLElement) => within(button.closest('section') as HTMLElement)
const ASI4 = '4º nível Incremento no Valor de Habilidade'

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a seção Aprimoramentos da etapa Atributos', () => {
  it('só aparece com um incremento alcançado ou o talento da raça', () => {
    open(fighter(3))
    expect(screen.queryByRole('heading', { name: 'Aprimoramentos' })).toBeNull()
    cleanup()
    open(fighter(4))
    expect(screen.getByRole('heading', { level: 3, name: 'Aprimoramentos' })).toBeInTheDocument()
    expect(screen.getByText(/Em cada Incremento no Valor de Habilidade, um atributo ganha \+2, ou dois ganham \+1/)).toBeInTheDocument()
  })

  it('o +2 em um: o atributo completa o espaço, que se fecha com o escolhido e o foco no botão', async () => {
    open(fighter(4))
    const button = header(ASI4)
    expect(button).toHaveAccessibleName(`${ASI4} escolha 1`)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    const slot = slotOf(button)
    await userEvent.click(slot.getByRole('radio', { name: '+2 em um' }))
    expect(draft().asiChoices).toEqual([{ kind: 'asi', abilities: [] }])
    expect(slot.getByText('Um atributo ganha +2, sem passar de 20.')).toBeInTheDocument()

    await userEvent.click(within(slot.getByRole('radiogroup', { name: 'Atributo que ganha +2' })).getByRole('radio', { name: 'Força' }))
    expect(draft().asiChoices).toEqual([{ kind: 'asi', abilities: ['STR', 'STR'] }])
    expect(button).toHaveAccessibleName(`${ASI4} +2 em Força feito`)
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveFocus()
  })

  it('o +1 em dois: dois atributos diferentes, com o contador no botão', async () => {
    open(fighter(4, [{ kind: 'asi', abilities: [] }]))
    const button = header(ASI4)
    const slot = slotOf(button)
    await userEvent.click(slot.getByRole('radio', { name: '+1 em dois' }))
    // O incremento sem atributo continua o mesmo: só a tela muda.
    expect(draft().asiChoices).toEqual([{ kind: 'asi', abilities: [] }])
    const split = slot.getByRole('group', { name: 'Atributos que ganham +1' })
    await userEvent.click(within(split).getByRole('checkbox', { name: 'Destreza' }))
    expect(button).toHaveAccessibleName(`${ASI4} +1 em Destreza escolha 1`)
    await userEvent.click(within(split).getByRole('checkbox', { name: 'Constituição' }))
    expect(draft().asiChoices).toEqual([{ kind: 'asi', abilities: ['DEX', 'CON'] }])
    expect(button).toHaveAccessibleName(`${ASI4} +1 em Destreza e +1 em Constituição feito`)
    expect(button).toHaveFocus()
  })

  it('as setas do seletor passam pelos modos sem perder o escolhido: voltar a um modo o devolve', async () => {
    open(fighter(4, [{ kind: 'asi', abilities: ['STR', 'STR'] }]))
    const button = header(ASI4)
    await userEvent.click(button)
    const slot = slotOf(button)
    slot.getByRole('radio', { name: '+2 em um' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(slot.getByRole('radio', { name: '+1 em dois' })).toHaveFocus()
    expect(draft().asiChoices).toEqual([{ kind: 'asi', abilities: [] }])
    await userEvent.keyboard('{ArrowRight}')
    expect(draft().asiChoices).toEqual([{ kind: 'feat', featId: '' }])
    await userEvent.keyboard('{ArrowRight}')
    expect(draft().asiChoices).toEqual([{ kind: 'asi', abilities: ['STR', 'STR'] }])
    // Completo de novo, o espaço se fecha, com o foco no botão.
    expect(button).toHaveAccessibleName(`${ASI4} +2 em Força feito`)
    expect(button).toHaveFocus()
  })

  it('o talento: a busca acha, e o talento sem escolha completa o espaço', async () => {
    open(fighter(4))
    const button = header(ASI4)
    const slot = slotOf(button)
    await userEvent.click(slot.getByRole('radio', { name: 'Talento' }))
    expect(draft().asiChoices).toEqual([{ kind: 'feat', featId: '' }])
    const list = slot.getByRole('radiogroup', { name: 'Talentos' })
    expect(within(list).getAllByRole('radio')).toHaveLength(42)
    expect(within(list).getByRole('radio', { name: 'Atleta' })).toHaveAccessibleDescription(/\+1 em Força ou Destreza\.$/)

    await userEvent.type(slot.getByRole('searchbox', { name: 'Buscar talento' }), 'sortudo')
    expect(within(list).getAllByRole('radio')).toHaveLength(1)
    expect(screen.getByText('1 talento encontrado.')).toBeInTheDocument()
    await userEvent.click(within(list).getByRole('radio', { name: 'Sortudo' }))
    expect(draft().asiChoices).toEqual([{ kind: 'feat', featId: 'sortudo' }])
    expect(button).toHaveAccessibleName(`${ASI4} Talento: Sortudo feito`)
    expect(button).toHaveFocus()
  })

  it('o meio-talento: o foco vai ao nome do talento, e o +1 completa o espaço', async () => {
    open(fighter(4, [{ kind: 'feat', featId: '' }]))
    const button = header(ASI4)
    const slot = slotOf(button)
    await userEvent.click(within(slot.getByRole('radiogroup', { name: 'Talentos' })).getByRole('radio', { name: 'Resiliente' }))
    expect(draft().asiChoices).toEqual([{ kind: 'feat', featId: 'resiliente' }])
    expect(slot.getByRole('heading', { level: 5, name: 'Resiliente' })).toHaveFocus()
    expect(button).toHaveAccessibleName(`${ASI4} Talento: Resiliente escolha 1`)

    await userEvent.click(within(slot.getByRole('radiogroup', { name: '+1 do talento' })).getByRole('radio', { name: 'Constituição' }))
    expect(draft().asiChoices).toEqual([{ kind: 'feat', featId: 'resiliente', abilities: ['CON'] }])
    expect(button).toHaveAccessibleName(`${ASI4} Talento: Resiliente, +1 em Constituição feito`)
    expect(button).toHaveFocus()
  })

  it('o +1 de um atributo só vem com o talento, em texto', async () => {
    open(fighter(4, [{ kind: 'feat', featId: '' }]))
    const button = header(ASI4)
    const slot = slotOf(button)
    await userEvent.click(within(slot.getByRole('radiogroup', { name: 'Talentos' })).getByRole('radio', { name: 'Ator' }))
    expect(draft().asiChoices).toEqual([{ kind: 'feat', featId: 'ator', abilities: ['CHA'] }])
    expect(button).toHaveAccessibleName(`${ASI4} Talento: Ator, +1 em Carisma feito`)
    await userEvent.click(button)
    expect(slot.getByText('+1 em Carisma.')).toBeInTheDocument()
    expect(slot.queryByRole('radiogroup', { name: '+1 do talento' })).toBeNull()
  })

  it('o "Trocar de talento" volta à lista com o foco no marcado; o mesmo talento volta ao escolhido', async () => {
    open(fighter(4, [{ kind: 'feat', featId: 'sortudo' }]))
    const button = header(ASI4)
    await userEvent.click(button)
    const slot = slotOf(button)
    await userEvent.click(slot.getByRole('button', { name: 'Trocar de talento' }))
    const list = slot.getByRole('radiogroup', { name: 'Talentos' })
    const lucky = within(list).getByRole('radio', { name: 'Sortudo' })
    expect(lucky).toHaveAttribute('aria-checked', 'true')
    expect(lucky).toHaveFocus()

    await userEvent.click(lucky)
    expect(slot.getByRole('heading', { level: 5, name: 'Sortudo' })).toHaveFocus()
    expect(draft().asiChoices).toEqual([{ kind: 'feat', featId: 'sortudo' }])

    await userEvent.click(slot.getByRole('button', { name: 'Trocar de talento' }))
    await userEvent.click(within(slot.getByRole('radiogroup', { name: 'Talentos' })).getByRole('radio', { name: 'Alerta' }))
    expect(draft().asiChoices).toEqual([{ kind: 'feat', featId: 'alerta' }])
    expect(button).toHaveAccessibleName(`${ASI4} Talento: Alerta feito`)
    expect(button).toHaveFocus()
  })

  it('o talento da raça vai direto à lista e grava na raça, com o +1 dele', async () => {
    open(variantHuman())
    const button = header('Humano (Variante) Talento')
    expect(button).toHaveAccessibleName('Humano (Variante) Talento escolha 1')
    const slot = slotOf(button)
    expect(slot.queryByRole('radiogroup', { name: 'O que o incremento dá' })).toBeNull()
    expect(screen.getByText('O humano variante ganha um talento à sua escolha (PHB p. 31).')).toBeInTheDocument()

    await userEvent.click(within(slot.getByRole('radiogroup', { name: 'Talentos' })).getByRole('radio', { name: 'Atleta' }))
    expect(draft().raceChoices).toEqual({ abilityBonuses: ['STR', 'CON'], feat: 'atleta', featAbility: undefined })
    await userEvent.click(within(slot.getByRole('radiogroup', { name: '+1 do talento' })).getByRole('radio', { name: 'Destreza' }))
    expect(draft().raceChoices).toEqual({ abilityBonuses: ['STR', 'CON'], feat: 'atleta', featAbility: 'DEX' })
    expect(button).toHaveAccessibleName('Humano (Variante) Talento Atleta, +1 em Destreza feito')
    expect(button).toHaveFocus()
  })

  it('a escolha que o talento abre aqui grava nas escolhas dele: as armas do Mestre de Armas', async () => {
    open(draftOf({ class: 'wizard', level: 4, asiChoices: [{ kind: 'feat', featId: 'mestre-de-armas', abilities: ['DEX'] }] }))
    const slot = slotOf(header(ASI4))
    const weapons = slot.getByRole('group', { name: 'Armas' })
    expect(within(weapons).getByRole('checkbox', { name: 'Adaga' })).toHaveAttribute('aria-disabled', 'true')
    expect(within(weapons).getByRole('checkbox', { name: 'Adaga' })).toHaveAccessibleDescription('Apagadas: você já tem proficiência com elas.')
    await userEvent.click(within(weapons).getByRole('checkbox', { name: 'Espada Longa' }))
    expect(draft().featSelections).toEqual({ 'mestre-de-armas': { weapons: ['longsword'] } })
  })

  it('o "Resolver agora" vai ao ponto exato do espaço que falta', () => {
    // O primeiro espaço completo: o que falta é o seletor do segundo.
    open(fighter(6, [{ kind: 'asi', abilities: ['STR', 'STR'] }]), ['Escolher o Incremento do 6º nível'])
    expect(focusPendingTarget()).toBe(true)
    expect(slotOf(header('6º nível')).getByRole('radio', { name: '+2 em um' })).toHaveFocus()
    cleanup()

    open(fighter(4, [{ kind: 'asi', abilities: ['DEX'] }]), ['Escolher o Incremento do 4º nível'])
    expect(focusPendingTarget()).toBe(true)
    expect(within(screen.getByRole('group', { name: 'Atributos que ganham +1' })).getByRole('checkbox', { name: 'Força' })).toHaveFocus()
    cleanup()

    open(fighter(4, [{ kind: 'feat', featId: 'resiliente' }]), ['Escolher o Incremento do 4º nível'])
    expect(focusPendingTarget()).toBe(true)
    expect(within(screen.getByRole('radiogroup', { name: '+1 do talento' })).getByRole('radio', { name: 'Força' })).toHaveFocus()
  })

  it('o talento repetido: o aviso com o motivo, e o "Escolher outro talento" volta à lista', async () => {
    open(variantHuman({ class: 'fighter', level: 4, raceChoices: { abilityBonuses: ['STR', 'CON'], feat: 'sortudo' }, asiChoices: [{ kind: 'feat', featId: 'sortudo' }] }), [
      'Trocar o talento repetido',
    ])
    const button = header(ASI4)
    expect(button).toHaveAccessibleName(`${ASI4} Talento: Sortudo trocar`)
    const slot = slotOf(button)
    expect(slot.getByText('Este talento já está na ficha, no talento da raça: cada talento só se escolhe uma vez (p. 167). Troque por outro.')).toBeInTheDocument()
    expect(focusPendingTarget()).toBe(true)
    const other = slot.getByRole('button', { name: 'Escolher outro talento' })
    expect(other).toHaveFocus()

    await userEvent.click(other)
    const list = slot.getByRole('radiogroup', { name: 'Talentos' })
    expect(within(list).getByRole('radio', { name: 'Sortudo' })).toHaveFocus()
    await userEvent.click(within(list).getByRole('radio', { name: 'Alerta' }))
    expect(draft().asiChoices).toEqual([{ kind: 'feat', featId: 'alerta' }])
    expect(button).toHaveAccessibleName(`${ASI4} Talento: Alerta feito`)
  })

  it('não tem violação do axe: o talento da raça, o repetido, o seletor com as pílulas e a lista', async () => {
    const repeated = variantHuman({
      class: 'fighter',
      level: 6,
      raceChoices: { abilityBonuses: ['STR', 'CON'], feat: 'atleta' },
      asiChoices: [{ kind: 'feat', featId: 'atleta', abilities: ['DEX'] }, { kind: 'asi', abilities: ['WIS'] }],
    })
    const first = open(repeated)
    expect(await axeViolations(first.container)).toEqual([])
    cleanup()
    const list = open(fighter(4, [{ kind: 'feat', featId: '' }]))
    expect(await axeViolations(list.container)).toEqual([])
  }, 30_000)
})
