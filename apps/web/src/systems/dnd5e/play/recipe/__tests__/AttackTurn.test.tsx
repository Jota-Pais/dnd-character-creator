import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { PlayScreen } from '../../PlayScreen'
import { usePlayStore } from '../../../stores/playStore'
import { addCondition, performAction } from '@rpg/rules/systems/dnd5e/utils/playState'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { axeViolations } from '../../../../../test/axe'
import { liveRegions, openDraft, openKrusk, openPlayTab, resetPlay } from '../../__tests__/openPlay'

beforeEach(resetPlay)
afterEach(() => cleanup())

/** Krusk como guerreiro: no 5º nível, o Ataque Extra (2 ataques por ação de Atacar). */
function fighter(level: number): CharacterDraft {
  const base = structuredClone(COMPLETE_DRAFT)
  return { ...base, class: 'fighter', level, classChoices: { ...base.classChoices, subclass: null } }
}

/** Abre a receita do ataque do golpe desarmado pela aba Ações (a tela já montada). */
function openUnarmed(): HTMLElement {
  fireEvent.click(screen.getByRole('button', { name: /^Golpe desarmado — ataque:/ }))
  return screen.getByRole('dialog', { name: /^Golpe desarmado/ })
}

function renderActions(): void {
  render(<PlayScreen />)
  openPlayTab('Ações')
}

const turn = () => usePlayStore.getState().state!.turn

