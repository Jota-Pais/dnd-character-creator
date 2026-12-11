import { EMPTY_DRAFT, type CharacterDraft } from '../../types/character'
import { COMPLETE_DRAFT } from '../../../../test/fixtures'
import { getFocusGroupItems } from '../equipmentUtils'

/**
 * O clérigo com o equipamento inicial padrão resolvido, para os itens "se for proficiente" (p. 64):
 * a arma (0, a maça; 1, o martelo de guerra) e a armadura (0, a brunea; 1, a de couro; 2, a cota de
 * malha), com o domínio e a raça que dão a proficiência, ou não. As outras escolhas ficam com a
 * primeira opção: a besta leve com os virotes, o pacote de sacerdote e o símbolo sagrado.
 */
export function clericWithEquipment({
  race = 'human', subrace = null, subclass = null, weapon = 0, armor = 0,
}: { race?: string; subrace?: string | null; subclass?: string | null; weapon?: number; armor?: number } = {}): CharacterDraft {
  const holySymbol = getFocusGroupItems('holy')[0].id
  return {
    ...structuredClone(COMPLETE_DRAFT),
    race,
    subrace,
    raceChoices: {},
    class: 'cleric',
    level: 1,
    classChoices: { ...structuredClone(EMPTY_DRAFT.classChoices), skills: ['history', 'insight'], subclass },
    equipment: {
      method: 'standard',
      classResolutions: [
        { optionIndex: weapon, pickedIds: [] },
        { optionIndex: armor, pickedIds: [] },
        { optionIndex: 0, pickedIds: [] },
        { optionIndex: 0, pickedIds: [] },
        { optionIndex: 0, pickedIds: [holySymbol] },
      ],
      rolledGold: null,
      purchasedItems: [],
    },
  }
}

/**
 * O leque do teste de cobertura dos motivos: o clérigo sem domínio, com cada domínio que dá
 * proficiência e o anão, cada um com o martelo de guerra e a cota de malha escolhidos ou não, e com
 * o ouro inicial (que não usa o equipamento da classe).
 */
export function ifProficientDrafts(): CharacterDraft[] {
  const who: { race?: string; subrace?: string | null; subclass?: string | null }[] = [
    {}, { subclass: 'war-domain' }, { subclass: 'life-domain' }, { subclass: 'light-domain' },
    { race: 'dwarf', subrace: 'mountain-dwarf' },
  ]
  const out = who.flatMap(w => [
    clericWithEquipment({ ...w }),
    clericWithEquipment({ ...w, weapon: 1 }),
    clericWithEquipment({ ...w, armor: 2 }),
    clericWithEquipment({ ...w, weapon: 1, armor: 2 }),
  ])
  const wealth = clericWithEquipment({ weapon: 1, armor: 2 })
  wealth.equipment = { ...wealth.equipment, method: 'wealth', rolledGold: 120 }
  return [...out, wealth]
}
