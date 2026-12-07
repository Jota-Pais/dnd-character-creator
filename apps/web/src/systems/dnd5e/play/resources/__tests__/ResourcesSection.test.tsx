import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { PlayScreen } from '../../PlayScreen'
import { usePlayStore } from '../../../stores/playStore'
import { completeLongRest } from '@rpg/rules/systems/dnd5e/utils/playState'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { axeViolations } from '../../../../../test/axe'
import { liveRegions, openDraft, resetPlay } from '../../__tests__/openPlay'

beforeEach(resetPlay)
afterEach(() => cleanup())

const MAGIC_INITIATE = 'iniciado-em-magia'

/**
 * Guerreiro 4 (meio-orc, SAB 10), sem conjuração de classe, com Iniciado em Magia de clérigo no
 * 4º nível: Curar Ferimentos uma vez por descanso longo.
 */
const FIGHTER_INITIATE: CharacterDraft = {
  ...structuredClone(COMPLETE_DRAFT),
  name: 'Brom',
  class: 'fighter',
  level: 4,
  classChoices: { ...structuredClone(COMPLETE_DRAFT.classChoices), fightingStyle: 'defense' },
  asiChoices: [{ kind: 'feat', featId: MAGIC_INITIATE }],
  featSelections: { [MAGIC_INITIATE]: { spellClass: 'cleric', cantrips: ['sacred-flame', 'guidance'], spells: ['cure-wounds'] } },
}

/** Paladino 1: a Cura pelas Mãos, um poço de 5 PV, e ainda sem conjurar (o paladino conjura do 2º). */
const PALADIN: CharacterDraft = {
  ...structuredClone(COMPLETE_DRAFT),
  class: 'paladin',
  classChoices: { ...structuredClone(COMPLETE_DRAFT.classChoices), skills: ['insight', 'medicine'] },
}

function openStatus(draft: CharacterDraft) {
  openDraft(draft)
  render(<PlayScreen />)
  fireEvent.click(screen.getByRole('tab', { name: 'Estado' }))
}

/** O formulário do poço: a aba Estado tem outro "Gastar", o das moedas da Bolsa. */
const poolForm = (name: string) => screen.getByLabelText(`Quanto gastar: ${name}`).closest('form')!

