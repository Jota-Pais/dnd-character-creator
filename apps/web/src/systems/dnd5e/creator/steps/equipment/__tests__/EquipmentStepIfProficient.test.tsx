import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { getFocusGroupItems } from '@rpg/rules/systems/dnd5e/utils/equipmentUtils'
import { getCreatorStepPending } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { useCharacterStore } from '../../../../stores/characterStore'
import { EquipmentStep } from '../EquipmentStep'

// "(a) uma maça ou (b) um martelo de guerra (se for proficiente)" (Clérigo, p. 64; decisão do dono de
// 2026-12-10): a opção só vale com a proficiência. A escolhida sem ela fica marcada, com o motivo, e a
// seção pede a troca, sem sumir; a outra fica travada, com o motivo à vista.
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

function open(draft: CharacterDraft) {
  useCharacterStore.setState({ view: 'wizard', currentId: null, currentStep: 'equipment', draft: structuredClone(draft) })
  return render(<EquipmentStep help={false} onContinue={vi.fn()} pending={getCreatorStepPending(draft, 'equipment')} />)
}

const weaponSection = () => screen.getByRole('button', { name: /^Escolha 1 de 5/ })
const weapons = () => screen.getByRole('radiogroup', { name: 'Escolha 1 de 5' })
/** A seção completa abre fechada, com o escolhido no botão: abre para ver as opções. */
async function openWeapons() {
  if (weaponSection().getAttribute('aria-expanded') === 'false') await userEvent.click(weaponSection())
}
const warhammer = () => within(weapons()).getByRole('radio', { name: /Martelo de Guerra/ })
const mace = () => within(weapons()).getByRole('radio', { name: /^Maça/ })
const weaponChoice = () => useCharacterStore.getState().draft.equipment.classResolutions[0]

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
})
afterEach(() => cleanup())

describe('a etapa Equipamento — o martelo de guerra do clérigo', () => {
  it('o clérigo da Vida, escolhido o martelo sem a proficiência: a escolha fica, com o motivo, e a seção pede a troca', async () => {
    open(cleric('life-domain', 1))
    expect(weaponChoice()).toEqual({ optionIndex: 1, pickedIds: [] })
    expect(warhammer()).toHaveAttribute('aria-checked', 'true')
    expect(warhammer()).toHaveAccessibleDescription(expect.stringContaining(`${REASON} — escolha outra opção`))
    expect(weaponSection()).toHaveAttribute('aria-expanded', 'true')
    expect(weaponSection()).toHaveAccessibleName(expect.stringMatching(/trocar$/))
    await userEvent.click(mace())
    expect(weaponChoice()).toEqual({ optionIndex: 0, pickedIds: [] })
  })

  it('sem a proficiência, o martelo não marcado fica travado, com o motivo à vista, e o toque não o escolhe', async () => {
    open(cleric('life-domain', 0))
    await openWeapons()
    expect(warhammer()).toHaveAttribute('aria-disabled', 'true')
    expect(warhammer()).toHaveAccessibleDescription(expect.stringContaining(REASON))
    expect(warhammer()).not.toHaveAccessibleDescription(expect.stringContaining('escolha outra opção'))
    await userEvent.click(warhammer())
    expect(weaponChoice()).toEqual({ optionIndex: 0, pickedIds: [] })
  })

  it('o clérigo da Guerra tem a proficiência: o martelo fica disponível', async () => {
    open(cleric('war-domain', 0))
    await openWeapons()
    expect(warhammer()).not.toHaveAttribute('aria-disabled')
    expect(warhammer()).not.toHaveAccessibleDescription(/pede proficiência/)
  })
})
