import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemEquipment } from '@rpg/rules/systems/ordem/types/equipment'
import type { OrdemElement, ParanormalElement } from '@rpg/rules/systems/ordem/types/ritual'
import { getRitualCost, getWeaponSkillOverride, hasLaminaMaldita } from '@rpg/rules/systems/ordem/utils/characterUtils'
import {
  areOpposingElements,
  curseChoiceKey,
  getAppliedCurseElement,
  getCurse,
  getItemCurses,
} from '@rpg/rules/systems/ordem/utils/curseUtils'
import {
  getAccessorySkillOptions,
  getAccessorySkillSlots,
  getElementChoiceSlots,
  getEquipmentElementOptions,
  getKitSkillOptions,
  getKitSlots,
} from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { getWeaponSkillName } from '@rpg/rules/systems/ordem/utils/ordemWeaponUtils'
import { ELEMENT_NAMES, getAvailableRituals, getRitualById } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { getSkillKitName, getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'
import type { ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import {
  setAccessorySkill,
  setCurseChoice,
  setItemElement,
  setKitSkill,
  setWeaponSkill,
  type DraftPatch,
} from './equipmentPatches'
import { getKnownRituals } from './knownRituals'

export interface UnitChoiceOption {
  value: string
  name: string
  line?: string
  /** O elemento da opção: a tela o mostra com o ícone (`ElementLabel`). */
  element?: OrdemElement
  checked: boolean
  disabled?: boolean
  reason?: string
}

/** Uma escolha da unidade, numa seção que abre e fecha no cartão dela. */
export interface UnitChoiceView {
  /** A chave da pendência (`firstPending`) e do React. */
  key: string
  title: string
  summary?: string
  counter: ChoiceCounter
  needsChange: boolean
  layout: 'list' | 'picks'
  description?: string
  options: UnitChoiceOption[]
  patch: (draft: OrdemCharacterDraft, value: string) => DraftPatch
}

/**
 * Os elementos de cada maldição que pede um. Antielemento: "escolha o elemento ao receber o item, ou
 * role 1d4: 1) Conhecimento; 2) Energia; 3) Morte; 4) Sangue". Proteção Elemental: "resistência 10
 * contra um elemento", com o Medo, como no criador de antes. O motor não tem essa lista.
 */
const CURSE_ELEMENTS: Record<string, OrdemElement[]> = {
  antielemento: ['knowledge', 'energy', 'death', 'blood'],
  'protecao-elemental': ['knowledge', 'energy', 'death', 'blood', 'fear'],
}

const NONE = 'none'
const AUTO = 'auto'
const OCCULTISM = 'occultism'

/** O contador de uma escolha de um: a marcada que não vale pede "trocar". */
function single(chosen: string | null | undefined): ChoiceCounter {
  return { chosen: chosen ? 1 : 0, total: 1 }
}

/**
 * A opção escolhida que não está na lista (uma ficha de fora): fica marcada, com o motivo, e o
 * contador diz "trocar". Nada some em silêncio.
 */
function withStray(options: UnitChoiceOption[], chosen: string | null | undefined, name: string, reason: string): UnitChoiceOption[] {
  if (!chosen || options.some(option => option.value === chosen)) return options
  return [...options, { value: chosen, name, checked: true, reason }]
}

function accessoryChoices(draft: OrdemCharacterDraft, uid: string): UnitChoiceView[] {
  const allowed = getAccessorySkillOptions()
  return getAccessorySkillSlots(draft)
    .filter(slot => slot.uid === uid)
    .map(slot => {
      const options = withStray(
        allowed.map(id => ({ value: id, name: getSkillName(id), checked: slot.skillId === id })),
        slot.skillId,
        getSkillName(slot.skillId ?? ''),
        'Um acessório não beneficia Luta nem Pontaria.',
      )
      const stray = Boolean(slot.skillId && !allowed.includes(slot.skillId))
      return {
        key: `accessory:${uid}:${slot.index}`,
        title: slot.index === 0 ? `Perícia (+${slot.value})` : `Perícia da Função Adicional (+${slot.value})`,
        summary: slot.skillId ? getSkillName(slot.skillId) : undefined,
        counter: single(slot.skillId),
        needsChange: stray,
        layout: 'picks' as const,
        options,
        patch: (next: OrdemCharacterDraft, value: string) => setAccessorySkill(next, uid, slot.index, value),
      }
    })
}

function kitChoices(draft: OrdemCharacterDraft, uid: string): UnitChoiceView[] {
  const allowed = getKitSkillOptions()
  return getKitSlots(draft)
    .filter(slot => slot.uid === uid)
    .map(slot => ({
      key: `kit:${uid}`,
      title: slot.kind === 'kit' ? 'Perícia do kit' : 'Kit da modificação Instrumental',
      summary: slot.skillId ? getSkillKitName(slot.skillId) || getSkillName(slot.skillId) : undefined,
      counter: single(slot.skillId),
      needsChange: Boolean(slot.skillId && !allowed.includes(slot.skillId)),
      layout: 'picks' as const,
      options: withStray(
        allowed.map(id => ({ value: id, name: getSkillKitName(id), checked: slot.skillId === id })),
        slot.skillId,
        getSkillName(slot.skillId ?? ''),
        'Essa perícia não pede kit.',
      ),
      patch: (next: OrdemCharacterDraft, value: string) => setKitSkill(next, uid, value),
    }))
}

function elementChoices(draft: OrdemCharacterDraft, uid: string): UnitChoiceView[] {
  return getElementChoiceSlots(draft)
    .filter(slot => slot.uid === uid)
    .map(slot => ({
      key: `element:${uid}`,
      title: 'Elemento do item',
      summary: slot.element ? ELEMENT_NAMES[slot.element] : undefined,
      counter: single(slot.element),
      needsChange: false,
      layout: 'picks' as const,
      options: getEquipmentElementOptions().map(element => ({
        value: element,
        name: ELEMENT_NAMES[element],
        element,
        checked: slot.element === element,
      })),
      patch: (next: OrdemCharacterDraft, value: string) => setItemElement(next, uid, value as ParanormalElement),
    }))
}

/** O elemento de Proteção Elemental vira o da maldição: o que se opõe a outra maldição do item fica de fora (p. 144). */
function opposingReason(draft: OrdemCharacterDraft, uid: string, curseId: string, element: OrdemElement): string | undefined {
  const curse = getCurse(curseId)
  if (curse?.element !== 'varies') return undefined
  for (const otherId of getItemCurses(draft, uid)) {
    const other = otherId === curseId ? undefined : getCurse(otherId)
    const otherElement = other ? getAppliedCurseElement(other, uid, draft.equipmentCurseChoices) : null
    if (other && areOpposingElements(element, otherElement)) {
      return `Oposto a ${ELEMENT_NAMES[otherElement as OrdemElement]}, da maldição ${other.name} (p. 144).`
    }
  }
  return undefined
}

function curseChoices(draft: OrdemCharacterDraft, uid: string): UnitChoiceView[] {
  const views: UnitChoiceView[] = []
  for (const curseId of getItemCurses(draft, uid)) {
    const curse = getCurse(curseId)
    if (!curse?.choice) continue
    const chosen = draft.equipmentCurseChoices[curseChoiceKey(uid, curse.id)]
    const patch = (next: OrdemCharacterDraft, value: string) => setCurseChoice(next, uid, curse.id, value)
    if (curse.choice === 'element') {
      const elements: OrdemElement[] = CURSE_ELEMENTS[curse.id] ?? getEquipmentElementOptions()
      const options = elements.map(element => {
        const reason = opposingReason(draft, uid, curse.id, element)
        return { value: element, name: ELEMENT_NAMES[element], element, checked: chosen === element, disabled: Boolean(reason) && chosen !== element, reason }
      })
      views.push({
        key: `curseChoice:${uid}:${curse.id}`,
        title: `Elemento da maldição ${curse.name}`,
        summary: chosen ? ELEMENT_NAMES[chosen as OrdemElement] : undefined,
        counter: single(chosen),
        needsChange: options.some(option => option.checked && option.reason),
        layout: 'picks',
        options: withStray(options, chosen, chosen ?? '', 'Elemento desconhecido.'),
        patch,
      })
    } else {
      const options = getAvailableRituals(1).map(ritual => ({ value: ritual.id, name: ritual.name, checked: chosen === ritual.id }))
      views.push({
        key: `curseChoice:${uid}:${curse.id}`,
        title: `Ritual da maldição ${curse.name}`,
        summary: chosen ? (getRitualById(chosen)?.name ?? chosen) : undefined,
        counter: single(chosen),
        needsChange: Boolean(chosen && !options.some(option => option.value === chosen)),
        layout: 'picks',
        description: 'Um ritual de 1º círculo.',
        options: withStray(options, chosen, chosen ?? '', 'Não é um ritual de 1º círculo.'),
        patch,
      })
    }
  }
  return views
}

/** O ritual guardado na arma Ritualística: opcional, entre os rituais que você conhece. */
function storedRitualChoice(draft: OrdemCharacterDraft, uid: string): UnitChoiceView[] {
  if (!getItemCurses(draft, uid).includes('ritualistica')) return []
  const stored = draft.equipmentCurseChoices[curseChoiceKey(uid, 'ritualistica')] ?? null
  const known = getKnownRituals(draft)
  const options: UnitChoiceOption[] = [
    { value: NONE, name: 'Nenhum', checked: !stored },
    ...known.map(ritual => ({
      value: ritual.id,
      name: ritual.name,
      line: `${ritual.circle}º círculo · ${getRitualCost(draft, ritual).cost} PE`,
      checked: stored === ritual.id,
    })),
  ]
  const strayName = stored ? (getRitualById(stored)?.name ?? stored) : ''
  return [
    {
      key: `stored:${uid}`,
      title: 'Ritual armazenado (Ritualística)',
      summary: stored ? strayName : 'Nenhum',
      counter: { chosen: 1, total: 1 },
      needsChange: Boolean(stored && !known.some(ritual => ritual.id === stored)),
      layout: 'list',
      description:
        known.length > 0
          ? 'Opcional. Um ritual que você conhece, que tenha como alvo um ser ou que afete uma área.'
          : 'Opcional. Você ainda não conhece ritual para guardar na arma.',
      options: withStray(options, stored, strayName, 'Você não conhece este ritual.'),
      // O "Nenhum" tira o ritual guardado.
      patch: (next: OrdemCharacterDraft, value: string) => setCurseChoice(next, uid, 'ritualistica', value === NONE ? null : value),
    },
  ]
}

/** A perícia de ataque da arma: a da arma ou, com a Lâmina Maldita, Ocultismo. */
function weaponSkillChoice(draft: OrdemCharacterDraft, uid: string, item: OrdemEquipment): UnitChoiceView[] {
  if (item.type !== 'weapon') return []
  const chosen = draft.weaponSkillChoices[uid] === OCCULTISM
  const lamina = hasLaminaMaldita(draft)
  if (!lamina && !chosen) return []
  const skill = getWeaponSkillName(item)
  const valid = getWeaponSkillOverride(draft, uid) === OCCULTISM
  return [
    {
      key: `weaponSkill:${uid}`,
      title: 'Perícia de ataque',
      summary: chosen ? 'Ocultismo' : skill,
      counter: { chosen: 1, total: 1 },
      needsChange: chosen && !valid,
      layout: 'list',
      options: [
        { value: AUTO, name: skill, line: 'A da arma: Luta corpo a corpo, Pontaria à distância.', checked: !chosen },
        {
          value: OCCULTISM,
          name: 'Ocultismo',
          line: 'Lâmina Maldita: só com a arma amaldiçoada pelo ritual Amaldiçoar Arma. A ficha mostra as duas linhas.',
          checked: chosen,
          reason: chosen && !valid ? `Sem a Lâmina Maldita, o ataque é de ${skill}.` : undefined,
        },
      ],
      patch: (next: OrdemCharacterDraft, value: string) => setWeaponSkill(next, uid, value === OCCULTISM ? OCCULTISM : AUTO),
    },
  ]
}

/**
 * As escolhas da unidade, na ordem do cartão: o elemento do item, a perícia do acessório, o kit, o
 * que as maldições pedem e, na arma, o ritual armazenado e a perícia de ataque.
 */
export function getUnitChoices(draft: OrdemCharacterDraft, uid: string, item: OrdemEquipment): UnitChoiceView[] {
  return [
    ...elementChoices(draft, uid),
    ...accessoryChoices(draft, uid),
    ...kitChoices(draft, uid),
    ...curseChoices(draft, uid),
    ...storedRitualChoice(draft, uid),
    ...weaponSkillChoice(draft, uid, item),
  ]
}
