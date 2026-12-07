import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemEquipment } from '@rpg/rules/systems/ordem/types/equipment'
import {
  getFavoriteEquipmentReduction,
  getFavoriteWeaponReduction,
  getWorkToolBonus,
  hasClassPower,
} from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getEquipmentById, getInstanceLabel } from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { getOrigin } from '@rpg/rules/systems/ordem/utils/originUtils'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { getTrilha } from '@rpg/rules/systems/ordem/utils/trilhaUtils'
import type { PowerKey } from './equipmentPatches'
import { roman } from './equipmentText'

/** Um poder que marca o item no cartão da unidade, com o que ele faz e onde está marcado hoje. */
export interface UnitPowerView {
  value: PowerKey
  name: string
  line: string
  checked: boolean
  /** O aviso: marcar aqui tira de onde está, ou a marca que não vale mais. */
  reason?: string
}

const BACKPACK = 'utility-backpack'

/** O nome do poder que dá a Arma Favorita: a característica de NEX 10% do Aniquilador. */
function favoriteWeaponName(): string {
  return getTrilha('annihilator')?.features.find(feature => feature.nex === 10)?.name ?? 'A Favorita'
}

/** "Marcar aqui tira de X.", quando o poder já marca outro item. */
function movesFrom(other: string | null | undefined, here: string): string | undefined {
  return other && other !== here ? `Marcar aqui tira de ${other}.` : undefined
}

/**
 * Os poderes que escolhem um item (DESIGN.md: a escolha tem marcador): a Mochila de Utilidades
 * escolhe a unidade; A Favorita, as Ferramentas Favoritas e a Ferramenta de Trabalho escolhem o item,
 * e valem para toda unidade dele. Aparece o poder que a ficha tem e que vale para o item, ou o que
 * está marcado nele e deixou de valer, com o motivo.
 */
export function getUnitPowers(draft: OrdemCharacterDraft, uid: string, item: OrdemEquipment): UnitPowerView[] {
  const powers: UnitPowerView[] = []
  const isWeapon = item.type === 'weapon'
  const originPower = draft.origin ? getOrigin(draft.origin)?.power.name : undefined

  const backpack = getPower(BACKPACK)
  const backpackChecked = draft.utilityBackpackItem === uid
  const backpackValid = hasClassPower(draft, BACKPACK) && !isWeapon
  if (backpack && (backpackValid || backpackChecked)) {
    const elsewhere = draft.utilityBackpackItem && draft.equipmentChoices.includes(draft.utilityBackpackItem)
    powers.push({
      value: 'backpack',
      name: backpack.name,
      line: backpack.description,
      checked: backpackChecked,
      reason: backpackValid
        ? movesFrom(elsewhere ? getInstanceLabel(draft, draft.utilityBackpackItem as string) : null, getInstanceLabel(draft, uid))
        : 'Sem o poder, ou numa arma, a marca não muda nada.',
    })
  }

  const weaponReduction = getFavoriteWeaponReduction(draft)
  const favoriteWeapon = draft.favoriteWeapon === item.id
  if (isWeapon && (weaponReduction > 0 || favoriteWeapon)) {
    powers.push({
      value: 'favoriteWeapon',
      name: favoriteWeaponName(),
      line: weaponReduction > 0 ? `A categoria desta arma é reduzida em ${roman(weaponReduction)}.` : 'A categoria da arma favorita é reduzida.',
      checked: favoriteWeapon,
      reason: weaponReduction > 0 ? movesFrom(getEquipmentById(draft.favoriteWeapon ?? '')?.name, item.name) : 'Sem o poder, a marca não muda nada.',
    })
  }

  const equipmentReduction = getFavoriteEquipmentReduction(draft)
  const favoriteEquipment = draft.favoriteEquipment === item.id
  if (!isWeapon && (equipmentReduction > 0 || favoriteEquipment)) {
    powers.push({
      value: 'favoriteEquipment',
      name: equipmentReduction > 0 && originPower ? originPower : 'Ferramentas Favoritas',
      line: equipmentReduction > 0 ? `A categoria deste item é reduzida em ${roman(equipmentReduction)}.` : 'A categoria do item favorito é reduzida.',
      checked: favoriteEquipment,
      reason:
        equipmentReduction > 0 ? movesFrom(getEquipmentById(draft.favoriteEquipment ?? '')?.name, item.name) : 'Sem o poder, a marca não muda nada.',
    })
  }

  const workTool = getWorkToolBonus(draft)
  const workToolChecked = draft.workToolWeapon === item.id
  const workToolValid = workTool > 0 && isWeapon && item.proficiency !== 'heavy'
  if (isWeapon && (workToolValid || workToolChecked)) {
    powers.push({
      value: 'workTool',
      name: workTool > 0 && originPower ? originPower : 'Ferramenta de Trabalho',
      line: `+${Math.max(workTool, 1)} em testes de ataque, rolagens de dano e margem de ameaça com ela, e você sabe usá-la.`,
      checked: workToolChecked,
      reason: workToolValid
        ? movesFrom(getEquipmentById(draft.workToolWeapon ?? '')?.name, item.name)
        : workTool > 0
          ? 'Só vale para arma simples ou tática.'
          : 'Sem o poder, a marca não muda nada.',
    })
  }
  return powers
}
