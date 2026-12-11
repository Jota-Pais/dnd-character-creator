import type {
  CharacterDraft,
  ClassEntry,
  WizardStep,
  AbilityMethod,
  BaseAbilityScores,
  RaceChoiceSelections,
  ClassChoiceSelections,
  SpellChoices,
  EquipmentDraft,
  BackgroundChoiceSelections,
  FeatSelections,
} from '../types/character'
import { WIZARD_STEPS } from '../types/character'
import type { GameClass, SubclassChoiceSelections } from '../types/class'
import type { ChoiceResolution, InventoryItem } from '../types/equipment'
import type { AbilityScore } from '../types/race'
import type { Background } from '../types/background'
import { getRace, getSubrace, isRaceStepComplete } from './raceUtils'
import { getClass, getSubclass, getSpellcastingSource, isClassStepComplete } from './classUtils'
import { getBackground, isBackgroundStepComplete, sanitizeBackgroundItemSelections } from './backgroundUtils'
import { isAbilitiesStepComplete } from './abilityScoreUtils'
import {
  getCasterEntries, getFeatSpellPicks, getInvalidRaceCantrip, getInvalidSubclassCantrips, getSpell, getSecretSpellIssues,
  getPreparedSpellShortfalls, getSpellStepOverflows, isSpellStepComplete,
} from './spellUtils'
import { isEquipmentStepComplete } from './equipmentUtils'
import { isImprovementsStepComplete, getFinalAbilityScores } from './asiUtils'
import { areFeatChoicesComplete, hasRepeatedFightingStyle } from './sheetEffects'
import { getUnmetPickRequirements } from './progressionOptions'
import { getFeat, getFeatDamageType } from './featUtils'
import { isDamageTypeId } from './damageTypes'
import { getManeuver } from './maneuverUtils'
import {
  getBackgroundRepeatedProficiencies, getClassRepeatedProficiencies, getFeatRepeatedProficiencies,
  getRaceRepeatedProficiencies, getStaleExpertise, getUnavailableEquipmentChoices,
} from './proficiencyUtils'
import {
  getPrimaryLevel,
  allClassEntries,
  getAdditionalLevelsUsed,
  meetsAllMulticlassPrereqs,
} from './multiclassUtils'
import type { AsiChoice } from '../types/character'

const ABILITY_KEYS: AbilityScore[] = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']
const ABILITY_METHODS: string[] = ['standard-array', 'point-buy', 'roll', 'custom']

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string')
}

function toIntInRange(value: unknown, min: number, max: number): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value)) return null
  return value < min || value > max ? null : value
}

function emptyClassChoices(): ClassChoiceSelections {
  return {
    skills: [],
    subclass: null,
    fightingStyle: null,
    expertiseItems: [],
    tools: [],
    subclassExtras: {},
    progressionChoices: {},
  }
}

function emptyEquipment(): EquipmentDraft {
  return { method: null, classResolutions: [], rolledGold: null, purchasedItems: [] }
}

function sanitizeRaceChoices(raw: unknown): RaceChoiceSelections {
  if (!isRecord(raw)) return {}
  const choices: RaceChoiceSelections = {}
  const abilityBonuses = toStringArray(raw.abilityBonuses).filter((a): a is AbilityScore =>
    (ABILITY_KEYS as string[]).includes(a),
  )
  if (abilityBonuses.length > 0) choices.abilityBonuses = abilityBonuses
  const skills = toStringArray(raw.skills)
  if (skills.length > 0) choices.skills = skills
  const languages = toStringArray(raw.languages)
  if (languages.length > 0) choices.languages = languages
  const tools = toStringArray(raw.tools)
  if (tools.length > 0) choices.tools = tools
  // Só o id de uma magia dos dados: o que não é magia nenhuma sai, como nas magias escolhidas. A
  // magia fora da lista da raça fica, para a etapa Raça a apontar (getInvalidRaceCantrip).
  if (typeof raw.cantrip === 'string' && getSpell(raw.cantrip)) choices.cantrip = raw.cantrip
  if (typeof raw.feat === 'string') choices.feat = raw.feat
  if (typeof raw.featAbility === 'string' && (ABILITY_KEYS as string[]).includes(raw.featAbility)) {
    choices.featAbility = raw.featAbility as AbilityScore
  }
  return choices
}

