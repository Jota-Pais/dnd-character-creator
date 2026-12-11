import type { AsiChoice, CharacterDraft, ClassChoiceSelections, ClassEntry, WizardStep } from '../types/character'
import { WIZARD_STEPS } from '../types/character'
import type { GameClass, ToolChoiceSource } from '../types/class'
import type { AbilityScore } from '../types/race'
import type { BackgroundChoice, BackgroundToolChoice } from '../types/background'
import { getRace, getSubrace, getAllChoices, requiresSubrace } from './raceUtils'
import {
  describeExpertiseLimit,
  getClass,
  getClassFightingStyleOptions,
  getClassToolChoices,
  getClassToolsOutOfList,
  getExpertiseCount,
  getExpertiseFeatureName,
  isActiveCaster,
  FIGHTING_STYLES,
  SUBCLASS_LABEL,
} from './classUtils'
import { getBackground, getBackgroundItemChoices, getChosenBackgroundItem, getToolName } from './backgroundUtils'
import {
  ABILITY_LABELS,
  ALL_ABILITY_SCORES,
  CUSTOM_MAX,
  CUSTOM_MIN,
  POINT_BUY_TOTAL,
  STANDARD_ARRAY,
  getRemainingPoints,
} from './abilityScoreUtils'
import {
  getAsiSlotCount, getReachedAsiLevels, isAsiChoiceComplete, getRacialBonuses, getAsiBonuses, getFinalAbilityScores,
  getRepeatedFeatSlots, getRepeatedFeatRule,
} from './asiUtils'
import { getFeat, getFeatDamageType } from './featUtils'
import {
  getFeatChoiceSlots, getFeatSpellChoiceGaps, getRepeatedFeatManeuvers, getRepeatedFightingStyles, type FeatChoiceSlot,
} from './sheetEffects'
import { getManeuverName } from './maneuverUtils'
import { getProgressionSlotsUpToLevel } from './progressionChoiceUtils'
import { describeRequiredPick, getUnmetPickRequirements } from './progressionOptions'
import {
  getEntrySpellcasting,
  getKnownColumnSecrets,
  getCantripColumn,
  getSecretSpellIssues,
  getSpell,
  getSpellsKnownCount,
  getSchoolRestrictionStatus,
  getWizardSpellbookSize,
  getCasterEntries,
  getSpellStepOverflows,
  findInvalidRaceCantrip,
  findInvalidSubclassCantrip,
  getPreparedSpellShortfall,
  type InvalidCantrip,
  type SecretSpellIssue,
  type SpellChoiceOverflow,
} from './spellUtils'
import { describeEquipmentOption, isChoiceResolved } from './equipmentUtils'
import {
  getPrimaryLevel,
  allClassEntries,
  getAdditionalLevelsUsed,
  isMulticlassed,
  meetsMulticlassPrereq,
  describeMulticlassPrereq,
} from './multiclassUtils'
import {
  formatRepeatedProficiencyTask, getBackgroundRepeatedProficiencies, getClassRepeatedProficiencies,
  getFeatRepeatedProficiencies, getRaceRepeatedProficiencies, getStaleExpertise, getUnavailableEquipmentChoices,
  type StaleExpertise,
} from './proficiencyUtils'

/**
 * As etapas do criador (o redesenho Grimório, `docs/ux/fluxos.md`) e o que falta em cada uma.
 *
 * Por baixo, a validação continua por área do draft: as áreas são as etapas do criador antigo
 * (`WizardStep`), cada uma com o seu validador (`isStepComplete`), que a galeria e o jogo também
 * usam. As escolhas continuam onde o draft as guarda; muda a etapa que as mostra:
 * - perícias, ferramentas e idiomas, de qualquer fonte (classe, raça, antecedente, talento), vão a
 *   Perícias e idiomas;
 * - o bônus racial à escolha e os talentos (o do Humano Variante e os dos Incrementos), com o que
 *   eles pedem fora disso (armas, manobras, o tipo de dano), vão a Atributos, com os Aprimoramentos;
 * - o truque da raça, o da subclasse e as magias de talento vão a Magias;
 * - os itens à escolha do antecedente vão a Equipamento.
 *
 * Cada pendência é uma tarefa no infinitivo ("Escolher mais 1 perícia da classe Guerreiro"): a
 * lista do que falta a mostra assim, e o rodapé ("Falta: …") e a Revisão ("Perícias e idiomas: …"),
 * com a inicial minúscula (o teste garante que toda tarefa começa por um verbo). O "mais" só vem
 * quando já há alguma escolhida. Etapa completa é etapa sem pendência, sem validador à parte que
 * possa discordar do texto: nunca se bloqueia sem dizer por quê. O teste prova, ficha a ficha de um
 * leque grande, que cada área do draft fica sem pendência exatamente quando o validador de hoje
 * (`isStepComplete`) a aprova.
 */

/** As etapas do criador, na ordem. A primeira é só o nome e o nível. */
export type CreatorStep =
  | 'name' | 'class' | 'race' | 'background' | 'abilities' | 'proficiencies' | 'spells' | 'equipment' | 'review'

export const CREATOR_STEPS: readonly CreatorStep[] = [
  'name', 'class', 'race', 'background', 'abilities', 'proficiencies', 'spells', 'equipment', 'review',
]

export const CREATOR_STEP_LABELS: Record<CreatorStep, string> = {
  name: 'Nome e nível',
  class: 'Classe',
  race: 'Raça',
  background: 'Antecedente',
  abilities: 'Atributos',
  proficiencies: 'Perícias e idiomas',
  spells: 'Magias',
  equipment: 'Equipamento',
  review: 'Revisão',
}

/**
 * A etapa do criador para a etapa guardada na ficha, que pode ser a do criador antigo (a ficha salva
 * antes, ou vinda de um aparelho com a versão antiga): os Aprimoramentos moram agora em Atributos, e
 * a etapa desconhecida volta ao começo.
 */
