import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { PlayScreen } from '../../PlayScreen'
import { usePlayStore } from '../../../stores/playStore'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { activateToggle, addCondition } from '@rpg/rules/systems/dnd5e/utils/playState'
import { getFinalAbilityScores } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { formatArmorClassBreakdown } from '@rpg/rules/systems/dnd5e/utils/armorClassUtils'
import { getSheetArmorClass } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { axeViolations } from '../../../../../test/axe'
import { openDraft, openKrusk, openPlayTab, resetPlay } from '../../__tests__/openPlay'

beforeEach(resetPlay)
afterEach(() => cleanup())

/** As parcelas da conta, na ordem, com o total no fim. */
const itemLabels = () => within(screen.getByTestId('source-items')).getAllByRole('term').map(dt => dt.textContent)

describe('"De onde vem" dos números que não se rolam', () => {
  it('a CA dos vitais abre a conta de getSheetArmorClass', () => {
    openKrusk()
    render(<PlayScreen />)
    const ac = getSheetArmorClass(COMPLETE_DRAFT, getFinalAbilityScores(COMPLETE_DRAFT))
    fireEvent.click(screen.getByRole('button', { name: `Classe de Armadura ${ac.value}: de onde vem` }))
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Classe de Armadura')
    expect(screen.getByTestId('source-value')).toHaveTextContent(String(ac.value))
    expect(screen.getByRole('heading', { name: 'De onde vem' })).toBeInTheDocument()
    expect(itemLabels()).toEqual([...ac.components.map(c => c.label), 'Total'])
    expect(screen.getByText(formatArmorClassBreakdown(ac))).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('com o Escudo da Fé ligado, a CA dos vitais sobe 2 e o "de onde vem" mostra a magia', () => {
    openKrusk()
    const ac = getSheetArmorClass(COMPLETE_DRAFT, getFinalAbilityScores(COMPLETE_DRAFT))
    usePlayStore.getState().run((st, sh) => activateToggle(st, sh, 'spell:shield-of-faith', { now: 1 }))
    render(<PlayScreen />)
    fireEvent.click(screen.getByRole('button', { name: `Classe de Armadura ${ac.value + 2}, era ${ac.value}: de onde vem` }))
    expect(itemLabels()).toEqual([...ac.components.map(c => c.label), 'Escudo da Fé', 'Total'])
    expect(screen.getByText(`${formatArmorClassBreakdown(ac)} + 2 (Escudo da Fé)`)).toBeInTheDocument()
  })

  it('a Percepção passiva mostra o −5 da desvantagem em vigor', () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'poisoned'))
    render(<PlayScreen />)
    openPlayTab('Testes')
    // Percepção com proficiência: 10 + 0 + 2 = 12; envenenado, −5.
    fireEvent.click(screen.getByRole('button', { name: 'Percepção passiva 7' }))
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Percepção passiva')
    expect(screen.getByTestId('source-value')).toHaveTextContent('7')
    const labels = itemLabels()
    expect(labels[0]).toBe('Base')
    expect(labels).toContain('Desvantagem (Envenenado)')
  })

  it('a CD de magia abre 8 + proficiência + atributo', () => {
    const wizard: CharacterDraft = {
      ...structuredClone(COMPLETE_DRAFT),
      race: 'human',
      class: 'wizard',
      level: 1,
      abilityScores: { STR: 8, DEX: 14, CON: 14, INT: 15, WIS: 10, CHA: 10 },
      classChoices: structuredClone(EMPTY_DRAFT.classChoices),
    }
    openDraft(wizard)
    render(<PlayScreen />)
    openPlayTab('Testes')
    // Humano: INT 16 (+3); proficiência +2.
    fireEvent.click(screen.getByRole('button', { name: 'CD de magia Mago 13' }))
    expect(screen.getByRole('dialog')).toHaveAccessibleName('CD de magia — Mago')
    expect(screen.getByTestId('source-value')).toHaveTextContent('13')
    expect(itemLabels()).toEqual(['Base', 'Proficiência', 'Inteligência', 'Total'])
  })

  it('sem violações do axe', async () => {
    openKrusk()
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'poisoned'))
    render(<PlayScreen />)
    openPlayTab('Testes')
    fireEvent.click(screen.getByRole('button', { name: 'Percepção passiva 7' }))
    expect(await axeViolations(screen.getByRole('dialog'))).toEqual([])
  })
})
