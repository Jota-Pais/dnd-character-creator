import { countLabel, joinPt } from '@rpg/rules/core/utils/text'
import { ATTRIBUTE_IDS } from '@rpg/rules/systems/ordem/types/attribute'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { ATTRIBUTE_ABBREV, NO_PROFICIENCY_DICE_PENALTY, getAttribute } from '@rpg/rules/systems/ordem/utils/attributeUtils'
import {
  getEffectiveAttributes, getExpertSkills, getGrantedRituals, getOriginSkills, getRequiredAttributeIncreaseSlots,
  getRequiredPowerSlots, getRitualCost, getSkillGrade, getTrainedSkills, hasFavoredRitualPower,
} from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getOrdemClass } from '@rpg/rules/systems/ordem/utils/classUtils'
import type { CreatorStep } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import {
  OVERLOAD_DEFENSE_PENALTY, OVERLOAD_SKILL_PENALTY, OVERLOAD_SPEED_PENALTY_METERS, getInstanceLabel, getLoadState,
  getMissingRitualComponentElements, getNonCumulativeSkillConflicts,
} from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { getOrigin } from '@rpg/rules/systems/ordem/utils/originUtils'
import { getAffinityState, getParanormalInstances, getSourceLabel } from '@rpg/rules/systems/ordem/utils/paranormalPowerUtils'
import { getPatente } from '@rpg/rules/systems/ordem/utils/patenteUtils'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { ATTRIBUTE_INCREASE_NEX, POWER_SLOT_NEX, VERSATILITY_NEX } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import {
  ELEMENT_NAMES, getGrantedRitualElement, getRitualById, getRitualSlotsCount, getSlotRitualElement,
} from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { getUnproficientProtections } from '@rpg/rules/systems/ordem/utils/sheetEffects'
import { getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'
import { getTrilha } from '@rpg/rules/systems/ordem/utils/trilhaUtils'
import { stepAnswers, type StepAnswers } from '../../../../../core/ui/creator/reviewSectionView'
import { describeCost, ritualInstanceName } from '../rituals/ritualText'

function name(draft: OrdemCharacterDraft): StepAnswers {
  const trimmed = draft.name.trim()
  return stepAnswers([trimmed ? `${trimmed} · NEX ${draft.nex}%` : `NEX ${draft.nex}%`])
}

function attributes(draft: OrdemCharacterDraft): StepAnswers {
  // Os cinco em 1 são o ponto de partida, não uma escolha: a seção diz que falta distribuir.
  if (ATTRIBUTE_IDS.every(id => draft.attributes[id] === 1)) return stepAnswers([])
  const final = getEffectiveAttributes(draft)
  const increases = draft.attributeIncreaseChoices
    .slice(0, getRequiredAttributeIncreaseSlots(draft.nex))
    .flatMap((id, index) => (id ? [`NEX ${ATTRIBUTE_INCREASE_NEX[index]}%: +1 ${getAttribute(id)?.name ?? id}`] : []))
  return stepAnswers([
    ATTRIBUTE_IDS.map(id => `${ATTRIBUTE_ABBREV[id]} ${final[id]}`).join(' · '),
    increases.length > 0 && `Aumentos: ${joinPt(increases)}`,
  ])
}

function origin(draft: OrdemCharacterDraft): StepAnswers {
  const chosen = draft.origin ? getOrigin(draft.origin) : undefined
  if (!chosen) return stepAnswers([])
  const skills = getOriginSkills(draft).map(getSkillName)
  return stepAnswers([chosen.name, skills.length > 0 && `Perícias: ${joinPt(skills)}`, `Poder: ${chosen.power.name}`])
}

function charClass(draft: OrdemCharacterDraft): StepAnswers {
  const cls = draft.class ? getOrdemClass(draft.class) : undefined
  return cls ? stepAnswers([cls.name, `Habilidade: ${cls.classAbility.name}`]) : stepAnswers([])
}

function skills(draft: OrdemCharacterDraft): StepAnswers {
  const trained = getTrainedSkills(draft)
  if (trained.length === 0) return stepAnswers([])
  const byGrade = (grade: string) => trained.filter(id => getSkillGrade(draft, id) === grade).map(getSkillName)
  const veteran = byGrade('veterano')
  const expert = byGrade('expert')
  const cls = draft.class ? getOrdemClass(draft.class) : undefined
  const perito = getExpertSkills(draft).map(getSkillName)
  return stepAnswers(
    [
      `Treinadas: ${joinPt(trained.map(getSkillName))}`,
      veteran.length > 0 && `Veterano: ${joinPt(veteran)}`,
      expert.length > 0 && `Expert: ${joinPt(expert)}`,
      perito.length > 0 && `${cls?.classAbility.name ?? 'Especialista'}: ${joinPt(perito)}`,
    ],
    { brief: `${countLabel(trained.length, 'perícia treinada', 'perícias treinadas')}`, moreLabel: 'Ver as perícias' },
  )
}

function progression(draft: OrdemCharacterDraft): StepAnswers {
  const trilha = draft.trilha ? getTrilha(draft.trilha) : undefined
  const powers = draft.powerChoices
    .slice(0, getRequiredPowerSlots(draft.nex))
    .flatMap((id, index) => (id ? [`NEX ${POWER_SLOT_NEX[index]}%: ${getPower(id)?.name ?? id}`] : []))
  const versatility = draft.nex >= VERSATILITY_NEX ? draft.versatilityChoice : null
  const versatilityLine = !versatility
    ? null
    : versatility.kind === 'power'
      ? `Versatilidade: ${getPower(versatility.powerId)?.name ?? versatility.powerId}`
      : `Versatilidade: Trilha ${getTrilha(versatility.trilhaId)?.name ?? versatility.trilhaId}`
  return stepAnswers([trilha && `Trilha ${trilha.name}`, ...powers, versatilityLine], { moreLabel: 'Ver os poderes' })
}

function paranormal(draft: OrdemCharacterDraft): StepAnswers {
  // A afinidade vem no primeiro Transcender a partir do NEX 50% (p. 114): antes dele, só o elemento está escolhido.
  const { element, active } = getAffinityState(draft)
  const affinity = element && `Afinidade: ${ELEMENT_NAMES[element]}${active ? '' : ', que vem no primeiro Transcender a partir do NEX 50% (p. 114)'}`
  const powers = getParanormalInstances(draft).flatMap(instance =>
    instance.power ? [`${getSourceLabel(instance.key)}: ${instance.power.name}${instance.element ? ` (${ELEMENT_NAMES[instance.element]})` : ''}`] : [],
  )
  return stepAnswers([affinity, ...powers], { moreLabel: 'Ver os poderes' })
}

function rituals(draft: OrdemCharacterDraft): StepAnswers {
  const lines: string[] = []
  const describe = (ritualId: string, element: Parameters<typeof getRitualCost>[2], source?: string) => {
    const ritual = getRitualById(ritualId)
    if (!ritual) return
    const cost = describeCost(getRitualCost(draft, ritual, element))
    lines.push(`${ritualInstanceName(ritual, element)} · ${ritual.circle}º círculo · ${cost}${source ? ` (${source})` : ''}`)
  }
  if (draft.class === 'occultist') {
    draft.ritualChoices.slice(0, getRitualSlotsCount(draft.nex)).forEach((id, index) => {
      const ritual = id ? getRitualById(id) : undefined
      if (ritual) describe(ritual.id, getSlotRitualElement(ritual, index, draft.ritualElementChoices))
    })
  }
  for (const granted of getGrantedRituals(draft)) {
    describe(granted.ritual.id, granted.element ?? getGrantedRitualElement(granted.ritual, draft.ritualElementChoices), granted.source)
  }
  const favorite = hasFavoredRitualPower(draft) && draft.favoriteRitual ? getRitualById(draft.favoriteRitual) : undefined
  return stepAnswers([...lines, favorite && `Predileto: ${favorite.name}`], {
    brief: countLabel(lines.length, 'ritual conhecido', 'rituais conhecidos'),
    moreLabel: 'Ver os rituais',
  })
}

function equipment(draft: OrdemCharacterDraft): StepAnswers {
  const load = getLoadState(draft)
  const items = draft.equipmentChoices.map(uid => getInstanceLabel(draft, uid))
  const notes: string[] = []
  // A página é a impressa: o motor diz p. 55 da sobrecarga, que é a do extrato (a impressa é 53).
  if (load.overloaded) {
    notes.push(
      `Sobrecarregado: ${load.spaces} de ${load.capacity} espaços. Já descontado na ficha: −${OVERLOAD_DEFENSE_PENALTY} na Defesa, ` +
        `−${OVERLOAD_SKILL_PENALTY} nas perícias com penalidade de carga e −${OVERLOAD_SPEED_PENALTY_METERS} m no deslocamento (p. 53). O teto é ${load.max} espaços.`,
    )
  }
  const unproficient = getUnproficientProtections(draft).map(uid => getInstanceLabel(draft, uid))
  if (unproficient.length > 0) {
    const which = unproficient.length === 1 ? 'essa proteção' : 'essas proteções'
    notes.push(`Sem proficiência em ${joinPt(unproficient)}: usando ${which}, −${NO_PROFICIENCY_DICE_PENALTY}d20 nos testes de Força e Agilidade (p. 62).`)
  }
  const missing = getMissingRitualComponentElements(draft).map(element => ELEMENT_NAMES[element])
  if (missing.length > 0) {
    notes.push(`Faltam componentes ritualísticos de ${joinPt(missing)}: sem eles, os rituais desses elementos não saem (p. 119).`)
  }
  for (const conflict of getNonCumulativeSkillConflicts(draft)) {
    notes.push(
      `Bônus repetido em ${getSkillName(conflict.skillId)}: ${joinPt(conflict.sources)} dão bônus nela, e só o maior vale ` +
        `(+${conflict.applied}), porque bônus de itens não se acumulam (p. 63).`,
    )
  }
  // Sem item, a carga só repetiria a capacidade, que sai da Força (em 1 antes de distribuir os pontos).
  const loadLine = items.length > 0 && `Carga: ${load.spaces} de ${load.capacity} espaços`
  return stepAnswers([`Patente: ${getPatente(draft.patente).name}`, loadLine, ...items], {
    brief: `${getPatente(draft.patente).name} · ${countLabel(items.length, 'item', 'itens')} · ${load.spaces} de ${load.capacity} espaços`,
    moreLabel: 'Ver o equipamento',
    notes,
  })
}

/** As respostas de cada etapa, para a seção dela na Revisão. */
export const STEP_ANSWERS: Record<Exclude<CreatorStep, 'review'>, (draft: OrdemCharacterDraft) => StepAnswers> = {
  name,
  attributes,
  origin,
  class: charClass,
  skills,
  progression,
  paranormal,
  rituals,
  equipment,
}