/** Seleções de talento vindas do JSON importado: só arrays de string, só chaves conhecidas. */
function sanitizeFeatSelections(raw: unknown): Record<string, FeatSelections> {
  if (!isRecord(raw)) return {}
  const out: Record<string, FeatSelections> = {}
  for (const [featId, value] of Object.entries(raw)) {
    if (!isRecord(value)) continue
    const selections: FeatSelections = {}
    const skills = toStringArray(value.skills)
    if (skills.length > 0) selections.skills = skills
    const tools = toStringArray(value.tools)
    if (tools.length > 0) selections.tools = tools
    const languages = toStringArray(value.languages)
    if (languages.length > 0) selections.languages = languages
    const weapons = toStringArray(value.weapons)
    if (weapons.length > 0) selections.weapons = weapons
    // Manobras (Adepto Marcial): só da lista do Mestre de Batalha, sem repetir, até o que o
    // talento dá — sobra de ficha editada à mão não vira manobra a mais.
    const maxManeuvers = getFeat(featId)?.effects?.choices?.maneuverChoice?.count ?? 0
    const maneuvers = [...new Set(toStringArray(value.maneuvers))]
      .filter(id => getManeuver(id) !== undefined)
      .slice(0, maxManeuvers)
    if (maneuvers.length > 0) selections.maneuvers = maneuvers
    // Magias (Iniciado em Magia): a classe só se o talento a oferece; truques e magias só da lista
    // dela, do nível certo, sem repetir e até o que o talento dá (getFeatSpellPicks).
    const spellChoice = getFeat(featId)?.effects?.choices?.spellChoice
    if (spellChoice) {
      const picks = getFeatSpellPicks(spellChoice, {
        spellClass: typeof value.spellClass === 'string' ? value.spellClass : undefined,
        cantrips: toStringArray(value.cantrips),
        spells: toStringArray(value.spells),
      })
      if (picks.spellClass) selections.spellClass = picks.spellClass
      if (picks.cantrips.length > 0) selections.cantrips = picks.cantrips
      if (picks.spells.length > 0) selections.spells = picks.spells
    }
    // Tipo de dano (Adepto Elemental): só um dos que o talento oferece.
    const feat = getFeat(featId)
    const damageType = feat && isDamageTypeId(value.damageType) ? getFeatDamageType(feat, { damageType: value.damageType }) : null
    if (damageType) selections.damageType = damageType
    if (Object.keys(selections).length > 0) out[featId] = selections
  }
  return out
}

function sanitizeClassChoices(raw: unknown, cls: GameClass | null): ClassChoiceSelections {
  if (!isRecord(raw) || !cls) return emptyClassChoices()

  const extrasRaw = isRecord(raw.subclassExtras) ? raw.subclassExtras : {}
  const subclassExtras: SubclassChoiceSelections = {}
  const extraSkills = toStringArray(extrasRaw.skills)
  if (extraSkills.length > 0) subclassExtras.skills = extraSkills
  const extraLanguages = toStringArray(extrasRaw.languages)
  if (extraLanguages.length > 0) subclassExtras.languages = extraLanguages
  const extraTools = toStringArray(extrasRaw.tools)
  if (extraTools.length > 0) subclassExtras.tools = extraTools
  // Idem o truque da subclasse: sai o que não é magia (o texto livre do campo de antes do seletor),
  // e a magia fora da lista fica, para a etapa Classe a apontar (getInvalidSubclassCantrips).
  if (typeof extrasRaw.cantrip === 'string' && getSpell(extrasRaw.cantrip)) subclassExtras.cantrip = extrasRaw.cantrip

  const subclassId = typeof raw.subclass === 'string' ? raw.subclass : null

  const progressionRaw = isRecord(raw.progressionChoices) ? raw.progressionChoices : {}
  const progressionChoices: Record<string, string[]> = {}
  for (const [slotId, values] of Object.entries(progressionRaw)) {
    const slotValues = toStringArray(values)
    if (slotValues.length > 0) {
      progressionChoices[slotId] = slotValues
    }
  }

  return {
    skills: toStringArray(raw.skills),
    subclass: subclassId !== null && getSubclass(cls, subclassId) ? subclassId : null,
    fightingStyle: typeof raw.fightingStyle === 'string' ? raw.fightingStyle : null,
    expertiseItems: toStringArray(raw.expertiseItems),
    tools: toStringArray(raw.tools),
    subclassExtras,
    progressionChoices,
  }
}