describe('RollRecipeSheet — o "Atacar" marca a ação do turno', () => {
  it('marca a ação Atacar num passo do desfazer, sem rolar nem gastar; a frase entra no lugar do botão', () => {
    openKrusk()
    renderActions()
    const dialog = openUnarmed()
    expect(within(dialog).getByRole('heading', { name: 'Neste turno' })).toBeInTheDocument()
    const attack = within(dialog).getByRole('button', { name: 'Atacar' })
    expect(attack).toHaveAccessibleDescription('Marca a ação Atacar no turno.')
    const before = usePlayStore.getState()
    const regions = liveRegions()
    attack.focus()
    fireEvent.click(attack)

    const after = usePlayStore.getState()
    expect(after.state!.turn.used).toContain('attack')
    expect(after.state!.turn.action).toBe(true)
    expect(after.state!.turn.attacked).toBe(true)
    expect(after.state!.rolls).toEqual(before.state!.rolls)
    expect(after.state!.resourcesSpent).toEqual(before.state!.resourcesSpent)
    expect(after.undoStack).toHaveLength(before.undoStack.length + 1)

    expect(within(dialog).queryByRole('button', { name: 'Atacar' })).toBeNull()
    expect(within(dialog).getByText('A ação Atacar já está marcada neste turno.')).toBeInTheDocument()
    expect(within(dialog).getByText('Se já é outro turno, toque em Novo turno, na aba Ações.')).toBeInTheDocument()
    // O botão sumiu com o toque: o foco vai ao título da seção, nunca ao body.
    expect(within(dialog).getByRole('heading', { name: 'Neste turno' })).toHaveFocus()
    // A resposta entra numa região viva que já existia antes do toque.
    const said = within(dialog).getByText('Ação Atacar marcada neste turno.')
    expect(regions).toContain(said.closest('[aria-live]'))
  })

  it('com o Ataque Extra, os 2 ataques são da mesma ação: reabrir a folha não oferece outra', () => {
    openDraft(fighter(5))
    renderActions()
    const dialog = openUnarmed()
    const attack = within(dialog).getByRole('button', { name: 'Atacar' })
    expect(attack).toHaveAccessibleDescription(
      'Marca a ação Atacar no turno. Ela tem 2 ataques: um toque marca a ação, e você rola os 2.',
    )
    fireEvent.click(attack)
    const marked = 'A ação Atacar já está marcada neste turno. Os 2 ataques são desta mesma ação: role os outros sem marcar de novo.'
    expect(within(dialog).getByText(marked)).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: /^Atacar/ })).toBeNull()

    // O segundo ataque abre a mesma receita: a folha lê o turno, e nada marca outra ação.
    fireEvent.click(within(dialog).getByRole('button', { name: 'Fechar' }))
    const again = openUnarmed()
    expect(within(again).getByText(marked)).toBeInTheDocument()
    expect(within(again).queryByRole('button', { name: /^Atacar/ })).toBeNull()
    expect(turn().used.filter(id => id === 'attack')).toHaveLength(1)
  })

  it('o Surto de Ação dá outra ação Atacar, pelo botão que diz isso', () => {
    openDraft(fighter(5))
    usePlayStore.getState().run((st, sh) => performAction(st, sh, 'action-surge', { now: 1 }))
    renderActions()
    const dialog = openUnarmed()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Atacar' }))
    expect(turn().extraActions).toBe(1)
    const extra = within(dialog).getByRole('button', { name: 'Atacar com a ação a mais' })
    expect(extra).toHaveAccessibleDescription('Você tem uma ação a mais neste turno: ela pode ser outra ação Atacar.')

    extra.focus()
    fireEvent.click(extra)
    expect(turn().extraActions).toBe(0)
    expect(within(dialog).getByText('Ação Atacar marcada com a ação a mais deste turno.')).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: 'Atacar com a ação a mais' })).toBeNull()
    expect(within(dialog).getByRole('heading', { name: 'Neste turno' })).toHaveFocus()
  })

  it('quem não pode agir: a recusa vem antes, na descrição, e o toque não marca nada', () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'stunned'))
    const { state, sheet } = usePlayStore.getState()
    const refusal = performAction(state!, sheet!, 'attack', { now: 0 }).notices[0].text
    expect(refusal).toMatch(/^Atacar: .+, sem ações nem reações \(pág\. 292\)\.$/)
    renderActions()
    const dialog = openUnarmed()
    const attack = within(dialog).getByRole('button', { name: 'Atacar' })
    expect(attack).toHaveAccessibleDescription(`Marca a ação Atacar no turno. ${refusal}`)

    attack.focus()
    fireEvent.click(attack)
    expect(usePlayStore.getState().state).toBe(state)
    expect(attack).toHaveFocus()
    // A recusa sai da prévia e fica só na região viva, uma vez.
    const said = within(dialog).getAllByText(refusal)
    expect(said).toHaveLength(1)
    expect(said[0].closest('[aria-live]')).not.toBeNull()
    // O segundo toque diz de novo, num nó novo: o leitor de tela anuncia.
    fireEvent.click(attack)
    const again = within(dialog).getAllByText(refusal)
    expect(again).toHaveLength(1)
    expect(again[0]).not.toBe(said[0])
  })

  it('a ação já usada (a Disparada): avisa antes e no toque, sem impedir', () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => performAction(st, sh, 'dash', { now: 1 }))
    renderActions()
    const dialog = openUnarmed()
    const warning = 'Atacar: você já usou a ação deste turno (pág. 191). Se já é outro turno, toque em Novo turno.'
    const attack = within(dialog).getByRole('button', { name: 'Atacar' })
    expect(attack).toHaveAccessibleDescription(`Marca a ação Atacar no turno. ${warning}`)
    fireEvent.click(attack)
    expect(turn().used).toEqual(['dash', 'attack'])
    const response = within(dialog).getByText('Ação Atacar marcada neste turno.').closest('[aria-live]')!
    expect(response).toHaveTextContent(warning)
  })

  it('a receita de um teste não tem o "Atacar"', () => {
    openKrusk()
    render(<PlayScreen />)
    openPlayTab('Testes')
    fireEvent.click(screen.getByRole('button', { name: 'Atletismo proficiente 1d20 + 5' }))
    const dialog = screen.getByRole('dialog', { name: 'Atletismo' })
    expect(within(dialog).queryByRole('heading', { name: 'Neste turno' })).toBeNull()
    expect(within(dialog).queryByRole('button', { name: 'Atacar' })).toBeNull()
  })

  it('sem violações do axe, antes e depois de marcar', async () => {
    openDraft(fighter(5))
    usePlayStore.getState().run((st, sh) => performAction(st, sh, 'action-surge', { now: 1 }))
    renderActions()
    const dialog = openUnarmed()
    expect(await axeViolations(dialog)).toEqual([])
    fireEvent.click(within(dialog).getByRole('button', { name: 'Atacar' }))
    expect(await axeViolations(dialog)).toEqual([])
  })
})
