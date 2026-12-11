import { describe, it, expect, afterEach } from 'vitest'
import { render, cleanup, fireEvent, screen } from '@testing-library/react'
import { EquipmentStep } from '../EquipmentStep'
import { useCharacterStore } from '../../../stores/characterStore'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { getFocusGroupItems } from '@rpg/rules/systems/dnd5e/utils/equipmentUtils'

afterEach(() => cleanup())

// "(a) uma maça ou (b) um martelo de guerra (se for proficiente)" (Clérigo, p. 64; decisão do dono de
// 2026-12-10): a opção só vale com a proficiência, e a escolhida sem ela fica marcada, com o motivo,
// e trava a etapa, sem sumir.
function cleric(subclass: string | null, weapon: number): CharacterDraft {
  return {
    ...structuredClone(EMPTY_DRAFT),
    race: 'human',
    class: 'cleric',
    classChoices: { ...structuredClone(EMPTY_DRAFT.classChoices), skills: ['history', 'insight'], subclass },
    equipment: {
      method: 'standard',
      classResolutions: [
        { optionIndex: weapon, pickedIds: [] },
        { optionIndex: 0, pickedIds: [] },
        { optionIndex: 0, pickedIds: [] },
        { optionIndex: 0, pickedIds: [] },
        { optionIndex: 0, pickedIds: [getFocusGroupItems('holy')[0].id] },
      ],
      rolledGold: null,
      purchasedItems: [],
    },
  }
}

const REASON = 'Martelo de Guerra pede proficiência com armas marciais ou com essa arma ("se for proficiente", p. 64)'
const warhammer = () => screen.getAllByRole('button').find(b => b.textContent?.includes('Martelo de Guerra'))!
const weaponChoice = () => useCharacterStore.getState().draft.equipment.classResolutions[0]

describe('EquipmentStep — o martelo de guerra do clérigo', () => {
  it('o clérigo da Vida, escolhido o martelo sem a proficiência: a escolha fica, com o motivo, e a etapa trava', () => {
    useCharacterStore.setState({ draft: cleric('life-domain', 1) })
    const { container } = render(<EquipmentStep />)
    expect(weaponChoice()).toEqual({ optionIndex: 1, pickedIds: [] })
    expect(warhammer()).toHaveTextContent(`${REASON} — escolha outra opção`)
    expect(container.textContent).toContain(`Equipamento inicial: ${REASON}`)
    fireEvent.click(screen.getAllByRole('button').find(b => b.textContent?.includes('Maça'))!)
    expect(weaponChoice()).toEqual({ optionIndex: 0, pickedIds: [] })
    expect(warhammer()).toBeDisabled()
    expect(warhammer()).toHaveTextContent(`🔒 ${REASON}`)
  })

  it('o clérigo da Guerra tem a proficiência: o martelo fica disponível', () => {
    useCharacterStore.setState({ draft: cleric('war-domain', 0) })
    render(<EquipmentStep />)
    expect(warhammer()).toBeEnabled()
    expect(warhammer()).not.toHaveTextContent('pede proficiência')
  })
})
