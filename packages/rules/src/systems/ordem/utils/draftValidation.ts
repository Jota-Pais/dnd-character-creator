import type { OrdemCharacterDraft, ParanormalPowerChoice, WizardStep } from '../types/character'
import { EMPTY_DRAFT, WIZARD_STEPS } from '../types/character'
import {
  areLearnRitualSlotsComplete,
  areParanormalChoicesComplete,
  isParanormalElement,
  isParanormalSourceKey,
} from './paranormalPowerUtils'
import { isValidAttributes } from './attributeUtils'
import { getOrigin } from './originUtils'
import { getOrdemClass } from './classUtils'
import {
  getRequiredFreeSkillCount,
  getRequiredPowerSlots,
  getRequiredAttributeIncreaseSlots,
  getRequiredSkillGradeSlots,
  getSkillGradeCount,
  getSkillGradeSteps,
  getInvalidAttributeIncreases,
  isVersatilityTrilhaValid,
  arePowerParamsComplete,
  areClassPowerChoicesValid,
  getMismatchedPowerElements,
  getInvalidClassSkillPicks,
  getInvalidOriginSkillPicks,
  isTrilhaChoiceValid,
  areBonusRitualSlotsComplete,
  getTrilhaRitualElementIssues,
  getInvalidFavoriteRitual,
  isExpertChoiceComplete,
} from './characterUtils'
import { hasTrilha, hasVersatility } from './progressionUtils'
import { isRitualStepComplete } from './ritualUtils'
import { isEquipmentStepComplete } from './equipmentUtils'
import { isValidPatente } from './patenteUtils'

function countFilled(arr: (string | null)[], required: number): boolean {
  return arr.slice(0, required).filter(Boolean).length === required
}

export function isStepComplete(draft: OrdemCharacterDraft, step: WizardStep): boolean {
  switch (step) {
    case 'name':
      return draft.name.trim().length > 0

    case 'attributes':
      return isValidAttributes(draft.attributes)

    case 'origin': {
      if (!draft.origin) return false
      const origin = getOrigin(draft.origin)
      if (!origin) return false
      // Amnésico não tem perícias fixas — o jogador precisa escolher 2 no lugar do mestre.
      if (origin.skillProficiencies.length === 0) {
        // E as duas valem: nem a desconhecida, nem a mesma duas vezes (M8 da sexta auditoria).
        return draft.originGmSkillChoices.length === 2 && getInvalidOriginSkillPicks(draft).length === 0
      }
      return true
    }

    case 'class':
      return draft.class !== null

    case 'skills': {
      if (!draft.class) return false
      const cls = getOrdemClass(draft.class)
      if (!cls) return false
      const groupsFilled = draft.classChoiceGroupPicks.length === cls.skills.choiceGroups.length
        && draft.classChoiceGroupPicks.every(pick => Boolean(pick))
      const freeCount = getRequiredFreeSkillCount(draft, cls)
      if (!groupsFilled || draft.classFreeSkillChoices.length !== freeCount) return false
      // A perícia que repete outra fonte, a de fora do grupo e a desconhecida (p. 22).
      if (getInvalidClassSkillPicks(draft, cls).length > 0) return false
      // Perito (Especialista): 2 perícias treinadas, exceto Luta e Pontaria.
      return isExpertChoiceComplete(draft)
    }

    case 'progression': {
      if (!draft.class) return false
      const cls = getOrdemClass(draft.class)
      if (!cls) return false

      if (hasTrilha(draft.nex) && (!draft.trilha || !isTrilhaChoiceValid(draft, cls, draft.trilha))) return false

      const requiredPowers = getRequiredPowerSlots(draft.nex)
      if (!countFilled(draft.powerChoices, requiredPowers)) return false
      if (!areClassPowerChoicesValid(draft, cls)) return false

      const requiredAttrIncreases = getRequiredAttributeIncreaseSlots(draft.nex)
      if (!countFilled(draft.attributeIncreaseChoices, requiredAttrIncreases)) return false
      // O aumento que passaria de 5 e o que não é atributo (p. 26).
      if (getInvalidAttributeIncreases(draft).length > 0) return false

      const requiredGradeSlots = getRequiredSkillGradeSlots(draft.nex)
      const gradeSlotsFilled = draft.skillGradeChoices.slice(0, requiredGradeSlots)
        .filter(slot => Array.isArray(slot) && slot.length === getSkillGradeCount(draft, cls)).length
      if (gradeSlotsFilled !== requiredGradeSlots) return false
      // Cada perícia do Grau de Treinamento e do Treinamento em Perícia sobe um grau: nem a
      // destreinada no grau, nem a já expert, nem a treinada num Treinamento antes do NEX 35% (p. 26).
      if (getSkillGradeSteps(draft).some(step => step.invalid.length > 0)) return false

      if (hasVersatility(draft.nex) && !draft.versatilityChoice) return false
      if (hasVersatility(draft.nex) && draft.versatilityChoice?.kind === 'trilha'
        && !isVersatilityTrilhaValid(draft, cls, draft.versatilityChoice.trilhaId)) return false

      // Poderes com escolha embutida (Treinamento em Perícia, Especialista/Mestre em Elemento)
      // precisam dos parâmetros preenchidos (F27).
      if (!arePowerParamsComplete(draft)) return false
      // O Mestre em Elemento no elemento do Especialista em Elemento (p. 34).
      if (getMismatchedPowerElements(draft).length > 0) return false

      return true
    }

    case 'paranormal':
      // Toda fonte ativa de transcender com escolha completa e válida; elemento de afinidade
      // escolhido a partir de NEX 50% (ver areParanormalChoicesComplete).
      return areParanormalChoicesComplete(draft)

    case 'rituals': {
      // Os rituais do poder Aprender Ritual são escolhidos aqui (qualquer classe pode ter o poder).
      if (!areLearnRitualSlotsComplete(draft)) return false
      // Slots bônus de trilha (Saber Ampliado / Grimório Ritualístico, do Graduado).
      if (!areBonusRitualSlotsComplete(draft)) return false
      // O elemento do ritual que a trilha ensina, da lista dele (Amaldiçoar Arma da Lâmina Maldita, M18).
      if (getTrilhaRitualElementIssues(draft).length > 0) return false
      // O Ritual Predileto é um ritual que a ficha conhece (p. 34, M17).
      if (getInvalidFavoriteRitual(draft)) return false
      if (draft.class !== 'occultist') return true
      return isRitualStepComplete(draft.nex, draft.class, draft.ritualChoices, draft.ritualElementChoices)
    }

    case 'equipment':
      return isEquipmentStepComplete(draft)

    case 'review':
      return WIZARD_STEPS.filter(s => s !== 'review').every(s => isStepComplete(draft, s))

    default:
      return false
  }
}