export function toCreatorStep(step: string): CreatorStep {
  if (step === 'improvements') return 'abilities'
  return (CREATOR_STEPS as readonly string[]).includes(step) ? (step as CreatorStep) : 'name'
}

/** Uma pendência: a etapa onde se resolve e a tarefa, no infinitivo. */
export type CreatorPending = { step: CreatorStep; text: string }

/**
 * As áreas do draft: as etapas do criador antigo, cada uma com o seu validador em
 * `isStepComplete`. A pendência nasce na área e vai à etapa que mostra a escolha.
 */
export type DraftArea = WizardStep

/**
 * De que áreas vêm as pendências de cada etapa, na ordem em que a etapa as lista. O teste confere
 * que nenhuma área manda pendência a uma etapa fora daqui; se um dia mandar, ela entra no fim da
 * etapa, nunca some.
 */
export const CREATOR_STEP_AREAS: Record<CreatorStep, readonly DraftArea[]> = {
  name: ['name'],
  class: ['class'],
  race: ['race'],
  background: ['background'],
  abilities: ['abilities', 'race', 'improvements'],
  proficiencies: ['class', 'race', 'background', 'improvements'],
  spells: ['spells', 'class', 'race', 'improvements'],
  equipment: ['equipment', 'background'],
  review: ['review'],
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

function ordinal(n: number): string {
  return `${n}º`
}

/** "2 perícias", "mais 1 perícia": o "mais" só quando já há alguma escolhida. */
function howMany(missing: number, chosen: number, one: string, many: string): string {
  return `${chosen > 0 ? 'mais ' : ''}${plural(missing, one, many)}`
}

/** "Força", "Força e Destreza", "Força, Destreza e Sabedoria". */
function joinAnd(items: string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`
}

function task(step: CreatorStep, text: string): CreatorPending {
  return { step, text }
}

// ── Talentos ────────────────────────────────────────────────────────────────────

/**
 * O que falta nas escolhas de um talento (Perito, Poliglota, Mestre de Armas, Adepto Marcial,
 * Iniciado em Magia, Adepto Elemental), cada escolha na sua etapa.
 */
function featChoicePending(slot: FeatChoiceSlot): CreatorPending[] {
  const { choices, selections, feat } = slot
  const of = `do talento ${feat.name}`
  const out: CreatorPending[] = []
  if (choices.skillOrToolChoice) {
    const chosen = (selections.skills?.length ?? 0) + (selections.tools?.length ?? 0)
    const missing = choices.skillOrToolChoice.count - chosen
    if (missing > 0) out.push(task('proficiencies', `Escolher ${howMany(missing, chosen, 'perícia ou ferramenta', 'perícias ou ferramentas')} ${of}`))
  }
  if (choices.languageChoice) {
    const chosen = selections.languages?.length ?? 0
    const missing = choices.languageChoice.count - chosen
    if (missing > 0) out.push(task('proficiencies', `Escolher ${howMany(missing, chosen, 'idioma', 'idiomas')} ${of}`))
  }
  if (choices.weaponChoice) {
    const chosen = selections.weapons?.length ?? 0
    const missing = choices.weaponChoice.count - chosen
    if (missing > 0) out.push(task('abilities', `Escolher ${howMany(missing, chosen, 'arma', 'armas')} ${of}`))
  }
  if (choices.maneuverChoice) {
    const chosen = selections.maneuvers?.length ?? 0
    const missing = choices.maneuverChoice.count - chosen
    if (missing > 0) out.push(task('abilities', `Escolher ${howMany(missing, chosen, 'manobra', 'manobras')} ${of}`))
    for (const id of getRepeatedFeatManeuvers(slot)) {
      out.push(task('abilities', `Trocar ${getManeuverName(id)}, que já vem do Mestre de Batalha, por outra manobra ${of}`))
    }
  }
  const spellChoice = choices.spellChoice
  const gaps = getFeatSpellChoiceGaps(slot)
  if (spellChoice && gaps?.needsClass) {
    out.push(task('spells', `Escolher a classe das magias ${of}`))
  } else if (spellChoice && gaps) {
    if (gaps.cantrips > 0) {
      out.push(task('spells', `Escolher ${howMany(gaps.cantrips, spellChoice.cantrips - gaps.cantrips, 'truque', 'truques')} ${of}`))
    }
    if (gaps.spells > 0) {
      const level = `de ${ordinal(gaps.spellLevel)} nível`
      out.push(task('spells', `Escolher ${howMany(gaps.spells, spellChoice.spells - gaps.spells, `magia ${level}`, `magias ${level}`)} ${of}`))
    }
  }
  if (choices.damageTypeChoice && !getFeatDamageType(feat, selections)) {
    out.push(task('abilities', `Escolher o tipo de dano ${of}`))
  }
  return out
}

function featChoicesPending(draft: CharacterDraft, featIds: string[]): CreatorPending[] {
  const choices = getFeatChoiceSlots(draft)
    .filter(slot => featIds.includes(slot.feat.id))
    .flatMap(featChoicePending)
  const repeated = getFeatRepeatedProficiencies(draft, featIds)
    .map(r => task('proficiencies', formatRepeatedProficiencyTask(draft, r)))
  return [...choices, ...repeated]
}

// ── Nome ────────────────────────────────────────────────────────────────────────

function namePending(draft: CharacterDraft): CreatorPending[] {
  return draft.name.trim().length > 0 ? [] : [task('name', 'Dar um nome ao personagem')]
}

// ── Raça ────────────────────────────────────────────────────────────────────────

function racePending(draft: CharacterDraft): CreatorPending[] {
  const race = draft.race ? (getRace(draft.race) ?? null) : null
  if (!race) return [task('race', 'Escolher a raça')]
  const subrace = draft.subrace ? (getSubrace(race, draft.subrace) ?? null) : null
  if (requiresSubrace(race) && !subrace) return [task('race', `Escolher a sub-raça de ${race.name}`)]

  const of = `da raça ${subrace?.name ?? race.name}`
  const choices = draft.raceChoices
  const out: CreatorPending[] = []
  /** O que falta de uma escolha que se conta (atributos, perícias, idiomas, ferramentas). */
  const count = (step: CreatorStep, total: number, chosen: number, one: string, many: string, after = '') => {
    if (total > chosen) out.push(task(step, `Escolher ${howMany(total - chosen, chosen, one, many)}${after} ${of}`))
  }
  for (const choice of getAllChoices(race, subrace)) {
    switch (choice.kind) {
      case 'ability':
        count('abilities', choice.count, choices.abilityBonuses?.length ?? 0, 'atributo', 'atributos', ` para o bônus de +${choice.value}`)
        break
      case 'skill':
        count('proficiencies', choice.count, choices.skills?.length ?? 0, 'perícia', 'perícias')
        break
      case 'language':
        count('proficiencies', choice.count, choices.languages?.length ?? 0, 'idioma', 'idiomas')
        break
      case 'tool':
        count('proficiencies', choice.count, choices.tools?.length ?? 0, 'ferramenta', 'ferramentas')
        break
      case 'cantrip': {
        if (!choices.cantrip) {
          out.push(task('spells', `Escolher o truque ${of}`))
          break
        }
        // O truque gravado tem de ser da lista que o traço dá (o Alto Elfo: de mago, pág. 24).
        const invalid = findInvalidRaceCantrip(choice, choices.cantrip)
        if (invalid) out.push(task('spells', invalidCantripTask(invalid, of)))
        break
      }
      case 'feat': {
        if (!choices.feat) {
          out.push(task('abilities', `Escolher o talento ${of}`))
          break
        }
        const feat = getFeat(choices.feat)
        const options = feat?.abilityIncrease
        if (options && options.length > 0 && (!choices.featAbility || !options.includes(choices.featAbility))) {
          out.push(task('abilities', `Escolher o atributo que ganha +1 do talento ${feat?.name ?? choices.feat}`))
        }
        break
      }
    }
  }
  for (const r of getRaceRepeatedProficiencies(draft)) out.push(task('proficiencies', formatRepeatedProficiencyTask(draft, r)))
  if (choices.feat) out.push(...featChoicesPending(draft, [choices.feat]))
  return out
}

/**
 * "Trocar Raio de Fogo da classe Clérigo (Domínio da Natureza): só valem os truques da lista de magias
 * de druida": o truque gravado fora da lista que a escolha dá (findInvalidRaceCantrip,
 * findInvalidSubclassCantrip). O texto que não é magia (o campo livre de antes do seletor) vai entre aspas.
 */
function invalidCantripTask(invalid: InvalidCantrip, of: string): string {
  const name = getSpell(invalid.value)?.name ?? `“${invalid.value}”`
  return `Trocar ${name} ${of}: só valem os truques ${invalid.list}`
}

// ── Classe ──────────────────────────────────────────────────────────────────────

/** A ferramenta à escolha pela categoria: as da classe (`ToolChoiceSource`) e as do antecedente. */
const TOOL_WORDS: Record<ToolChoiceSource | BackgroundToolChoice['from'], [string, string]> = {
  'musical-instrument': ['instrumento musical', 'instrumentos musicais'],
  artisan: ['ferramenta de artesão', 'ferramentas de artesão'],
  'any-tool': ['ferramenta de artesão ou instrumento musical', 'ferramentas de artesão ou instrumentos musicais'],
  'gaming-set': ['conjunto de jogos', 'conjuntos de jogos'],
}

/** O nome de uma escolha de ferramenta por tipo, no singular e no plural: "conjunto de jogos". */
export function toolWords(from: ToolChoiceSource | BackgroundToolChoice['from']): [string, string] {
  return TOOL_WORDS[from]
}

/**
 * "o Arquétipo Marcial do Guerreiro", "a Tradição Arcana do Mago": o artigo pelo gênero da palavra,
 * e sem a classe quando o nome já a diz ("o Colégio de Bardo", "o Conclave do Patrulheiro").
 */
function subclassLabel(cls: GameClass): string {
  const label = SUBCLASS_LABEL[cls.id] ?? 'subclasse'
  const feminine = /^(Tradição|Origem|subclasse)/.test(label)
  return `${feminine ? 'a' : 'o'} ${label}${label.includes(cls.name) ? '' : ` do ${cls.name}`}`
}

function gainedAt(level: number): string {
  return `(ganho no ${ordinal(level)} nível)`
}

/** "em Invocações Místicas"; o rótulo que já diz "Opções de…" vira "de Metamágica" ("2 opções de Metamágica"). */
function slotPlace(label: string): string {
  return label.startsWith('Opções de ') ? `de ${label.slice('Opções de '.length)}` : `em ${label}`
}

/** O que falta numa classe da ficha, no nível que ela tem — espelha isClassStepComplete. */
function classEntryPending(cls: GameClass, choices: ClassChoiceSelections, level: number, multiclass: boolean): CreatorPending[] {
  const out: CreatorPending[] = []
  const ofClass = `da classe ${cls.name}`

  const skillCount = multiclass ? (cls.multiclassProficiencies.skills?.count ?? 0) : cls.skillChoices.count
  const skillDiff = skillCount - choices.skills.length
  if (skillDiff > 0) out.push(task('proficiencies', `Escolher ${howMany(skillDiff, choices.skills.length, 'perícia', 'perícias')} ${ofClass}`))
  if (skillDiff < 0) {
    out.push(task('proficiencies', `Desmarcar ${plural(-skillDiff, 'perícia', 'perícias')} ${ofClass}: ${multiclass ? 'na multiclasse, ' : ''}a classe dá ${skillCount}`))
  }

  const toolChoices = getClassToolChoices(cls, multiclass)
  const missingTools = toolChoices.reduce((sum, c) => sum + c.count, 0) - choices.tools.length
  const [oneTool, manyTools] = toolChoices.length === 1 ? toolWords(toolChoices[0].from) : ['ferramenta', 'ferramentas']
  if (missingTools > 0) {
    out.push(task('proficiencies', `Escolher ${howMany(missingTools, choices.tools.length, oneTool, manyTools)} ${ofClass}`))
  }
  for (const id of getClassToolsOutOfList(cls, choices.tools, multiclass)) {
    out.push(task('proficiencies', toolChoices.length === 0
      ? `Desmarcar ${getToolName(id)} ${ofClass}: a classe não dá ferramenta à escolha`
      : `Trocar ${getToolName(id)} ${ofClass}: só valem ${manyTools}`))
  }

  const fightingStyles = getClassFightingStyleOptions(cls, level)
  if (fightingStyles.length > 0 && !fightingStyles.some(s => s.id === choices.fightingStyle)) {
    out.push(task('class', `Escolher o Estilo de Luta do ${cls.name} ${gainedAt(cls.fightingStyleGrant?.level ?? 1)}`))
  }

  if (cls.subclassLevel <= level) {
    const subclass = choices.subclass ? cls.subclasses.find(s => s.id === choices.subclass) : undefined
    if (!choices.subclass) {
      out.push(task('class', `Escolher ${subclassLabel(cls)} ${gainedAt(cls.subclassLevel)}`))
    } else if (subclass?.extras) {
      const { extras } = subclass
      const picked = choices.subclassExtras
      const ofSubclass = `da classe ${cls.name} (${subclass.name})`
      const skillsNeeded = (extras.expertiseSkills?.count ?? 0) + (extras.skillChoice?.count ?? 0)
      const skillsChosen = (picked.skills ?? []).length
      if (skillsNeeded > skillsChosen) {
        out.push(task('proficiencies', `Escolher ${howMany(skillsNeeded - skillsChosen, skillsChosen, 'perícia', 'perícias')} ${ofSubclass}`))
      }
      const languagesChosen = (picked.languages ?? []).length
      if (extras.languages && extras.languages.count > languagesChosen) {
        out.push(task('proficiencies', `Escolher ${howMany(extras.languages.count - languagesChosen, languagesChosen, 'idioma', 'idiomas')} ${ofSubclass}`))
      }
      const toolsChosen = (picked.tools ?? []).length
      if (extras.toolChoice && extras.toolChoice.count > toolsChosen) {
        const [one, many] = toolWords(extras.toolChoice.from)
        out.push(task('proficiencies', `Escolher ${howMany(extras.toolChoice.count - toolsChosen, toolsChosen, one, many)} ${ofSubclass}`))
      }
      if (extras.cantripChoice && !picked.cantrip) out.push(task('spells', `Escolher o truque ${ofSubclass}`))
      // E da lista da subclasse (o Acólito da Natureza: de druida, pág. 69).
      const invalidCantrip = findInvalidSubclassCantrip(cls, choices, level)
      if (invalidCantrip) out.push(task('spells', invalidCantripTask(invalidCantrip, ofSubclass)))
    }
  }

  const expertiseMissing = getExpertiseCount(cls, level) - choices.expertiseItems.length
  const expertise = `${getExpertiseFeatureName(cls)} ${ofClass}`
  if (expertiseMissing > 0) {
    const what = howMany(expertiseMissing, choices.expertiseItems.length, 'perícia', 'perícias')
    out.push(task('proficiencies', `Escolher ${what} para a ${expertise} (bônus dobrado)`))
  } else if (expertiseMissing < 0) {
    const what = plural(-expertiseMissing, 'perícia', 'perícias')
    out.push(task('proficiencies', `Desmarcar ${what} da ${expertise}: ${describeExpertiseLimit(cls, level)}`))
  }

  for (const slot of getProgressionSlotsUpToLevel(cls.id, choices.subclass, level, choices.progressionChoices)) {
    const picked = (choices.progressionChoices[slot.id] ?? []).length
    const where = `${slotPlace(slot.label)} do ${cls.name}`
    if (picked < slot.count) {
      out.push(task('class', `Escolher ${howMany(slot.count - picked, picked, 'opção', 'opções')} ${where} ${gainedAt(slot.level)}`))
    } else if (picked > slot.count) {
      out.push(task('class', `Desmarcar ${plural(picked - slot.count, 'opção', 'opções')} ${where} (${ordinal(slot.level)} nível): o máximo é ${slot.count}`))
    }
  }

  for (const issue of getSecretSpellIssues(cls.id, choices.subclass, level, choices.progressionChoices)) {
    out.push(task('class', secretSpellIssueTask(cls.name, issue)))
  }

  for (const { slot, option, required } of getUnmetPickRequirements(cls.id, choices.subclass, level, choices.progressionChoices)) {
    const orChoose = required.slotLabel ? `, ou escolher ${required.name} em ${required.slotLabel}` : ''
    out.push(task('class', `Trocar ${option.name}, que ${describeRequiredPick(required)}, em ${slot.label} do ${cls.name}${orChoose}`))
  }

  return out
}

/** O problema nos Segredos Mágicos (getSecretSpellIssues), com o que trocar. */
function secretSpellIssueTask(className: string, issue: SecretSpellIssue): string {
  if (issue.kind === 'above-level') {
    const name = getSpell(issue.spellId)?.name ?? issue.spellId
    const what = `${name} (${ordinal(issue.spellLevel)} nível) em ${issue.slotLabel} do ${className}`
    return issue.maxLevel === 0
      ? `Trocar ${what}: ali só entram truques`
      : `Trocar ${what}: você conjura até o ${ordinal(issue.maxLevel)} nível`
  }
  const names = joinAnd(issue.cantrips.map(id => getSpell(id)?.name ?? id))
  return `Trocar ${issue.excess === 1 ? 'um' : issue.excess} dos truques em Segredos Mágicos do ${className} por magia de 1º nível ou mais: `
    + `são ${issue.cantrips.length} truques (${names}), e a coluna Truques Conhecidos tem ${issue.max}`
}

/**
 * As perícias e ferramentas que uma classe escolheu e outra fonte já dá, e a Especialização dela
 * que deixou de valer.
 */
function classRepeatedPending(draft: CharacterDraft, classId: string): CreatorPending[] {
  return [
    ...getClassRepeatedProficiencies(draft, classId).map(r => task('proficiencies', formatRepeatedProficiencyTask(draft, r))),
    ...getStaleExpertise(draft, classId).map(s => task('proficiencies', staleExpertiseTask(s))),
  ]
}

/** "Trocar Atletismo na Especialização da classe Ladino: você não tem proficiência em Atletismo". */
function staleExpertiseTask(stale: StaleExpertise): string {
  const cls = getClass(stale.classId)
  const where = cls ? `na ${getExpertiseFeatureName(cls)} da classe ${cls.name}` : 'na Especialização'
  switch (stale.reason) {
    case 'not-proficient':
      return `Trocar ${stale.name} ${where}: você não tem proficiência em ${stale.name}`
    case 'doubled':
      return `Trocar ${stale.name} ${where}: a classe ${stale.doubledBy} já dobra o bônus de ${stale.name}, e ele só dobra uma vez (p. 175)`
    case 'not-eligible':
      return `Trocar ${stale.name} ${where}: ${cls?.expertise?.includesThievesTools ? 'ela vale para perícias e para as ferramentas de ladrão' : 'ela é só de perícias'}`
  }
}

function classPending(draft: CharacterDraft): CreatorPending[] {
  const cls = draft.class ? (getClass(draft.class) ?? null) : null
  if (!cls) return [task('class', 'Escolher a classe')]
  const out = [
    ...classEntryPending(cls, draft.classChoices, getPrimaryLevel(draft), false),
    ...classRepeatedPending(draft, cls.id),
  ]
  if (getAdditionalLevelsUsed(draft) > draft.level - 1) {
    out.push(task('class', `Reduzir os níveis das classes adicionais: somados aos da primeira classe, passam do nível ${draft.level} do personagem`))
  }
  for (const entry of draft.additionalClasses) {
    const ec = getClass(entry.classId)
    if (!ec) out.push(task('class', `Remover a classe adicional desconhecida (${entry.classId})`))
    else out.push(...classEntryPending(ec, entry.classChoices, entry.level, true), ...classRepeatedPending(draft, ec.id))
  }
  for (const id of getRepeatedFightingStyles(draft)) {
    const name = FIGHTING_STYLES.find(s => s.id === id)?.name ?? id
    out.push(task('class', `Trocar um dos Estilos de Luta ${name}: o mesmo estilo não vale duas vezes (p. 85)`))
  }
  return out
}

// ── Atributos ───────────────────────────────────────────────────────────────────

function abilitiesPending(draft: CharacterDraft): CreatorPending[] {
  // Sem método, a etapa já mostra o arranjo padrão marcado (fluxos F2, passo 6): o que falta é distribuí-lo.
  const method = draft.abilityMethod ?? 'standard-array'
  const empty = ALL_ABILITY_SCORES.filter(a => draft.abilityScores[a] === null)
  if (empty.length > 0) {
    if (method === 'standard-array') return [task('abilities', `Distribuir ${plural(empty.length, 'valor', 'valores')} do arranjo padrão`)]
    if (method === 'roll') {
      return [task('abilities', draft.rolledValues.length !== 6
        ? 'Rolar os seis valores dos atributos'
        : `Atribuir ${plural(empty.length, 'valor rolado', 'valores rolados')}`)]
    }
    return [task('abilities', `Preencher ${joinAnd(empty.map(a => ABILITY_LABELS[a].long))}`)]
  }
  // Os seis com valor e sem método (o arquivo com um método que este app não conhece): a etapa só
  // fecha com o método, como no `isAbilitiesStepComplete`, e um toque no método o grava.
  if (!draft.abilityMethod) return [task('abilities', 'Escolher como gerar os atributos')]
  const scores = draft.abilityScores as Record<AbilityScore, number>
  const nums = ALL_ABILITY_SCORES.map(a => scores[a])

  if (method === 'standard-array') {
    const sorted = [...nums].sort((a, b) => b - a)
    return sorted.every((v, i) => v === STANDARD_ARRAY[i])
      ? []
      : [task('abilities', `Usar cada valor do arranjo padrão (${STANDARD_ARRAY.join(', ')}) uma vez`)]
  }
  if (method === 'point-buy') {
    const out: CreatorPending[] = []
    if (!nums.every(s => s >= 8 && s <= 15)) out.push(task('abilities', 'Deixar cada atributo entre 8 e 15 na compra de pontos'))
    const remaining = getRemainingPoints(scores)
    if (remaining > 0) {
      const left = remaining === 1 ? 'o ponto que sobra' : `os ${remaining} pontos que sobram`
      out.push(task('abilities', `Gastar ${left} da compra (são ${POINT_BUY_TOTAL})`))
    }
    if (remaining < 0) {
      out.push(task('abilities', `Tirar ${plural(-remaining, 'ponto', 'pontos')} da compra, que passou do limite de ${POINT_BUY_TOTAL}`))
    }
    return out
  }
  if (method === 'roll') {
    if (draft.rolledValues.length !== 6) return [task('abilities', 'Rolar os seis valores dos atributos')]
    const rolled = [...draft.rolledValues].sort((a, b) => a - b)
    const assigned = [...nums].sort((a, b) => a - b)
    return rolled.every((v, i) => v === assigned[i]) ? [] : [task('abilities', 'Atribuir cada valor rolado a um atributo')]
  }
  if (method === 'custom') {
    return nums.every(s => s >= CUSTOM_MIN && s <= CUSTOM_MAX)
      ? []
      : [task('abilities', `Deixar cada atributo entre ${CUSTOM_MIN} e ${CUSTOM_MAX} no modo livre`)]
  }
  return []
}

// ── Aprimoramentos (na etapa Atributos) ───────────────────────────────────────────

function improvementsPending(draft: CharacterDraft): CreatorPending[] {
  const out: CreatorPending[] = []
  const entries = allClassEntries(draft)
  const reached: (AsiChoice | undefined)[] = []
  // O mesmo talento num segundo espaço: a ficha guarda um só, e o espaço sumiria sem aviso.
  const repeated = getRepeatedFeatSlots(draft)
  for (const entry of entries) {
    const className = entries.length > 1 ? ` (${getClass(entry.classId)?.name ?? entry.classId})` : ''
    const levels = getReachedAsiLevels(entry.classId, entry.level)
    const slots = getAsiSlotCount(entry.classId, entry.level)
    for (let i = 0; i < slots; i++) {
      const choice = entry.asiChoices[i]
      const where = `no Incremento do ${ordinal(levels[i] ?? i + 1)} nível${className}`
      const again = repeated.find(r => r.classId === entry.classId && r.slot === i)
      if (again) {
        const name = getFeat(again.featId)?.name ?? again.featId
        out.push(task('abilities', `Trocar o talento ${name} ${where}: ele já está na ficha, e ${getRepeatedFeatRule(again.featId)}`))
      }
      if (choice && isAsiChoiceComplete(choice)) {
        reached.push(choice)
        continue
      }
      if (!choice || (choice.kind === 'feat' && !choice.featId)) {
        out.push(task('abilities', `Escolher +2 em atributos ou um talento ${where}`))
      } else if (choice.kind === 'feat') {
        out.push(task('abilities', `Escolher o atributo que ganha +1 do talento ${getFeat(choice.featId)?.name ?? choice.featId} ${where}`))
      } else {
        out.push(task('abilities', `Distribuir os 2 pontos ${where}`))
      }
      reached.push(choice)
    }
  }

  const featIds = reached
    .filter(c => c?.kind === 'feat')
    .map(c => (c as { featId: string }).featId)
  out.push(...featChoicesPending(draft, featIds))

  const complete = reached.filter((c): c is AsiChoice => !!c && isAsiChoiceComplete(c))
  const racial = getRacialBonuses(draft)
  const asi = getAsiBonuses(complete)
  for (const ab of ALL_ABILITY_SCORES) {
    const baseWithRacial = (draft.abilityScores[ab] ?? 10) + racial[ab]
    const total = baseWithRacial + asi[ab]
    if (total > Math.max(20, baseWithRacial)) {
      out.push(task('abilities', `Redistribuir os incrementos: ${ABILITY_LABELS[ab].long} passaria de 20 (${total})`))
    }
  }
  return out
}

// ── Magias ──────────────────────────────────────────────────────────────────────

const LIST_NOUNS: Record<SpellChoiceOverflow['list'], [string, string]> = {
  cantrips: ['truque', 'truques'],
  known: ['magia conhecida', 'magias conhecidas'],
  prepared: ['magia preparada', 'magias preparadas'],
  spellbook: ['magia do grimório', 'magias do grimório'],
}

/**
 * Mais magias que o teto da coluna (getSpellStepOverflows). Os Segredos Mágicos que ocupam vaga
 * entram na conta: a de magias é a da p. 54; a de truques, decisão do usuário (2026-10-25).
 */
function overflowTask(o: SpellChoiceOverflow): string {
  const [one, many] = LIST_NOUNS[o.list]
  const secrets = o.fromSecrets > 0
    ? ` com ${plural(o.fromSecrets, 'Segredo Mágico', 'Segredos Mágicos')}${o.list === 'cantrips' ? '' : ' (p. 54)'}`
    : ''
  return `Desmarcar ${plural(o.excess, one, many)} da classe ${o.label}: são ${o.chosen}${secrets}, e o máximo é ${o.max}`
}

function spellEntryPending(entry: ClassEntry, finalScores: ReturnType<typeof getFinalAbilityScores>): CreatorPending[] {
  const cls = getClass(entry.classId) ?? null
  const subclassId = entry.classChoices.subclass
  const casting = getEntrySpellcasting(cls, subclassId)
  if (!cls || !casting || !isActiveCaster(cls, entry.level, subclassId)) return []

  const sc = casting.spellcasting
  const choices = entry.spellChoices
  const secrets = getKnownColumnSecrets(cls.id, subclassId, entry.level, entry.classChoices.progressionChoices)
  const of = `da classe ${casting.label}`
  const out: CreatorPending[] = []

  const cantrips = getCantripColumn(casting, entry.level, choices, secrets)
  const cantripsMissing = cantrips.total - cantrips.chosen - cantrips.fromSecrets
  if (cantrips.total > 0 && cantripsMissing > 0) {
    out.push(task('spells', `Escolher ${howMany(cantripsMissing, cantrips.chosen + cantrips.fromSecrets, 'truque', 'truques')} ${of}`))
  }

  if (sc.type === 'known') {
    const needed = getSpellsKnownCount(casting.casterId, entry.level) || sc.spellsAtLevel1
    const fromSecrets = secrets.spells.filter(id => !choices.spells.includes(id)).length
    const missing = needed - choices.spells.length - fromSecrets
    if (needed > 0 && missing > 0) {
      out.push(task('spells', `Escolher ${howMany(missing, choices.spells.length + fromSecrets, 'magia', 'magias')} ${of}`))
    }
  }

  if (sc.type === 'hybrid') {
    const missing = getWizardSpellbookSize(entry.level) - choices.spells.length
    if (missing > 0) out.push(task('spells', `Escolher ${howMany(missing, choices.spells.length, 'magia', 'magias')} para o grimório ${of}`))
  }

  // As preparadas: o número do livro, com a conta (o modificador + o nível na classe, a metade no
  // paladino; p. 65, 73 e 110; cada classe da multiclasse à parte, p. 166). Decisão do dono de 2026-12-10.
  const prepared = getPreparedSpellShortfall(casting, entry.level, choices, finalScores)
  if (prepared) {
    out.push(task('spells', `Preparar ${howMany(prepared.missing, prepared.chosen, 'magia', 'magias')} ${of}: ${prepared.formula}`))
  } else if (sc.type === 'prepared' && choices.spells.length < 1) {
    out.push(task('spells', `Preparar ao menos 1 magia ${of}`))
  }

  const school = getSchoolRestrictionStatus(sc, entry.level, choices.spells)
  if (school && school.freeUsed > school.freeSlots) {
    const excess = school.freeUsed - school.freeSlots
    const may = `${school.freeSlots} ${school.freeSlots === 1 ? 'pode' : 'podem'}`
    out.push(task('spells', `Trocar ${plural(excess, 'magia', 'magias')} fora de ${joinAnd(school.schools)} ${of}: só ${may} ser de outra escola`))
  }
  return out
}

function spellsPending(draft: CharacterDraft): CreatorPending[] {
  const finalScores = getFinalAbilityScores(draft)
  const overflows = getSpellStepOverflows(getCasterEntries(draft), finalScores)
  return [
    ...allClassEntries(draft).flatMap(entry => spellEntryPending(entry, finalScores)),
    ...overflows.map(o => task('spells', overflowTask(o))),
  ]
}

/**
 * Há o que escolher na etapa Magias: a conjuração de uma classe, o truque da raça ou da subclasse,
 * as magias de um talento. É o que faz a etapa aparecer (getCreatorSteps).
 */
export function hasSpellChoices(draft: CharacterDraft): boolean {
  if (getCasterEntries(draft).length > 0) return true
  const race = draft.race ? getRace(draft.race) : undefined
  const subrace = race && draft.subrace ? (getSubrace(race, draft.subrace) ?? null) : null
  if (race && getAllChoices(race, subrace).some(c => c.kind === 'cantrip')) return true
  const subclassCantrip = allClassEntries(draft).some(entry => {
    const cls = getClass(entry.classId)
    const subclassId = entry.classChoices.subclass
    if (!cls || !subclassId || cls.subclassLevel > entry.level) return false
    return !!cls.subclasses.find(s => s.id === subclassId)?.extras?.cantripChoice
  })
  return subclassCantrip || getFeatChoiceSlots(draft).some(slot => !!slot.choices.spellChoice)
}

// ── Antecedente ─────────────────────────────────────────────────────────────────

function backgroundPending(draft: CharacterDraft): CreatorPending[] {
  const background = draft.background ? (getBackground(draft.background) ?? null) : null
  if (!background) return [task('background', 'Escolher o antecedente')]
  const choices = draft.backgroundChoices
  const of = `do antecedente ${background.name}`
  const out: CreatorPending[] = []

  const toolChoices = background.choices.filter((c): c is BackgroundToolChoice => c.kind === 'tool-choice')
  const toolsChosen = choices.tools?.length ?? 0
  const toolsMissing = toolChoices.reduce((sum, c) => sum + c.count, 0) - toolsChosen
  if (toolsMissing > 0) {
    const [one, many] = toolChoices.length === 1 ? toolWords(toolChoices[0].from) : ['ferramenta', 'ferramentas']
    out.push(task('proficiencies', `Escolher ${howMany(toolsMissing, toolsChosen, one, many)} ${of}`))
  }
  for (const r of getBackgroundRepeatedProficiencies(draft)) out.push(task('proficiencies', formatRepeatedProficiencyTask(draft, r)))

  const languagesNeeded = background.choices
    .filter((c): c is Extract<BackgroundChoice, { kind: 'language-choice' }> => c.kind === 'language-choice')
    .reduce((sum, c) => sum + c.count, 0)
  const languagesChosen = choices.languages?.length ?? 0
  if (languagesNeeded > languagesChosen) {
    out.push(task('proficiencies', `Escolher ${howMany(languagesNeeded - languagesChosen, languagesChosen, 'idioma', 'idiomas')} ${of}`))
  }

  for (const item of getBackgroundItemChoices(background)) {
    if (getChosenBackgroundItem(item, choices) === null) out.push(task('equipment', `Escolher o item ${of}: ${item.label}`))
  }
  return out
}

// ── Equipamento ─────────────────────────────────────────────────────────────────

function equipmentPending(draft: CharacterDraft): CreatorPending[] {
  const { equipment } = draft
  // Sem método, a etapa já mostra o equipamento inicial marcado (fluxos F2, passo 9): o que falta são
  // as escolhas dele.
  const method = equipment.method ?? 'standard'
  if (method === 'wealth') return equipment.rolledGold === null ? [task('equipment', 'Rolar o ouro inicial')] : []
  const cls = draft.class ? getClass(draft.class) : undefined
  if (!cls) return [task('equipment', 'Escolher a classe, de onde vem o equipamento inicial')]
  const quoted = (option: Parameters<typeof describeEquipmentOption>[0]) => `“${describeEquipmentOption(option)}”`
  const choices = cls.startingEquipment.choices.flatMap((choice, idx) => {
    const resolution = equipment.classResolutions[idx]
    if (isChoiceResolved(choice, resolution)) return []
    // A escolha de uma opção só ("Qualquer arma simples") já é essa opção: falta o que vem dentro dela.
    const option = resolution && resolution.optionIndex >= 0
      ? choice.options[resolution.optionIndex]
      : choice.options.length === 1 ? choice.options[0] : undefined
    if (!option) return [task('equipment', `Escolher entre ${joinAnd(choice.options.map(quoted))}`)]
    return [task('equipment', `Escolher o que falta em ${quoted(option)}`)]
  })
  // As escolhas feitas e sem método (o arquivo que tem as escolhas, mas não o método): a etapa só
  // fecha com ele, como no `isEquipmentStepComplete`, e o toque no marcado o grava.
  if (choices.length === 0 && !equipment.method) return [task('equipment', 'Escolher entre o equipamento da classe e o ouro inicial')]
  // A opção "se for proficiente" escolhida sem a proficiência (o martelo de guerra e a cota de malha do
  // clérigo, p. 64): fica marcada, e a etapa pede a troca. Só no método padrão (getUnavailableEquipmentChoices).
  const unavailable = getUnavailableEquipmentChoices(draft).map(({ choiceIndex, reason }) => {
    const option = cls.startingEquipment.choices[choiceIndex].options[equipment.classResolutions[choiceIndex].optionIndex]
    return task('equipment', `Trocar ${quoted(option)}: ${reason}`)
  })
  return [...choices, ...unavailable]
}

// ── Revisão (pré-requisito de multiclasse) ───────────────────────────────────────

function reviewPending(draft: CharacterDraft): CreatorPending[] {
  if (!isMulticlassed(draft)) return []
  const scores = getFinalAbilityScores(draft)
  return allClassEntries(draft).flatMap(entry => {
    const cls = getClass(entry.classId)
    if (!cls) return [task('review', `Remover a classe desconhecida (${entry.classId})`)]
    return meetsMulticlassPrereq(cls, scores)
      ? []
      : [task('review', `Ajustar os atributos ou as classes: ${cls.name} exige ${describeMulticlassPrereq(cls)} para multiclassar (p. 163)`)]
  })
}

// ── API ─────────────────────────────────────────────────────────────────────────

/**
 * As pendências de uma área do draft, cada uma com a etapa onde se resolve. Exportado para o
 * teste: vazio exatamente quando `isStepComplete` aprova a área.
 */
export function getAreaPending(draft: CharacterDraft, area: DraftArea): CreatorPending[] {
  switch (area) {
    case 'name': return namePending(draft)
    case 'race': return racePending(draft)
    case 'class': return classPending(draft)
    case 'abilities': return abilitiesPending(draft)
    case 'improvements': return improvementsPending(draft)
    case 'spells': return spellsPending(draft)
    case 'background': return backgroundPending(draft)
    case 'equipment': return equipmentPending(draft)
    case 'review': return reviewPending(draft)
  }
}

/**
 * Tudo o que falta na ficha, etapa a etapa, na ordem do criador (com o da Revisão). Dentro da
 * etapa, na ordem das áreas de `CREATOR_STEP_AREAS`; a mesma tarefa de duas áreas (o talento
 * do Humano Variante também escolhido num Incremento) entra uma vez.
 */
export function getCreatorPending(draft: CharacterDraft): CreatorPending[] {
  const byArea = new Map(WIZARD_STEPS.map(area => [area, getAreaPending(draft, area)] as const))
  return CREATOR_STEPS.flatMap(step => {
    const listed = CREATOR_STEP_AREAS[step]
    const areas = [...listed, ...WIZARD_STEPS.filter(area => !listed.includes(area))]
    const texts = areas.flatMap(area => (byArea.get(area) ?? []).filter(p => p.step === step).map(p => p.text))
    return [...new Set(texts)].map(text => task(step, text))
  })
}

/** O que falta numa etapa, nas frases prontas. */
export function getCreatorStepPending(draft: CharacterDraft, step: CreatorStep): string[] {
  return getCreatorPending(draft).filter(p => p.step === step).map(p => p.text)
}

/** Etapa completa: sem pendência. A Revisão completa é o portão do "Concluir". */
export function isCreatorStepComplete(draft: CharacterDraft, step: CreatorStep): boolean {
  return getCreatorStepPending(draft, step).length === 0
}

/**
 * As etapas que a ficha mostra, na ordem. Só Magias é condicional: aparece com algo a escolher
 * nela, ou com pendência (que nunca fica escondida). `pending`: o `getCreatorPending` da ficha,
 * quando quem chama já o tem.
 */
export function getCreatorSteps(draft: CharacterDraft, pending: readonly CreatorPending[] = getCreatorPending(draft)): CreatorStep[] {
  return CREATOR_STEPS.filter(step => step !== 'spells' || hasSpellChoices(draft) || pending.some(p => p.step === 'spells'))
}

/**
 * As etapas com pendência antes da Revisão. Sem nenhuma, a ficha pode jogar: o pré-requisito de
 * multiclasse, da Revisão, é outro portão (como `getMissingSteps`).
 */
export function getCreatorMissingSteps(draft: CharacterDraft): CreatorStep[] {
  const pending = getCreatorPending(draft)
  const missing = new Set(pending.map(p => p.step))
  return getCreatorSteps(draft, pending).filter(step => step !== 'review' && missing.has(step))
}

/**
 * A etapa em que abre a ficha que chega de fora (o arquivo importado, a cópia de segurança): a
 * primeira com pendência antes da Revisão, na ordem do criador, ou a Revisão, sem nenhuma.
 */
export function getResumeStep(draft: CharacterDraft): CreatorStep {
  return getCreatorMissingSteps(draft)[0] ?? 'review'
}

/**
 * A etapa está feita: sem pendência e com o que ela precisa já escolhido. As perícias pedem a
 * classe e o antecedente, que sempre dão alguma; o equipamento, a classe. Sem isso, a lista de
 * etapas começava com etapas "feitas" antes de haver ficha. `pending`: como em `getCreatorSteps`.
 */
export function isCreatorStepDone(
  draft: CharacterDraft,
  step: CreatorStep,
  pending: readonly CreatorPending[] = getCreatorPending(draft),
): boolean {
  const cls = draft.class ? getClass(draft.class) : undefined
  const background = draft.background ? getBackground(draft.background) : undefined
  if (step === 'proficiencies' && !(cls && background)) return false
  if (step === 'equipment' && !cls) return false
  return !pending.some(p => p.step === step)
}
