import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { ParanormalElement } from '@rpg/rules/systems/ordem/types/ritual'
import { curseChoiceKey } from '@rpg/rules/systems/ordem/utils/curseUtils'
import { instanceItemId, newInstanceUid } from '@rpg/rules/systems/ordem/utils/equipmentUtils'

/** O que uma mudança da etapa grava no draft (pelo `updateDraft` da store). */
export type DraftPatch = Partial<OrdemCharacterDraft>

/** O poder que marca um item da ficha: a escolha mora no draft, e não na unidade. */
export type PowerKey = 'backpack' | 'favoriteWeapon' | 'favoriteEquipment' | 'workTool'

/** A segunda aplicação do Aprimorado, para a Função Adicional (p. 64): o valor da opção na folha. */
export const SECOND_APRIMORADO = 'aprimorado#2'

/** Um mapa sem a chave (o objeto novo, para o zustand ver a troca). */
function without<T>(map: Record<string, T>, key: string): Record<string, T> {
  if (!(key in map)) return map
  const next = { ...map }
  delete next[key]
  return next
}

/** Um mapa com a chave, ou sem ela quando o valor é vazio (`null` ou a lista vazia). */
function withValue<T>(map: Record<string, T>, key: string, value: T | null): Record<string, T> {
  if (value === null || (Array.isArray(value) && value.length === 0)) return without(map, key)
  return { ...map, [key]: value }
}

/**
 * O draft sem nada que a unidade guarda: as modificações, as maldições e as escolhas delas, a perícia
 * do acessório, o kit, o elemento, a perícia de ataque e a Mochila de Utilidades. Os poderes que
 * marcam o ITEM (A Favorita, Ferramentas Favoritas, Ferramenta de Trabalho) ficam: valem para toda
 * unidade do item, e até antes de ela existir.
 */
function withoutUnitData(draft: OrdemCharacterDraft, uid: string): DraftPatch {
  const prefix = `${uid}:`
  const curseChoices = Object.fromEntries(Object.entries(draft.equipmentCurseChoices).filter(([key]) => !key.startsWith(prefix)))
  return {
    equipmentModifications: without(draft.equipmentModifications, uid),
    equipmentCurses: without(draft.equipmentCurses, uid),
    equipmentCurseChoices: curseChoices,
    accessorySkillChoices: without(draft.accessorySkillChoices, uid),
    kitSkillChoices: without(draft.kitSkillChoices, uid),
    equipmentElementChoices: without(draft.equipmentElementChoices, uid),
    weaponSkillChoices: without(draft.weaponSkillChoices, uid),
    utilityBackpackItem: draft.utilityBackpackItem === uid ? null : draft.utilityBackpackItem,
  }
}

/**
 * Uma unidade nova do item. A unidade chega limpa: o que uma unidade de mesmo nome deixou (uma ficha
 * de fora) não passa para ela. Com `favorite`, o item vira o favorito do poder (o "Adicionar como"
 * do catálogo, para o item que só cabe na patente com a redução).
 */
export function addUnit(
  draft: OrdemCharacterDraft,
  itemId: string,
  favorite?: 'favoriteWeapon' | 'favoriteEquipment',
): { patch: DraftPatch; uid: string } {
  const uid = newInstanceUid(draft.equipmentChoices, itemId)
  const patch: DraftPatch = { ...withoutUnitData(draft, uid), equipmentChoices: [...draft.equipmentChoices, uid] }
  if (favorite) patch[favorite] = itemId
  return { patch, uid }
}

/** Tira a unidade e tudo o que ela guardava. */
export function removeUnit(draft: OrdemCharacterDraft, uid: string): DraftPatch {
  return { ...withoutUnitData(draft, uid), equipmentChoices: draft.equipmentChoices.filter(choice => choice !== uid) }
}

/**
 * Marca ou desmarca uma modificação. Desmarcar o Aprimorado tira as duas aplicações; a segunda
 * (`SECOND_APRIMORADO`) entra e sai sozinha.
 */