describe('os recursos da ficha, na aba Estado', () => {
  it('bárbaro: Fúria com usos e a recarga escrita', () => {
    openStatus(COMPLETE_DRAFT)
    expect(screen.getByRole('group', { name: 'Fúria: 2 de 2' })).toBeInTheDocument()
    expect(screen.getAllByText('Recupera em descanso longo.').length).toBeGreaterThan(0)
    fireEvent.click(screen.getAllByRole('button', { name: 'Gastar: Fúria' })[0])
    expect(screen.getByRole('group', { name: 'Fúria: 1 de 2' })).toBeInTheDocument()
  })

  it('o uso da magia de 1º do Iniciado em Magia, com o nome dela, gasta e recupera; o descanso longo devolve', () => {
    openStatus(FIGHTER_INITIATE)
    expect(screen.getByRole('heading', { name: 'Iniciado em Magia (talento)' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Gastar: Curar Ferimentos' }))
    expect(usePlayStore.getState().state!.resourcesSpent['magic-initiate-spell']).toBe(1)
    expect(screen.getByRole('group', { name: 'Curar Ferimentos: 0 de 1' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Recuperar: Curar Ferimentos' }))
    expect(usePlayStore.getState().state!.resourcesSpent['magic-initiate-spell'] ?? 0).toBe(0)

    fireEvent.click(screen.getByRole('button', { name: 'Gastar: Curar Ferimentos' }))
    act(() => { usePlayStore.getState().run((st, sh) => completeLongRest(st, sh)) })
    expect(screen.getByRole('group', { name: 'Curar Ferimentos: 1 de 1' })).toBeInTheDocument()
  })

  it('poço de PV (Cura pelas Mãos): o "Gastar", o −1 e o +1 que chegam ao limite ficam apagados com o foco neles', () => {
    openStatus(PALADIN)
    const name = 'Cura pelas Mãos'
    const remaining = () => screen.getByTestId(`remaining-${name}`)
    fireEvent.change(screen.getByLabelText(`Quanto gastar: ${name}`), { target: { value: '4' } })
    const spend = within(poolForm(name)).getByRole('button', { name: 'Gastar' })
    spend.focus()
    fireEvent.click(spend)
    expect(remaining()).toHaveTextContent('Restam 1 de 5 PV')
    expect(spend).toHaveAttribute('aria-disabled', 'true')
    expect(spend).toHaveFocus()

    const lower = screen.getByRole('button', { name: `Gastar 1: ${name}` })
    lower.focus()
    fireEvent.click(lower)
    expect(remaining()).toHaveTextContent('Restam 0 de 5 PV')
    expect(lower).toHaveAttribute('aria-disabled', 'true')
    expect(lower).toHaveFocus()
    // Apagado, não faz nada: nem um passo do desfazer, nem um aviso de recusa.
    const steps = usePlayStore.getState().undoStack.length
    fireEvent.click(lower)
    expect(usePlayStore.getState().undoStack).toHaveLength(steps)
    expect(usePlayStore.getState().notices.some(n => n.kind === 'refused')).toBe(false)

    const raise = screen.getByRole('button', { name: `Recuperar 1: ${name}` })
    raise.focus()
    for (let i = 0; i < 5; i++) fireEvent.click(raise)
    expect(remaining()).toHaveTextContent('Restam 5 de 5 PV')
    expect(raise).toHaveAttribute('aria-disabled', 'true')
    expect(raise).toHaveFocus()
  })

  it('poço de PV: o "Gastar" apagado pelo 0 não aciona a validação do navegador (que levaria o foco ao campo)', () => {
    openStatus(PALADIN)
    const field = screen.getByLabelText('Quanto gastar: Cura pelas Mãos')
    fireEvent.change(field, { target: { value: '0' } })
    const spend = within(poolForm('Cura pelas Mãos')).getByRole('button', { name: 'Gastar' })
    expect(spend).toHaveAttribute('aria-disabled', 'true')
    const invalid = vi.fn()
    field.addEventListener('invalid', invalid)
    fireEvent.click(spend)
    expect(invalid).not.toHaveBeenCalled()
    expect(screen.getByTestId('remaining-Cura pelas Mãos')).toHaveTextContent('Restam 5 de 5 PV')
  })

  it('sem violações do axe: as bolinhas, o poço com o campo e os títulos de cada origem', async () => {
    openStatus(PALADIN)
    expect(await axeViolations(screen.getByTestId('remaining-Cura pelas Mãos').closest('ul')!)).toEqual([])
    cleanup()
    resetPlay()
    openStatus(FIGHTER_INITIATE)
    const initiate = screen.getByRole('heading', { name: 'Iniciado em Magia (talento)' }).closest('section')!
    expect(await axeViolations(initiate.parentElement!)).toEqual([])
  })

  it('o leitor de tela ouve a contagem quando um uso é gasto (abrir a aba não anuncia)', () => {
    openStatus(COMPLETE_DRAFT)
    const regions = liveRegions()
    expect(regions.some(r => r.textContent?.includes('Fúria:'))).toBe(false)
    fireEvent.click(screen.getAllByRole('button', { name: 'Gastar: Fúria' })[0])
    expect(regions.some(r => r.textContent === 'Fúria: 1 de 2')).toBe(true)
  })

  it('a aba Magia não mostra mais os recursos', () => {
    openDraft(FIGHTER_INITIATE)
    render(<PlayScreen />)
    fireEvent.click(screen.getByRole('tab', { name: 'Magia' }))
    expect(screen.queryByRole('button', { name: 'Gastar: Curar Ferimentos' })).not.toBeInTheDocument()
    expect(screen.queryByText('Recursos')).not.toBeInTheDocument()
  })
})