/**
 * Magias de uma classe da ficha importada. Sem conjuração (nem da classe, nem da subclasse — um
 * guerreiro Campeão com magias de um Cavaleiro Arcano antigo) as escolhas são descartadas.
 */
function sanitizeSpellChoices(raw: unknown, cls: GameClass | null, subclassId: string | null): SpellChoices {
  if (!isRecord(raw) || !cls || !getSpellcastingSource(cls, subclassId)) return { cantrips: [], spells: [] }
  return {
    cantrips: toStringArray(raw.cantrips).filter(id => getSpell(id) !== undefined),
    spells: toStringArray(raw.spells).filter(id => getSpell(id) !== undefined),
  }
}

function sanitizeBackgroundChoices(raw: unknown, background: Background): BackgroundChoiceSelections {
  if (!isRecord(raw)) return {}
  const choices: BackgroundChoiceSelections = {}
  const languages = toStringArray(raw.languages)
  if (languages.length > 0) choices.languages = languages
  const tools = toStringArray(raw.tools)
  if (tools.length > 0) choices.tools = tools
  const substituteSkills = toStringArray(raw.substituteSkills)
  if (substituteSkills.length > 0) choices.substituteSkills = substituteSkills
  const substituteTools = toStringArray(raw.substituteTools)
  if (substituteTools.length > 0) choices.substituteTools = substituteTools
  // Item escolhido no equipamento do antecedente: só chaves e opções que o antecedente tem.
  if (isRecord(raw.items)) {
    const items = sanitizeBackgroundItemSelections(background, raw.items)
    if (Object.keys(items).length > 0) choices.items = items
  }
  return choices
}

function sanitizeAsiChoices(raw: unknown): AsiChoice[] {
  if (!Array.isArray(raw)) return []
  const out: AsiChoice[] = []
  for (const entry of raw) {
    if (!isRecord(entry)) continue
    if (entry.kind === 'feat' && typeof entry.featId === 'string') {
      const abilities = toStringArray(entry.abilities).filter((a): a is AbilityScore =>
        (ABILITY_KEYS as string[]).includes(a),
      )
      out.push(abilities.length > 0 ? { kind: 'feat', featId: entry.featId, abilities } : { kind: 'feat', featId: entry.featId })
    } else if (entry.kind === 'asi') {
      const abilities = toStringArray(entry.abilities).filter((a): a is AbilityScore =>
        (ABILITY_KEYS as string[]).includes(a),
      )
      if (abilities.length >= 1 && abilities.length <= 2) out.push({ kind: 'asi', abilities })
    }
  }
  return out
}

/** Valida uma classe adicional (multiclasse) importada; null se não referenciar uma classe conhecida. */
function sanitizeClassEntry(raw: unknown): ClassEntry | null {
  if (!isRecord(raw)) return null
  const cls = typeof raw.classId === 'string' ? getClass(raw.classId) : undefined
  if (!cls) return null
  const level = toIntInRange(raw.level, 1, 20) ?? 1
  const hpRolls: number[] = []
  const hpRollsRaw: unknown[] = Array.isArray(raw.hpRolls) ? raw.hpRolls : []
  hpRollsRaw.slice(0, level).forEach((value, i) => {
    const roll = toIntInRange(value, 1, cls.hitDie)
    if (roll !== null) hpRolls[i] = roll
  })
  const classChoices = sanitizeClassChoices(raw.classChoices, cls)
  return {
    classId: cls.id,
    level,
    classChoices,
    spellChoices: sanitizeSpellChoices(raw.spellChoices, cls, classChoices.subclass),
    asiChoices: sanitizeAsiChoices(raw.asiChoices),
    hpRolls,
  }
}

