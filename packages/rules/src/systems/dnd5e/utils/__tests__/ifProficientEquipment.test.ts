import { describe, it, expect } from 'vitest'
import type { CharacterDraft } from '../../types/character'
import { CLASSES, getClass } from '../classUtils'
import { getEquipmentOptionAvailability, getUnavailableEquipmentChoices } from '../proficiencyUtils'
import { isStepComplete, sanitizeImportedDraft } from '../draftValidation'
import { getStepPendingReasons } from '../pendingReasons'
import { clericWithEquipment } from './equipmentCases'

// "(a) uma maça ou (b) um martelo de guerra (se for proficiente)"; "(a) brunea, (b) armadura de couro
// ou (c) cota de malha (se for proficiente)" (Clérigo, p. 64, linhas 5234-5237). Decisão do dono de
// 2026-12-10: a opção só vale para quem tem a proficiência, que é a do motor de proficiências.
const WARHAMMER = 'Martelo de Guerra pede proficiência com armas marciais ou com essa arma ("se for proficiente", p. 64)'
const CHAIN_MAIL = 'Cota de Malha pede proficiência com armaduras pesadas ("se for proficiente", p. 64)'

/** A disponibilidade de cada opção das duas primeiras escolhas do clérigo: a arma e a armadura. */
const clericOptions = (draft: CharacterDraft) =>
  getClass('cleric')!.startingEquipment.choices.slice(0, 2).map(choice =>
    choice.options.map(option => getEquipmentOptionAvailability(draft, option)))

/** Se o martelo de guerra e a cota de malha (a última opção de cada escolha) estão disponíveis. */
const lastOptions = (draft: CharacterDraft) => clericOptions(draft).map(options => options.at(-1)?.available)

describe('o equipamento "se for proficiente" do clérigo (p. 64)', () => {
  it('nos dados, só o martelo de guerra e a cota de malha do clérigo têm a condição', () => {
    const marked = CLASSES.flatMap(cls => cls.startingEquipment.choices.flatMap(choice => choice.options.flat().flatMap(item =>
      item.kind === 'specific' && item.ifProficient ? [`${cls.id}:${item.id}:p. ${item.ifProficient.page}`] : [])))
    expect(marked).toEqual(['cleric:warhammer:p. 64', 'cleric:chain-mail:p. 64'])
  })

  it('sem a proficiência, o martelo e a cota ficam indisponíveis, com o motivo; as outras opções, não', () => {
    expect(clericOptions(clericWithEquipment())).toEqual([
      [{ available: true }, { available: false, reason: WARHAMMER }],
      [{ available: true }, { available: true }, { available: false, reason: CHAIN_MAIL }],
    ])
  })

  // Proficiência Adicional: Guerra (p. 68) e Tempestade (p. 70), "em armas marciais e (em) armaduras
  // pesadas"; Natureza (p. 69) e Vida (p. 70), "com armaduras pesadas".
  it('o domínio dá a proficiência: Guerra e Tempestade, os dois; Vida e Natureza, a cota; a Luz, nenhum', () => {
    expect(lastOptions(clericWithEquipment({ subclass: 'war-domain' }))).toEqual([true, true])
    expect(lastOptions(clericWithEquipment({ subclass: 'tempest-domain' }))).toEqual([true, true])
    expect(lastOptions(clericWithEquipment({ subclass: 'life-domain' }))).toEqual([false, true])
    expect(lastOptions(clericWithEquipment({ subclass: 'nature-domain' }))).toEqual([false, true])
    expect(lastOptions(clericWithEquipment({ subclass: 'light-domain' }))).toEqual([false, false])
  })

  // Treinamento Anão em Combate: martelos de guerra (p. 20); o anão da montanha tem armaduras leves e
  // médias, não as pesadas.
  it('o anão tem o martelo de guerra pela raça, e não a cota', () => {
    expect(lastOptions(clericWithEquipment({ race: 'dwarf', subrace: 'mountain-dwarf' }))).toEqual([true, false])
  })

  it('a escolha feita sem a proficiência fica e trava a etapa Equipamento, com o motivo; outra opção destrava', () => {
    const chosen = clericWithEquipment({ subclass: 'life-domain', weapon: 1, armor: 2 })
    expect(getUnavailableEquipmentChoices(chosen)).toEqual([{ choiceIndex: 0, reason: WARHAMMER }])
    expect(isStepComplete(chosen, 'equipment')).toBe(false)
    expect(getStepPendingReasons(chosen, 'equipment')).toEqual([`Equipamento inicial: ${WARHAMMER} — escolha outra opção`])
    // Nada apaga a escolha, nem a leitura do arquivo.
    expect(sanitizeImportedDraft(structuredClone(chosen))?.equipment.classResolutions[0]).toEqual({ optionIndex: 1, pickedIds: [] })
    const mace = clericWithEquipment({ subclass: 'life-domain', weapon: 0, armor: 2 })
    expect(getUnavailableEquipmentChoices(mace)).toEqual([])
    expect(isStepComplete(mace, 'equipment')).toBe(true)
    expect(getStepPendingReasons(mace, 'equipment')).toEqual([])
  })

  it('com o ouro inicial, o equipamento da classe não vale, e nada trava', () => {
    const wealth = clericWithEquipment({ weapon: 1, armor: 2 })
    wealth.equipment = { ...wealth.equipment, method: 'wealth', rolledGold: 120 }
    expect(getUnavailableEquipmentChoices(wealth)).toEqual([])
    expect(isStepComplete(wealth, 'equipment')).toBe(true)
  })
})