export function toggleModification(draft: OrdemCharacterDraft, uid: string, value: string): DraftPatch {
  const applied = draft.equipmentModifications[uid] ?? []
  let next: string[]
  if (value === SECOND_APRIMORADO) {
    const count = applied.filter(id => id === 'aprimorado').length
    next = count >= 2 ? removeOne(applied, 'aprimorado') : [...applied, 'aprimorado']
  } else {
    next = applied.includes(value) ? applied.filter(id => id !== value) : [...applied, value]
  }
  return { equipmentModifications: withValue(draft.equipmentModifications, uid, next) }
}

function removeOne(list: string[], id: string): string[] {
  const index = list.lastIndexOf(id)
  return index === -1 ? list : [...list.slice(0, index), ...list.slice(index + 1)]
}

/**
 * Marca ou desmarca uma maldição. A escolha dela (o elemento, o ritual) fica guardada: marcar de
 * novo a traz de volta, e a ficha só lê a escolha da maldição que está no item.
 */
export function toggleCurse(draft: OrdemCharacterDraft, uid: string, curseId: string): DraftPatch {
  const applied = draft.equipmentCurses[uid] ?? []
  const next = applied.includes(curseId) ? applied.filter(id => id !== curseId) : [...applied, curseId]
  return { equipmentCurses: withValue(draft.equipmentCurses, uid, next) }
}

/** A escolha de uma maldição (o elemento, o ritual de 1º círculo, o ritual armazenado); `null` tira. */
export function setCurseChoice(draft: OrdemCharacterDraft, uid: string, curseId: string, value: string | null): DraftPatch {
  return { equipmentCurseChoices: withValue(draft.equipmentCurseChoices, curseChoiceKey(uid, curseId), value) }
}

/**
 * A perícia de um espaço do acessório: 0, a do item; 1, a da Função Adicional. `null` desmarca: o
 * espaço fica vazio (a posição do outro se mantém), e sem nenhum a unidade sai do mapa.
 */
export function setAccessorySkill(draft: OrdemCharacterDraft, uid: string, index: number, skillId: string | null): DraftPatch {
  const chosen = [...(draft.accessorySkillChoices[uid] ?? [])]
  while (chosen.length <= index) chosen.push('')
  chosen[index] = skillId ?? ''
  while (chosen.length > 0 && !chosen[chosen.length - 1]) chosen.pop()
  return { accessorySkillChoices: withValue(draft.accessorySkillChoices, uid, chosen) }
}

/** A perícia do kit (ou o kit da Instrumental); `null` desmarca. */
export function setKitSkill(draft: OrdemCharacterDraft, uid: string, skillId: string | null): DraftPatch {
  return { kitSkillChoices: withValue(draft.kitSkillChoices, uid, skillId) }
}

/** O elemento do item "(Elemento)"; `null` desmarca. */
export function setItemElement(draft: OrdemCharacterDraft, uid: string, element: ParanormalElement | null): DraftPatch {
  return { equipmentElementChoices: withValue(draft.equipmentElementChoices, uid, element) }
}

/** A perícia de ataque da arma: a automática (Luta ou Pontaria) ou Ocultismo, pela Lâmina Maldita. */
export function setWeaponSkill(draft: OrdemCharacterDraft, uid: string, value: 'auto' | 'occultism'): DraftPatch {
  return { weaponSkillChoices: withValue(draft.weaponSkillChoices, uid, value === 'auto' ? null : value) }
}

/**
 * Marca ou desmarca o poder na unidade. A Mochila de Utilidades escolhe a unidade; os outros, o item
 * (toda unidade dele). Cada poder escolhe um só: marcar aqui tira de onde estava.
 */
export function togglePower(draft: OrdemCharacterDraft, uid: string, power: PowerKey): DraftPatch {
  const itemId = instanceItemId(uid)
  switch (power) {
    case 'backpack':
      return { utilityBackpackItem: draft.utilityBackpackItem === uid ? null : uid }
    case 'favoriteWeapon':
      return { favoriteWeapon: draft.favoriteWeapon === itemId ? null : itemId }
    case 'favoriteEquipment':
      return { favoriteEquipment: draft.favoriteEquipment === itemId ? null : itemId }
    case 'workTool':
      return { workToolWeapon: draft.workToolWeapon === itemId ? null : itemId }
  }
}