/** Classes adicionais válidas, sem duplicar entre si nem a classe primária. */
function sanitizeAdditionalClasses(raw: unknown, primaryClassId: string): ClassEntry[] {
  if (!Array.isArray(raw)) return []
  const out: ClassEntry[] = []
  const seen = new Set<string>([primaryClassId])
  for (const entry of raw) {
    const parsed = sanitizeClassEntry(entry)
    if (parsed && !seen.has(parsed.classId)) {
      seen.add(parsed.classId)
      out.push(parsed)
    }
  }
  return out
}

function sanitizeEquipment(raw: unknown): EquipmentDraft {
  if (!isRecord(raw)) return emptyEquipment()

  const method = raw.method === 'standard' || raw.method === 'wealth' ? raw.method : null

  const resolutionsRaw: unknown[] = Array.isArray(raw.classResolutions) ? raw.classResolutions : []
  const classResolutions: ChoiceResolution[] = resolutionsRaw.map(entry => {
    if (!isRecord(entry)) return { optionIndex: -1, pickedIds: [] }
    return {
      optionIndex: toIntInRange(entry.optionIndex, -1, 999) ?? -1,
      pickedIds: toStringArray(entry.pickedIds),
    }
  })

  const rolledGold =
    typeof raw.rolledGold === 'number' && Number.isFinite(raw.rolledGold) && raw.rolledGold >= 0
      ? raw.rolledGold
      : null

  const itemsRaw: unknown[] = Array.isArray(raw.purchasedItems) ? raw.purchasedItems : []
  const purchasedItems: InventoryItem[] = itemsRaw.flatMap(entry => {
    if (!isRecord(entry) || typeof entry.itemId !== 'string') return []
    const source =
      entry.source === 'class' || entry.source === 'background' || entry.source === 'purchased'
        ? entry.source
        : 'purchased'
    return [{ itemId: entry.itemId, quantity: toIntInRange(entry.quantity, 1, 9999) ?? 1, source }]
  })

  return { method, classResolutions, rolledGold, purchasedItems }
}

/**
 * Reconstrói um CharacterDraft seguro a partir de um JSON externo (import de ficha).
 * Campos ausentes ou com tipo errado caem nos padrões do draft vazio; referências a
 * raça/classe/antecedente/sub-raça/magias que não existem nos dados são descartadas.
 * Retorna null apenas se o objeto não se parece minimamente com uma ficha exportada.
 */
export function sanitizeImportedDraft(raw: unknown): CharacterDraft | null {
  if (!isRecord(raw)) return null
  if (typeof raw.name !== 'string' || !isRecord(raw.abilityScores)) return null

  const level =
    typeof raw.level === 'number' && Number.isInteger(raw.level)
      ? Math.max(1, Math.min(20, raw.level))
      : 1

  const race = typeof raw.race === 'string' ? (getRace(raw.race) ?? null) : null
  const subrace =
    race && typeof raw.subrace === 'string' ? (getSubrace(race, raw.subrace) ?? null) : null
  const cls = typeof raw.class === 'string' ? (getClass(raw.class) ?? null) : null
  const background =
    typeof raw.background === 'string' ? (getBackground(raw.background) ?? null) : null

  const scoresRaw = raw.abilityScores
  const abilityScores = {} as BaseAbilityScores
  for (const key of ABILITY_KEYS) {
    abilityScores[key] = toIntInRange(scoresRaw[key], 1, 30)
  }

  const abilityMethod =
    typeof raw.abilityMethod === 'string' && ABILITY_METHODS.includes(raw.abilityMethod)
      ? (raw.abilityMethod as AbilityMethod)
      : null

  const rolledValues = Array.isArray(raw.rolledValues)
    ? raw.rolledValues
        .filter((v): v is number => toIntInRange(v, 3, 18) !== null)
        .slice(0, 6)
    : []

  // hpRolls é posicional (índice = nível do personagem - 2); entradas inválidas viram
  // buracos, que o cálculo de PV já preenche com a média do dado de vida
  const hitDie = cls?.hitDie ?? 12
  const hpRolls: number[] = []
  const hpRollsRaw: unknown[] = Array.isArray(raw.hpRolls) ? raw.hpRolls : []
  hpRollsRaw.slice(0, Math.max(0, level - 1)).forEach((value, index) => {
    const roll = toIntInRange(value, 1, hitDie)
    if (roll !== null) hpRolls[index] = roll
  })

  const asiChoices = sanitizeAsiChoices(raw.asiChoices)
  const additionalClasses = cls ? sanitizeAdditionalClasses(raw.additionalClasses, cls.id) : []
  const classChoices = sanitizeClassChoices(raw.classChoices, cls)

  return {
    name: raw.name.slice(0, 60),
    level,
    race: race?.id ?? null,
    subrace: subrace?.id ?? null,
    raceChoices: race ? sanitizeRaceChoices(raw.raceChoices) : {},
    class: cls?.id ?? null,
    classChoices,
    spellChoices: sanitizeSpellChoices(raw.spellChoices, cls, classChoices.subclass),
    additionalClasses,
    multiclass: typeof raw.multiclass === 'boolean' ? raw.multiclass : additionalClasses.length > 0,
    abilityMethod,
    abilityScores,
    rolledValues,
    asiChoices,
    featSelections: sanitizeFeatSelections(raw.featSelections),
    background: background?.id ?? null,
    backgroundChoices: background ? sanitizeBackgroundChoices(raw.backgroundChoices, background) : {},
    equipment: cls ? sanitizeEquipment(raw.equipment) : emptyEquipment(),
    hpMethod: raw.hpMethod === 'roll' ? 'roll' : 'average',
    hpRolls,
  }
}