/** Valida estruturalmente um JSON importado; devolve null se não parecer uma ficha de Ordem Paranormal. */
export function sanitizeImportedDraft(parsed: unknown): OrdemCharacterDraft | null {
  if (!parsed || typeof parsed !== 'object') return null
  const p = parsed as Partial<OrdemCharacterDraft>
  if (typeof p.name !== 'string') return null
  if (!p.attributes || typeof p.attributes !== 'object') return null

  return {
    ...EMPTY_DRAFT,
    name: p.name,
    nex: typeof p.nex === 'number' ? p.nex : EMPTY_DRAFT.nex,
    attributes: { ...EMPTY_DRAFT.attributes, ...p.attributes },
    origin: typeof p.origin === 'string' ? p.origin : null,
    originGmSkillChoices: Array.isArray(p.originGmSkillChoices) ? p.originGmSkillChoices : [],
    class: p.class === 'combatant' || p.class === 'specialist' || p.class === 'occultist' ? p.class : null,
    classChoiceGroupPicks: Array.isArray(p.classChoiceGroupPicks) ? p.classChoiceGroupPicks : [],
    classFreeSkillChoices: Array.isArray(p.classFreeSkillChoices) ? p.classFreeSkillChoices : [],
    expertSkillChoices: Array.isArray(p.expertSkillChoices) ? p.expertSkillChoices : [],
    trilha: typeof p.trilha === 'string' ? p.trilha : null,
    powerChoices: Array.isArray(p.powerChoices) ? p.powerChoices : [],
    // Cada aumento é um texto ou nada: o texto que não é atributo fica, e a etapa pede a troca.
    attributeIncreaseChoices: Array.isArray(p.attributeIncreaseChoices)
      ? (p.attributeIncreaseChoices as unknown[]).map(value => (typeof value === 'string' ? value : null) as OrdemCharacterDraft['attributeIncreaseChoices'][number])
      : [],
    skillGradeChoices: Array.isArray(p.skillGradeChoices) ? p.skillGradeChoices : [],
    versatilityChoice: p.versatilityChoice ?? null,
    ritualChoices: Array.isArray(p.ritualChoices) ? p.ritualChoices : [],
    ritualElementChoices: p.ritualElementChoices && typeof p.ritualElementChoices === 'object' && !Array.isArray(p.ritualElementChoices)
      ? p.ritualElementChoices
      : {},
    bonusRitualChoices: p.bonusRitualChoices && typeof p.bonusRitualChoices === 'object' && !Array.isArray(p.bonusRitualChoices)
      ? p.bonusRitualChoices
      : {},
    patente: isValidPatente(p.patente) ? p.patente : 'recruta',
    equipmentChoices: Array.isArray(p.equipmentChoices) ? p.equipmentChoices : [],
    equipmentModifications: p.equipmentModifications && typeof p.equipmentModifications === 'object' && !Array.isArray(p.equipmentModifications)
      ? p.equipmentModifications
      : {},
    equipmentCurses: p.equipmentCurses && typeof p.equipmentCurses === 'object' && !Array.isArray(p.equipmentCurses)
      ? p.equipmentCurses
      : {},
    equipmentCurseChoices: p.equipmentCurseChoices && typeof p.equipmentCurseChoices === 'object' && !Array.isArray(p.equipmentCurseChoices)
      ? p.equipmentCurseChoices
      : {},
    accessorySkillChoices: p.accessorySkillChoices && typeof p.accessorySkillChoices === 'object' && !Array.isArray(p.accessorySkillChoices)
      ? p.accessorySkillChoices
      : {},
    kitSkillChoices: p.kitSkillChoices && typeof p.kitSkillChoices === 'object' && !Array.isArray(p.kitSkillChoices)
      ? p.kitSkillChoices
      : {},
    equipmentElementChoices: p.equipmentElementChoices && typeof p.equipmentElementChoices === 'object' && !Array.isArray(p.equipmentElementChoices)
      ? p.equipmentElementChoices
      : {},
    powerParams: p.powerParams && typeof p.powerParams === 'object' && !Array.isArray(p.powerParams)
      ? p.powerParams
      : {},
    utilityBackpackItem: typeof p.utilityBackpackItem === 'string' ? p.utilityBackpackItem : null,
    favoriteRitual: typeof p.favoriteRitual === 'string' ? p.favoriteRitual : null,
    weaponSkillChoices: p.weaponSkillChoices && typeof p.weaponSkillChoices === 'object' && !Array.isArray(p.weaponSkillChoices)
      ? p.weaponSkillChoices
      : {},
    favoriteWeapon: typeof p.favoriteWeapon === 'string' ? p.favoriteWeapon : null,
    favoriteEquipment: typeof p.favoriteEquipment === 'string' ? p.favoriteEquipment : null,
    workToolWeapon: typeof p.workToolWeapon === 'string' ? p.workToolWeapon : null,
    paranormalPowerChoices: sanitizeParanormalChoices(p.paranormalPowerChoices),
    affinityElement: isParanormalElement(p.affinityElement) ? p.affinityElement : null,
  }
}