/**
 * Escolhas de progressão que só se resolvem trocando na etapa Classe (ficha antiga ou importada):
 * Segredos Mágicos fora da regra e opção sem o pré-requisito de opção (invocação sem o pacto).
 */
function hasSecretSpellIssues(classId: string, choices: ClassChoiceSelections, classLevel: number): boolean {
  return getSecretSpellIssues(classId, choices.subclass, classLevel, choices.progressionChoices).length > 0
    || getUnmetPickRequirements(classId, choices.subclass, classLevel, choices.progressionChoices).length > 0
}

/** Completude de um passo específico do wizard, a partir do estado atual do draft. */
export function isStepComplete(draft: CharacterDraft, step: WizardStep): boolean {
  const race = draft.race ? (getRace(draft.race) ?? null) : null
  const subrace = race && draft.subrace ? (getSubrace(race, draft.subrace) ?? null) : null
  const cls = draft.class ? (getClass(draft.class) ?? null) : null
  const background = draft.background ? (getBackground(draft.background) ?? null) : null

  switch (step) {
    case 'name':
      return draft.name.trim().length > 0
    case 'race': {
      if (!isRaceStepComplete(race, subrace, draft.raceChoices)) return false
      // O truque gravado tem de ser da lista da raça (o Alto Elfo: de mago). Fica marcado até a troca.
      if (getInvalidRaceCantrip(draft)) return false
      // Perícia ou ferramenta escolhida que outra fonte já dá: troca-se por outra (p. 127).
      if (getRaceRepeatedProficiencies(draft).length > 0) return false
      // O talento do Humano Variante pode abrir escolhas próprias (Perito, Poliglota...).
      const racialFeat = draft.raceChoices.feat
      return !racialFeat
        || (areFeatChoicesComplete(draft, [racialFeat]) && getFeatRepeatedProficiencies(draft, [racialFeat]).length === 0)
    }
    case 'class': {
      // Classe primária no nível dela (total − adicionais); cada adicional no nível dela
      // (com o subconjunto de proficiências de multiclasse); orçamento não pode estourar.
      if (!cls || !isClassStepComplete(cls, draft.classChoices, getPrimaryLevel(draft))) return false
      if (hasSecretSpellIssues(cls.id, draft.classChoices, getPrimaryLevel(draft))) return false
      if (getAdditionalLevelsUsed(draft) > draft.level - 1) return false
      for (const entry of draft.additionalClasses) {
        const ec = getClass(entry.classId) ?? null
        if (!isClassStepComplete(ec, entry.classChoices, entry.level, true)) return false
        if (hasSecretSpellIssues(entry.classId, entry.classChoices, entry.level)) return false
      }
      // Perícia ou ferramenta escolhida numa classe que outra fonte já dá — o antecedente ou a
      // raça trocados depois, ficha antiga: troca-se por outra (p. 127). A escolha fica no draft.
      if (getClassRepeatedProficiencies(draft).length > 0) return false
      // A Especialização que deixou de valer (sem a proficiência, já dobrada por outra fonte) fica
      // marcada até o jogador trocar: o bônus só se multiplica uma vez (p. 175).
      if (getStaleExpertise(draft).length > 0) return false
      // O truque da subclasse tem de ser da lista dela (o Acólito da Natureza: de druida).
      if (getInvalidSubclassCantrips(draft).length > 0) return false
      // O mesmo Estilo de Luta não vale duas vezes, nem vindo de classes diferentes (p. 85).
      return !hasRepeatedFightingStyle(draft)
    }
    case 'abilities':
      return isAbilitiesStepComplete(draft.abilityMethod, draft.abilityScores, draft.rolledValues)
    case 'improvements':
      return isImprovementsStepComplete(draft)
    case 'spells': {
      // Cada classe conjuradora valida suas magias no nível que tem NELA.
      for (const entry of allClassEntries(draft)) {
        const ec = getClass(entry.classId) ?? null
        if (!isSpellStepComplete(ec, entry.spellChoices, entry.level, entry.classChoices.subclass, entry.classChoices.progressionChoices)) return false
      }
      // Escolhas além do teto (atributo baixado, ficha antiga do bardo) não concluem, nem as
      // preparadas abaixo da conta do livro (mod. + nível, p. 65, 73 e 110): as duas contas são
      // dos atributos finais.
      const casters = getCasterEntries(draft)
      const finalScores = getFinalAbilityScores(draft)
      return getSpellStepOverflows(casters, finalScores).length === 0
        && getPreparedSpellShortfalls(casters, finalScores).length === 0
    }
    case 'background':
      return isBackgroundStepComplete(background, draft.backgroundChoices)
        && getBackgroundRepeatedProficiencies(draft).length === 0
    case 'equipment':
      // A opção "se for proficiente" sem a proficiência (p. 64) fica escolhida, mas a etapa trava.
      return isEquipmentStepComplete(draft.equipment, cls?.startingEquipment)
        && getUnavailableEquipmentChoices(draft).length === 0
    case 'review':
      // Bloqueio de pré-requisitos de multiclasse (fiel ao PHB), sobre os atributos finais —
      // avaliado aqui porque só na Revisão todos os insumos (base + racial + ASI) existem.
      // Classe única sempre passa (sem pré-requisito de multiclasse).
      return meetsAllMulticlassPrereqs(draft, getFinalAbilityScores(draft))
  }
}

/**
 * Percorre os passos do wizard na ordem e devolve o primeiro que ainda não está
 * completo — usado para levar uma ficha importada ao ponto certo do fluxo em vez
 * de assumir que ela está pronta para a Revisão.
 */
export function getFirstIncompleteStep(draft: CharacterDraft): WizardStep {
  for (const step of WIZARD_STEPS) {
    if (!isStepComplete(draft, step)) return step
  }
  return 'review'
}

/**
 * Etapas que ainda faltam preencher, na ordem do wizard. Com navegação livre, é isso que a
 * Revisão cobra antes de deixar concluir — a única trava do fluxo.
 * A própria Revisão fica fora da lista: ela não é preenchimento, é o pré-requisito de
 * multiclasse (avaliado à parte, no gate da Revisão).
 */
export function getMissingSteps(draft: CharacterDraft): WizardStep[] {
  return WIZARD_STEPS.filter(step => step !== 'review' && !isStepComplete(draft, step))
}

/**
 * A ficha pode ir para o modo de jogo: nenhuma etapa pendente. Uma regra só para o "Jogar" da
 * galeria (o contrato `play` do sistema) e para a volta ao jogo ao recarregar a página.
 */
export function canPlayDraft(draft: CharacterDraft): boolean {
  return getMissingSteps(draft).length === 0
}