const ORDEM_ELEMENT_IDS = ['blood', 'death', 'energy', 'knowledge', 'fear']

/** Descarta entradas malformadas; ids desconhecidos ficam (a instância invalida com motivo, sem crash). */
function sanitizeParanormalChoices(value: unknown): OrdemCharacterDraft['paranormalPowerChoices'] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const out: OrdemCharacterDraft['paranormalPowerChoices'] = {}
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (!isParanormalSourceKey(key)) continue
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
    const c = entry as Partial<ParanormalPowerChoice>
    if (typeof c.powerId !== 'string') continue
    out[key] = {
      powerId: c.powerId,
      ...(typeof c.ritualId === 'string' ? { ritualId: c.ritualId } : {}),
      ...(typeof c.ritualElement === 'string' && ORDEM_ELEMENT_IDS.includes(c.ritualElement)
        ? { ritualElement: c.ritualElement }
        : {}),
      ...(isParanormalElement(c.element) ? { element: c.element } : {}),
      ...(typeof c.classPowerId === 'string' ? { classPowerId: c.classPowerId } : {}),
      ...(Array.isArray(c.classPowerParams)
        ? { classPowerParams: c.classPowerParams.filter((s): s is string => typeof s === 'string') }
        : {}),
    }
  }
  return out
}
