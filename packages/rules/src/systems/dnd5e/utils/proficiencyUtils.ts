import type { CharacterDraft, ClassEntry, WizardStep } from '../types/character'
import type { ClassChoiceSelections, ArmorProficiency } from '../types/class'
import type { AbilityScore } from '../types/race'
import type { Armor, ArmorCategory, EquipmentOption, Tool, Weapon } from '../types/equipment'
import {
  getRace, getSubrace, getRaceGrantedSkills, getRaceGrantedTools,
  getEffectiveGrantedProficiencies, getLanguageName, isExoticLanguage,
} from './raceUtils'
import {
  getClass, getSubclass, getExpertiseCount, getExpertiseFeatureName, getExpertiseOptions, getSpellcastingSource,
} from './classUtils'
import { allClassEntries } from './multiclassUtils'
import { getBackground, resolveBackgroundItems, getSkillName, getToolName } from './backgroundUtils'
import { getFeat } from './featUtils'
import {
  getArmor, getWeaponById, ALL_WEAPONS, getCarriedToolIds, getToolEquivalent, getItemName,
  getToolById,
} from './equipmentUtils'
import {
  getFeatArmorProficiencies, getFeatWeaponProficiencies, getFeatSavingThrows,
  getClassFeatureSavingThrows,
  getFeatSelectionsByFeat, getFeatGrantedLanguages,
  getCheckProficiencyBonus, getPassiveScoreBonus, type CheckProficiency,
  getHalfProficiencySources, getBestHalfProficiencySource, getSessionArmor,
} from './sheetEffects'
import { NO_SESSION, type SheetSession } from '../types/session'
import {
  calculateModifier, getProficiencyBonus, ALL_ABILITY_SCORES, ABILITY_LABELS,
} from './abilityScoreUtils'

/**
 * Deduplicação de proficiências entre raça, classe e antecedente (PHB 2014).
 * Regra do livro: ao ganhar uma proficiência que já se possui de outra fonte,
 * escolhe-se outra do mesmo tipo. Aqui centralizamos, por fonte, as perícias e
 * ferramentas concedidas (fixas + escolhidas), para os pickers oferecerem só o
 * que ainda não se tem e a ficha refletir todas as proficiências reais. O que
 * chega repetido depois (antecedente ou raça trocados, ficha antiga) não é
 * apagado: vira pendência da etapa dona da escolha (getRepeatedProficiencies).
 */
export type ProficiencySource = 'race' | 'class' | 'background'

const ALL_SOURCES: ProficiencySource[] = ['race', 'class', 'background']

/**
 * Um ponto de escolha DENTRO da classe. A lista base da classe e os extras da subclasse são
 * concessões independentes — e, na multiclasse, cada classe tem as suas —, então cada uma é um
 * slot próprio: sem isso um bardo do Colégio do Conhecimento poderia pegar a mesma perícia na
 * lista da classe e de novo nas três do colégio.
 */
export type ClassSlot = { classId: string; part: 'base' | 'subclass' }

function uniq(ids: string[]): string[] {
  return [...new Set(ids)]
}

/**
 * Classe primária + adicionais da multiclasse, cada uma com suas escolhas. `initial` marca a classe
 * inicial: só ela dá as proficiências iniciais completas; as outras, o subconjunto da p. 164.
 */
function classEntries(draft: CharacterDraft): { classId: string; choices: ClassChoiceSelections; initial: boolean }[] {
  const primary = draft.class ? [{ classId: draft.class, choices: draft.classChoices, initial: true }] : []
  const extra = draft.additionalClasses.map(e => ({ classId: e.classId, choices: e.classChoices, initial: false }))
  return [...primary, ...extra]
}

/**
 * Ferramenta fixa da classe: a da classe inicial (druida: Kit de Herbalismo) ou, na classe
 * adicional, a das Proficiências de Multiclasse (p. 164: o ladino dá as ferramentas de ladrão; o
 * druida, nenhuma).
 */
function classFixedTools(classId: string, initial: boolean): string[] {
  const cls = getClass(classId)
  if (!cls) return []
  return initial ? cls.toolProficiencies.granted : cls.multiclassProficiencies.tools
}

function subclassExtrasOf(classId: string, choices: ClassChoiceSelections) {
  const cls = getClass(classId)
  if (!cls || !choices.subclass) return null
  return getSubclass(cls, choices.subclass)?.extras ?? null
}

// ── Concessões de perícia e ferramenta ─────────────────────────────────────────

/**
 * Quem concede uma perícia ou ferramenta. Cada slot de classe é um dono próprio (ver ClassSlot), e
 * cada talento também: são as unidades entre as quais a proficiência não se repete.
 */
export type ProficiencyOwner =
  | { kind: 'race' }
  | { kind: 'class'; slot: ClassSlot }
  | { kind: 'feat'; featId: string }
  | { kind: 'background' }

/**
 * Idioma não é proficiência no sentido da p. 127 (não há "escolha outro do mesmo tipo" para o fixo
 * repetido), mas o idioma ESCOLHIDO que outra fonte já dá segue a mesma regra da ficha: fica
 * marcado, com o aviso, até o jogador trocar (decisão do usuário, 2026-10-28).
 */
export type ProficiencyKind = 'skill' | 'tool' | 'language'

/** Uma perícia ou ferramenta concedida, com o dono e o jeito como chegou. */
type ProficiencyGrant = {
  id: string
  owner: ProficiencyOwner
  /** Escolhida num seletor — é a que se troca quando repete (p. 127). A fixa vem com a fonte. */
  chosen: boolean
  /**
   * Escolha que pode repetir o que o personagem já tem: as perícias do Domínio do Conhecimento
   * dobram o bônus, e dobrar uma perícia que você já tem é o ponto (p. 66).
   */
  mayRepeat?: boolean
}

function grantsOf(ids: string[], owner: ProficiencyOwner, chosen: boolean): ProficiencyGrant[] {
  return ids.map(id => ({ id, owner, chosen }))
}

function raceGrants(draft: CharacterDraft, kind: ProficiencyKind): ProficiencyGrant[] {
  const race = draft.race ? getRace(draft.race) : undefined
  if (!race) return []
  const subrace = draft.subrace ? (getSubrace(race, draft.subrace) ?? null) : null
  const owner: ProficiencyOwner = { kind: 'race' }
  if (kind === 'language') {
    return [...grantsOf(race.grantedLanguages, owner, false), ...grantsOf(draft.raceChoices.languages ?? [], owner, true)]
  }
  return kind === 'skill'
    ? [...grantsOf(getRaceGrantedSkills(race, subrace), owner, false), ...grantsOf(draft.raceChoices.skills ?? [], owner, true)]
    : [...grantsOf(getRaceGrantedTools(race, subrace), owner, false), ...grantsOf(draft.raceChoices.tools ?? [], owner, true)]
}

/** Por classe da multiclasse: a lista da classe (fixas + escolhidas) e os extras da subclasse. */
function classGrants(draft: CharacterDraft, kind: ProficiencyKind): ProficiencyGrant[] {
  return classEntries(draft).flatMap(({ classId, choices, initial }) => {
    const base: ProficiencyOwner = { kind: 'class', slot: { classId, part: 'base' } }
    const subclass: ProficiencyOwner = { kind: 'class', slot: { classId, part: 'subclass' } }
    const extras = subclassExtrasOf(classId, choices)
    if (kind === 'language') {
      // Idioma de classe só vem da subclasse: fixo (Dracônico da Linhagem Dracônica) ou à escolha
      // (os dois do Domínio do Conhecimento).
      return [
        ...grantsOf(extras?.grantedLanguages ?? [], subclass, false),
        ...grantsOf(choices.subclassExtras.languages ?? [], subclass, true),
      ]
    }
    if (kind === 'skill') {
      const doubled = extras?.expertiseSkills?.from ?? []
      return [
        ...grantsOf(choices.skills, base, true),
        ...(choices.subclassExtras.skills ?? []).map(id => ({ id, owner: subclass, chosen: true, mayRepeat: doubled.includes(id) })),
      ]
    }
    return [
      ...grantsOf(classFixedTools(classId, initial), base, false),
      ...grantsOf(choices.tools, base, true),
      ...grantsOf(extras?.grantedTools ?? [], subclass, false),
      ...grantsOf(choices.subclassExtras.tools ?? [], subclass, true),
    ]
  })
}

function backgroundGrants(draft: CharacterDraft, kind: ProficiencyKind): ProficiencyGrant[] {
  const bg = draft.background ? getBackground(draft.background) : undefined
  if (!bg) return []
  const owner: ProficiencyOwner = { kind: 'background' }
  if (kind === 'language') return grantsOf(draft.backgroundChoices.languages ?? [], owner, true)
  const substitutes = getBackgroundSubstitutes(draft)
  return kind === 'skill'
    ? [...grantsOf(bg.skillProficiencies, owner, false), ...grantsOf(substitutes.skills, owner, true)]
    : [
      ...grantsOf(bg.toolProficiencies, owner, false),
      ...grantsOf(draft.backgroundChoices.tools ?? [], owner, true),
      ...grantsOf(substitutes.tools, owner, true),
    ]
}

/**
 * Fixo × fixo (p. 127): a perícia ou ferramenta fixa do antecedente que a raça ou a classe também
 * dá fixa — o Meio-Orc e o Soldado com Intimidação, o druida e o Eremita com o Kit de Herbalismo.
 * Não há escolha a trocar (nada pendura), mas o livro deixa escolher outra do mesmo tipo no lugar:
 * cada uma abre uma substituta no antecedente. `source` é a outra fonte, pronta para a frase.
 */
export type BackgroundOverlap = { id: string; source: string }

export function getBackgroundFixedOverlaps(draft: CharacterDraft): { skills: BackgroundOverlap[]; tools: BackgroundOverlap[] } {
  const bg = draft.background ? getBackground(draft.background) : undefined
  if (!bg) return { skills: [], tools: [] }
  // Só as fixas de raça e classe: talento não dá perícia fixa, e as do antecedente são a outra ponta.
  const overlaps = (kind: ProficiencyKind, ids: string[]): BackgroundOverlap[] => {
    const fixed = [...raceGrants(draft, kind), ...classGrants(draft, kind)].filter(g => !g.chosen)
    return ids.flatMap(id => {
      const other = fixed.find(g => g.id === id)
      return other ? [{ id, source: describeOwner(draft, other.owner) }] : []
    })
  }
  return { skills: overlaps('skill', bg.skillProficiencies), tools: overlaps('tool', bg.toolProficiencies) }
}

/**
 * As substitutas que valem: as primeiras escolhidas, até quantas repetições fixas ainda existem.
 * Trocar de raça ou de classe e desfazer a repetição não apaga a escolha — ela só deixa de valer.
 */
export function getBackgroundSubstitutes(draft: CharacterDraft): { skills: string[]; tools: string[] } {
  const overlaps = getBackgroundFixedOverlaps(draft)
  return {
    skills: (draft.backgroundChoices.substituteSkills ?? []).slice(0, overlaps.skills.length),
    tools: (draft.backgroundChoices.substituteTools ?? []).slice(0, overlaps.tools.length),
  }
}

/** As escolhidas em talento (Perito, Poliglota), cada uma com o talento dono. */
function featGrants(draft: CharacterDraft, kind: ProficiencyKind): ProficiencyGrant[] {
  return getFeatSelectionsByFeat(draft, kind === 'skill' ? 'skills' : kind === 'tool' ? 'tools' : 'languages')
    .flatMap(({ featId, ids }) => grantsOf(ids, { kind: 'feat', featId }, true))
}

/** Todas as concessões de um tipo, na ordem da ficha: raça, classes, antecedente, talentos. */
function proficiencyGrants(draft: CharacterDraft, kind: ProficiencyKind): ProficiencyGrant[] {
  return [
    ...raceGrants(draft, kind),
    ...classGrants(draft, kind),
    ...backgroundGrants(draft, kind),
    ...featGrants(draft, kind),
  ]
}

function sameSlot(a: ClassSlot, b: ClassSlot): boolean {
  return a.classId === b.classId && a.part === b.part
}

function sameOwner(a: ProficiencyOwner, b: ProficiencyOwner): boolean {
  if (a.kind === 'class' && b.kind === 'class') return sameSlot(a.slot, b.slot)
  if (a.kind === 'feat' && b.kind === 'feat') return a.featId === b.featId
  return a.kind === b.kind
}

function idsWhere(grants: ProficiencyGrant[], keep: (owner: ProficiencyOwner) => boolean): string[] {
  return grants.filter(g => keep(g.owner)).map(g => g.id)
}

function bySource(grants: ProficiencyGrant[]): Record<ProficiencySource, string[]> {
  return {
    race: idsWhere(grants, o => o.kind === 'race'),
    class: idsWhere(grants, o => o.kind === 'class'),
    background: idsWhere(grants, o => o.kind === 'background'),
  }
}

// ── Consultas ──────────────────────────────────────────────────────────────────

export function getSkillsBySource(draft: CharacterDraft): Record<ProficiencySource, string[]> {
  return bySource(proficiencyGrants(draft, 'skill'))
}

export function getToolsBySource(draft: CharacterDraft): Record<ProficiencySource, string[]> {
  return bySource(proficiencyGrants(draft, 'tool'))
}

/** Perícias já concedidas por fontes DIFERENTES da informada, talentos inclusos (para excluir do picker). */
export function getExcludedSkills(draft: CharacterDraft, source: ProficiencySource): string[] {
  return uniq(idsWhere(proficiencyGrants(draft, 'skill'), o => o.kind !== source))
}

/** Ferramentas já concedidas por fontes DIFERENTES da informada, talentos inclusos (para excluir do picker). */
export function getExcludedTools(draft: CharacterDraft, source: ProficiencySource): string[] {
  return uniq(idsWhere(proficiencyGrants(draft, 'tool'), o => o.kind !== source))
}

function notThisClassSlot(slot: ClassSlot) {
  return (owner: ProficiencyOwner) => !(owner.kind === 'class' && sameSlot(owner.slot, slot))
}

/**
 * Perícias fora de alcance de UM slot de classe: raça, antecedente, talentos e todos os outros
 * slots de classe (a outra parte da mesma classe e as demais classes da multiclasse).
 */
export function getExcludedSkillsForClassSlot(draft: CharacterDraft, slot: ClassSlot): string[] {
  return uniq(idsWhere(proficiencyGrants(draft, 'skill'), notThisClassSlot(slot)))
}

/** Idem para ferramentas. */
export function getExcludedToolsForClassSlot(draft: CharacterDraft, slot: ClassSlot): string[] {
  return uniq(idsWhere(proficiencyGrants(draft, 'tool'), notThisClassSlot(slot)))
}

// ── Proficiência repetida ──────────────────────────────────────────────────────

/**
 * Uma perícia ou ferramenta escolhida que outra fonte já dá. O livro manda escolher outra (p. 127);
 * os seletores já escondem o que se tem, mas a outra fonte pode chegar depois (o antecedente
 * trocado, a raça trocada) ou vir de ficha antiga. A ficha não apaga a escolha: avisa e segura a
 * etapa dona dela até trocar.
 */
export type RepeatedProficiency = {
  kind: ProficiencyKind
  id: string
  /** O slot que escolheu: é ele que tem de trocar. */
  owner: ProficiencyOwner
  /** De onde mais a proficiência já vem, pronto para a frase: "do antecedente Marinheiro". */
  source: string
  /** Essa outra fonte, a que fica: a etapa dela avisa que causou a repetição (getRepetitionsCausedBy). */
  sourceOwner: ProficiencyOwner
}

/**
 * A ordem do wizard entre os donos (raça e o talento dela, classes, talentos dos Aprimoramentos,
 * antecedente). Entre duas escolhas repetidas, troca a que veio depois — a proficiência que se
 * "ganharia de novo".
 */
function wizardRank(draft: CharacterDraft, owner: ProficiencyOwner): number {
  switch (owner.kind) {
    case 'race': return 0
    case 'feat': return owner.featId === draft.raceChoices.feat ? 1 : 3
    case 'class': return 2
    case 'background': return 4
  }
}

/**
 * Quem dá, pelo nome: "Meio-Orc", "Bardo (Colégio do Conhecimento)", "Perito", "Marinheiro". É
 * também o título de cada escolha da etapa Perícias e idiomas ("Perícias da classe (Bardo)").
 */
export function getProficiencyOwnerName(draft: CharacterDraft, owner: ProficiencyOwner): string {
  return ownerName(draft, owner)
}

function ownerName(draft: CharacterDraft, owner: ProficiencyOwner): string {
  switch (owner.kind) {
    case 'race': {
      const race = draft.race ? getRace(draft.race) : undefined
      const subrace = race && draft.subrace ? getSubrace(race, draft.subrace) : undefined
      return subrace?.name ?? race?.name ?? draft.race ?? ''
    }
    case 'class': {
      const cls = getClass(owner.slot.classId)
      const name = cls?.name ?? owner.slot.classId
      const subclassId = classEntries(draft).find(e => e.classId === owner.slot.classId)?.choices.subclass
      const sub = owner.slot.part === 'subclass' && cls && subclassId ? getSubclass(cls, subclassId) : undefined
      return `${name}${sub ? ` (${sub.name})` : ''}`
    }
    case 'feat':
      return getFeat(owner.featId)?.name ?? owner.featId
    case 'background': {
      const bg = draft.background ? getBackground(draft.background) : undefined
      return bg?.name ?? draft.background ?? ''
    }
  }
}

const OWNER_PREFIX: Record<ProficiencyOwner['kind'], string> = {
  race: 'da raça', class: 'da classe', feat: 'do talento', background: 'do antecedente',
}

/** "da raça Meio-Orc", "da classe Bardo (Colégio do Conhecimento)", "do talento Perito", "do antecedente Marinheiro". */
function describeOwner(draft: CharacterDraft, owner: ProficiencyOwner): string {
  return `${OWNER_PREFIX[owner.kind]} ${ownerName(draft, owner)}`
}

/** Uma perícia, ferramenta ou idioma do personagem, com quem a dá e o jeito como chegou. */
export type ProficiencyGrantInfo = {
  id: string
  owner: ProficiencyOwner
  /** Escolhida num seletor; a fixa vem com a fonte. */
  chosen: boolean
  /** Quem dá, pelo nome: "Meio-Orc", "Bardo (Colégio do Conhecimento)", "Perito", "Marinheiro". */
  ownerName: string
  /** Quem dá, pronto para a frase: "da raça Meio-Orc", "do antecedente Marinheiro". */
  from: string
}

/**
 * Todas as concessões de um tipo, na ordem da ficha (raça, classes, antecedente, talentos), com
 * quem dá: o "Você já tem" da etapa Perícias e idiomas e a origem do que um seletor não oferece.
 */
export function listProficiencyGrants(draft: CharacterDraft, kind: ProficiencyKind): ProficiencyGrantInfo[] {
  return proficiencyGrants(draft, kind).map(({ id, owner, chosen }) => ({
    id, owner, chosen, ownerName: ownerName(draft, owner), from: describeOwner(draft, owner),
  }))
}

function findRepeated(draft: CharacterDraft, kind: ProficiencyKind): RepeatedProficiency[] {
  // sort é estável: dentro do mesmo passo, vale a ordem da ficha (classe inicial antes das adicionais).
  const ordered = [...proficiencyGrants(draft, kind)]
    .sort((a, b) => wizardRank(draft, a.owner) - wizardRank(draft, b.owner))
  return ordered.flatMap((grant, i) => {
    if (!grant.chosen || grant.mayRepeat) return []
    const same = (g: ProficiencyGrant) => g.id === grant.id && !sameOwner(g.owner, grant.owner)
    // A fixa tem a palavra final; senão, a escolha de outra fonte feita antes.
    const other = ordered.find(g => !g.chosen && same(g)) ?? ordered.slice(0, i).find(same)
    return other
      ? [{ kind, id: grant.id, owner: grant.owner, source: describeOwner(draft, other.owner), sourceOwner: other.owner }]
      : []
  })
}

/**
 * Perícias, ferramentas e idiomas escolhidos que outra fonte já dá — fixa, ou escolhida num passo
 * anterior. As etapas donas (Raça, Classe, Aprimoramentos, Antecedente) reprovam enquanto houver
 * uma delas (draftValidation), com o motivo de `formatRepeatedProficiency` (pendingReasons).
 */
export function getRepeatedProficiencies(draft: CharacterDraft): RepeatedProficiency[] {
  return [...findRepeated(draft, 'skill'), ...findRepeated(draft, 'tool'), ...findRepeated(draft, 'language')]
}

/** As repetidas que alguma das classes do personagem escolheu (lista da classe ou subclasse). */
export function getClassRepeatedProficiencies(draft: CharacterDraft, classId?: string): RepeatedProficiency[] {
  return getRepeatedProficiencies(draft)
    .filter(r => r.owner.kind === 'class' && (classId === undefined || r.owner.slot.classId === classId))
}

/** As repetidas que a raça escolheu (meio-elfo, Humano Variante, ferramenta do anão, idioma). */
export function getRaceRepeatedProficiencies(draft: CharacterDraft): RepeatedProficiency[] {
  return getRepeatedProficiencies(draft).filter(r => r.owner.kind === 'race')
}

/** As repetidas que o antecedente escolheu (a ferramenta e os idiomas à escolha). */
export function getBackgroundRepeatedProficiencies(draft: CharacterDraft): RepeatedProficiency[] {
  return getRepeatedProficiencies(draft).filter(r => r.owner.kind === 'background')
}

/** As repetidas que um dos talentos informados escolheu (Perito, Poliglota). */
export function getFeatRepeatedProficiencies(draft: CharacterDraft, featIds: string[]): RepeatedProficiency[] {
  return getRepeatedProficiencies(draft).filter(r => r.owner.kind === 'feat' && featIds.includes(r.owner.featId))
}

/** O nome da perícia, da ferramenta ou do idioma repetido. */
function repeatedName(r: RepeatedProficiency): string {
  return r.kind === 'skill' ? getSkillName(r.id) : r.kind === 'language' ? getLanguageName(r.id) : getToolName(r.id)
}

/** "outra perícia", "outro instrumento", "outro idioma" — pelo que se troca a repetida. */
function repeatedInstead(r: RepeatedProficiency): string {
  if (r.kind === 'language') return 'outro idioma'
  if (r.owner.kind === 'feat') return 'outra perícia ou ferramenta'
  if (r.kind === 'skill') return 'outra perícia'
  return getToolById(r.id)?.category === 'musical-instrument' ? 'outro instrumento' : 'outra ferramenta'
}

/** "Atletismo já vem do antecedente Marinheiro — troque por outra perícia": o aviso do seletor e o motivo da pendência. */
export function formatRepeatedProficiency(r: RepeatedProficiency): string {
  const name = repeatedName(r)
  return `${name} já ${comesVerb(name)} ${r.source} — troque por ${repeatedInstead(r)}`
}

/** "Ferramentas de Ferreiro", "Suprimentos de Alquimista", "Veículos Terrestres": nome no plural. */
function isPluralName(name: string): boolean {
  return /^\S+s\b/.test(name)
}

function comesVerb(name: string): string {
  return isPluralName(name) ? 'vêm' : 'vem'
}

/**
 * A pendência do criador (creatorSteps): o que trocar, de onde ele já vem e qual escolha
 * troca — "Trocar Atletismo, que já vem do antecedente Marinheiro, por outra perícia da classe
 * Guerreiro".
 */
export function formatRepeatedProficiencyTask(draft: CharacterDraft, r: RepeatedProficiency): string {
  const name = repeatedName(r)
  return `Trocar ${name}, que já ${comesVerb(name)} ${r.source}, por ${repeatedInstead(r)} ${describeOwner(draft, r.owner)}`
}

/** A etapa do wizard onde mora a escolha de um dono — o talento do Humano Variante fica na Raça. */
export function getOwnerStep(draft: CharacterDraft, owner: ProficiencyOwner): WizardStep {
  switch (owner.kind) {
    case 'race': return 'race'
    case 'class': return 'class'
    case 'feat': return owner.featId === draft.raceChoices.feat ? 'race' : 'improvements'
    case 'background': return 'background'
  }
}

/**
 * As repetições que uma fonte causou na escolha de OUTRA etapa: o antecedente trocado para o
 * Marinheiro, com Atletismo escolhido na classe. A pendência mora na etapa da escolha; a etapa da
 * fonte avisa, para quem acabou de trocar ver o que mudou lá (decisão de 2026-10-28).
 */
export function getRepetitionsCausedBy(draft: CharacterDraft, source: ProficiencyOwner): RepeatedProficiency[] {
  return getRepeatedProficiencies(draft).filter(r => sameOwner(r.sourceOwner, source) && !sameOwner(r.owner, source))
}

const CAUSE_SUBJECT: Record<ProficiencyOwner['kind'], string> = {
  race: 'a raça', class: 'a classe', feat: 'o talento', background: 'o antecedente',
}

/** "Atletismo, que o antecedente também dá, já está entre as escolhas da classe Guerreiro — troque lá por outra perícia". */
export function formatRepetitionCaused(draft: CharacterDraft, r: RepeatedProficiency): string {
  return `${repeatedName(r)}, que ${CAUSE_SUBJECT[r.sourceOwner.kind]} também dá, já está entre as escolhas ${describeOwner(draft, r.owner)} — troque lá por ${repeatedInstead(r)}`
}

/**
 * As repetidas de UM seletor (a raça, um slot de classe, o antecedente, um talento), por id, com o
 * aviso pronto: a escolha continua marcada no seletor, com o aviso, até o jogador trocar. Ids de
 * perícia, de ferramenta e de idioma não colidem, então um mapa só serve aos três.
 */
export function getRepeatedProficiencyNotes(draft: CharacterDraft, owner: ProficiencyOwner): Record<string, string> {
  return Object.fromEntries(getRepeatedProficiencies(draft)
    .filter(r => sameOwner(r.owner, owner))
    .map(r => [r.id, formatRepeatedProficiency(r)]))
}

// ── Exclusões dos pickers de talento ───────────────────────────────────────────

/**
 * O que o picker de UM slot (talento, idiomas de subclasse) não pode oferecer: tudo que o
 * personagem já tem por outra via, menos o que o próprio slot já escolheu (senão não daria pra
 * desmarcar).
 */
function excludedExceptOwn(all: string[], own: string[]): string[] {
  const mine = new Set(own)
  return uniq(all.filter(id => !mine.has(id)))
}

export function getExcludedSkillsForFeat(draft: CharacterDraft, featId: string): string[] {
  return excludedExceptOwn(getAllGrantedSkills(draft), draft.featSelections[featId]?.skills ?? [])
}

export function getExcludedToolsForFeat(draft: CharacterDraft, featId: string): string[] {
  return excludedExceptOwn(getAllGrantedTools(draft), draft.featSelections[featId]?.tools ?? [])
}

export function getExcludedLanguagesForFeat(draft: CharacterDraft, featId: string): string[] {
  return excludedExceptOwn(getAllGrantedLanguages(draft), draft.featSelections[featId]?.languages ?? [])
}

/** Armas que o personagem já sabe usar (por categoria ou nominalmente) não entram no picker. */
export function getExcludedWeaponsForFeat(draft: CharacterDraft, featId: string): string[] {
  const mine = new Set(draft.featSelections[featId]?.weapons ?? [])
  return ALL_WEAPONS
    .filter(w => !mine.has(w.id) && hasWeaponProficiency(draft, w))
    .map(w => w.id)
}

/** Todas as perícias em que o personagem é proficiente (união das fontes). */
export function getAllGrantedSkills(draft: CharacterDraft): string[] {
  return uniq(proficiencyGrants(draft, 'skill').map(g => g.id))
}

/** Todas as ferramentas em que o personagem é proficiente (união das fontes). */
export function getAllGrantedTools(draft: CharacterDraft): string[] {
  return uniq(proficiencyGrants(draft, 'tool').map(g => g.id))
}

// ── Especialização (bônus de proficiência dobrado) ─────────────────────────────

/**
 * A Especialização/Aptidão escolhida numa classe, só nas levas já liberadas pelo nível NELA: se o
 * nível baixou e sobraram escolhas, valem as primeiras, que são as das levas mais antigas.
 */
function chosenExpertise(entry: ClassEntry): string[] {
  const cls = getClass(entry.classId)
  return cls ? entry.classChoices.expertiseItems.slice(0, getExpertiseCount(cls, entry.level)) : []
}

/** Perícias que a subclasse já concede dobradas (Domínio do Conhecimento, p. 66). */
function subclassExpertise(entry: ClassEntry): string[] {
  const from = subclassExtrasOf(entry.classId, entry.classChoices)?.expertiseSkills?.from ?? []
  return (entry.classChoices.subclassExtras.skills ?? []).filter(id => from.includes(id))
}

/**
 * Perícias com o bônus de proficiência dobrado, de todas as fontes: a Especialização de CADA
 * classe da multiclasse (antes a ficha lia só a da classe inicial) e as perícias do Domínio do
 * Conhecimento (antes nunca dobravam). Só perícias que o personagem tem — as ferramentas de
 * ladrão ficam em `getExpertiseTools`.
 */
export function getExpertiseSkills(draft: CharacterDraft): string[] {
  const granted = new Set(getAllGrantedSkills(draft))
  return uniq(
    allClassEntries(draft).flatMap(entry => [...chosenExpertise(entry), ...subclassExpertise(entry)]),
  ).filter(id => granted.has(id))
}

/** Ferramentas com o bônus dobrado (hoje só as de ladrão, pela Especialização do ladino). */
export function getExpertiseTools(draft: CharacterDraft): string[] {
  const granted = new Set(getAllGrantedTools(draft))
  return uniq(allClassEntries(draft).flatMap(chosenExpertise)).filter(id => granted.has(id))
}

// ── Testes de perícia (o número da ficha) ──────────────────────────────────────

export const SKILL_ABILITY: Record<string, AbilityScore> = {
  acrobatics: 'DEX', 'animal-handling': 'WIS', arcana: 'INT', athletics: 'STR',
  deception: 'CHA', history: 'INT', insight: 'WIS', intimidation: 'CHA',
  investigation: 'INT', medicine: 'WIS', nature: 'INT', perception: 'WIS',
  performance: 'CHA', persuasion: 'CHA', religion: 'INT', 'sleight-of-hand': 'DEX',
  stealth: 'DEX', survival: 'WIS',
}

export type SkillCheck = { ability: AbilityScore; proficiency: CheckProficiency; bonus: number }

/**
 * O número de cada perícia: modificador do atributo + a parcela do bônus de proficiência que cabe
 * — dobrada com Especialização, inteira com proficiência, metade com Versatilidade ou Atletismo
 * Extraordinário (este só nas de Força e Destreza), nunca somadas.
 * Fonte única da Revisão e do PDF, que antes repetiam a conta cada um do seu jeito e só
 * enxergavam a Especialização da classe inicial.
 */
export function getSkillChecks(
  draft: CharacterDraft,
  finalScores: Record<AbilityScore, number>,
): Record<string, SkillCheck> {
  const granted = new Set(getAllGrantedSkills(draft))
  const doubled = new Set(getExpertiseSkills(draft))
  return Object.fromEntries(Object.entries(SKILL_ABILITY).map(([skillId, ability]) => {
    const proficiency: CheckProficiency =
      doubled.has(skillId) ? 'expertise' : granted.has(skillId) ? 'proficient' : 'none'
    const bonus = calculateModifier(finalScores[ability]) + getCheckProficiencyBonus(draft, proficiency, ability)
    return [skillId, { ability, proficiency, bonus }]
  }))
}

/** "a", "a e b", "a, b e c" — com a conjunção pedida. */
function joinPt(items: string[], conjunction: 'e' | 'ou'): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} ${conjunction} ${items[items.length - 1]}`
}

/** Uma linha explicativa de meia proficiência na Revisão e no PDF: a fonte e o que ela faz. */
export type HalfProficiencyLine = { source: string; text: string }

/**
 * As linhas de Versatilidade / Atletismo Extraordinário que a Revisão e o PDF mostram embaixo das
 * perícias. O número das perícias e da iniciativa já leva a parcela; a linha diz onde ela já está
 * somada e onde mais vale (teste de atributo puro e de ferramenta, que a ficha não imprime).
 *
 * Com as duas, cada uma aparece só nos atributos em que é a que vale (a maior, p. 175) — a que
 * não vale em nenhum (empate ou menor) some, porque não muda nada na mesa.
 */
export function describeHalfProficiencyOnChecks(draft: CharacterDraft): HalfProficiencyLine[] {
  const sources = getHalfProficiencySources(draft)
  const skillAbilities = new Set(Object.values(SKILL_ABILITY))
  const names = (abilities: AbilityScore[], conjunction: 'e' | 'ou') =>
    joinPt(abilities.map(ab => ABILITY_LABELS[ab].long), conjunction)

  return sources.flatMap(source => {
    const wins = ALL_ABILITY_SCORES.filter(ab => getBestHalfProficiencySource(sources, ab) === source)
    if (wins.length === 0) return []
    const everyAbility = wins.length === ALL_ABILITY_SCORES.length

    const withSkills = wins.filter(ab => skillAbilities.has(ab))
    const skillsPart = withSkills.length === 0 ? []
      : everyAbility ? ['nas perícias sem proficiência']
        : [`nas perícias de ${names(withSkills, 'e')} sem proficiência`]
    const added = [...skillsPart, ...(wins.includes('DEX') ? ['na iniciativa'] : [])]
    const also = everyAbility
      ? 'em testes de atributo e de ferramenta sem proficiência'
      : `em testes de ${names(wins, 'ou')} sem proficiência (de atributo ou de ferramenta)`
    const others = sources.filter(s => s !== source).map(s => s.source)

    const text = [
      added.length > 0
        ? `+${source.value} já somado ${joinPt(added, 'e')}; vale também ${also}.`
        : `+${source.value} ${also}.`,
      ...(others.length > 0 ? [`Não se soma com ${joinPt(others, 'e')}: em cada teste vale o maior.`] : []),
    ].join(' ')
    return [{ source: source.source, text }]
  })
}

/**
 * Valor passivo de uma perícia (p. 177): "10 + todos os modificadores que se aplicam normalmente
 * ao teste" — então leva a Especialização e a Versatilidade (ou o Atletismo Extraordinário) junto
 * — mais o que só vale no
 * passivo (Observador +5).
 */
export function getPassiveScore(
  draft: CharacterDraft,
  skillId: string,
  checks: Record<string, SkillCheck>,
): number {
  return 10 + checks[skillId].bonus + getPassiveScoreBonus(draft, skillId)
}

/**
 * O que já está dobrado por OUTRA fonte que não o seletor de Especialização desta classe: as das
 * outras classes e as de subclasse. O bônus de proficiência só se multiplica uma vez (p. 175), então
 * escolher de novo seria jogar a escolha fora.
 */
function expertiseOutsideClassPicker(draft: CharacterDraft, classId: string): string[] {
  return getExpertiseDoubledElsewhere(draft, classId).map(doubled => doubled.id)
}

/**
 * O que o seletor de Especialização de uma classe não oferece, com quem já dobra o bônus, pelo nome
 * ("Clérigo (Domínio do Conhecimento)"): a nota da etapa Perícias e idiomas diz por que a perícia
 * não aparece. A mesma perícia de duas fontes fica com a primeira.
 */
export function getExpertiseDoubledElsewhere(draft: CharacterDraft, classId: string): { id: string; by: string }[] {
  const entries = allClassEntries(draft)
  const nameOf = (entry: ClassEntry, part: ClassSlot['part']) =>
    ownerName(draft, { kind: 'class', slot: { classId: entry.classId, part } })
  const all = [
    ...entries.filter(e => e.classId !== classId).flatMap(e => chosenExpertise(e).map(id => ({ id, by: nameOf(e, 'base') }))),
    ...entries.flatMap(e => subclassExpertise(e).map(id => ({ id, by: nameOf(e, 'subclass') }))),
  ]
  return all.filter((doubled, index) => all.findIndex(other => other.id === doubled.id) === index)
}

/**
 * Uma escolha da Especialização (ladino, p. 91) ou da Aptidão (bardo, p. 54) que deixou de valer:
 * - `not-proficient`: o personagem não tem mais a proficiência (a raça ou o antecedente trocados);
 * - `doubled`: outra fonte já dobra o bônus (a subclasse, como o Domínio do Conhecimento, ou a
 *   característica de uma classe anterior da multiclasse), e ele só se multiplica uma vez (p. 175);
 * - `not-eligible`: o que a característica não alcança (ficha importada): a Aptidão é só de
 *   perícias, e a Especialização, de perícias ou das ferramentas de ladrão.
 * A ficha não a apaga: a etapa pede a troca, com o motivo. O criador antigo cortava em silêncio.
 */
export type StaleExpertise = {
  classId: string
  id: string
  /** A perícia ou a ferramenta, pelo nome. */
  name: string
  reason: 'not-proficient' | 'doubled' | 'not-eligible'
  /** Quem já dobra, pelo nome: "Clérigo (Domínio do Conhecimento)". Só no `doubled`. */
  doubledBy?: string
}

function expertiseItemName(id: string): string {
  return id in SKILL_ABILITY ? getSkillName(id) : getToolName(id)
}

/**
 * As escolhas de Especialização que deixaram de valer, de todas as classes ou de uma. A classe com
 * escolhas a mais que o nível dá fica de fora: o excesso é a pendência dela (desmarcar primeiro),
 * e só depois se confere o que sobrou. Entre duas classes que dobram a mesma perícia, troca a de
 * depois na ordem da ficha, como na proficiência repetida.
 */
export function getStaleExpertise(draft: CharacterDraft, classId?: string): StaleExpertise[] {
  const skills = getAllGrantedSkills(draft)
  const tools = getAllGrantedTools(draft)
  const entries = allClassEntries(draft)
  const nameOf = (entry: ClassEntry, part: ClassSlot['part']) =>
    ownerName(draft, { kind: 'class', slot: { classId: entry.classId, part } })
  // O que uma subclasse dobra vale contra toda classe; a Especialização de outra, só contra as de depois.
  const bySubclass = entries.flatMap(e => subclassExpertise(e).map(id => ({ id, by: nameOf(e, 'subclass') })))
  return entries.flatMap((entry, index) => {
    const cls = getClass(entry.classId)
    if (!cls || (classId !== undefined && entry.classId !== classId)) return []
    const items = entry.classChoices.expertiseItems
    if (items.length > getExpertiseCount(cls, entry.level)) return []
    const thievesTools = cls.expertise?.includesThievesTools ?? false
    const eligible = new Set(getExpertiseOptions(skills, tools, thievesTools).map(o => o.id))
    const earlier = entries.slice(0, index).flatMap(e => chosenExpertise(e).map(id => ({ id, by: nameOf(e, 'base') })))
    return items.flatMap((id, i): StaleExpertise[] => {
      const name = expertiseItemName(id)
      if (!eligible.has(id)) {
        const proficiency = id in SKILL_ABILITY || (thievesTools && id === 'thieves-tools')
        return [{ classId: cls.id, id, name, reason: proficiency ? 'not-proficient' : 'not-eligible' }]
      }
      // A mesma marcada duas vezes na mesma classe (ficha importada) conta como já dobrada por ela.
      const other = bySubclass.find(s => s.id === id) ?? earlier.find(s => s.id === id)
        ?? (items.indexOf(id) < i ? { id, by: nameOf(entry, 'base') } : undefined)
      return other ? [{ classId: cls.id, id, name, reason: 'doubled', doubledBy: other.by }] : []
    })
  })
}

/** O aviso na opção marcada: "Sem proficiência em Atletismo — troque por outra". */
export function formatStaleExpertise(stale: StaleExpertise): string {
  const plural = isPluralName(stale.name)
  switch (stale.reason) {
    case 'not-proficient':
      return `Sem proficiência em ${stale.name} — troque por outra`
    case 'doubled':
      return `${stale.name} já ${plural ? 'têm' : 'tem'} o bônus dobrado pela classe ${stale.doubledBy} — troque por outra`
    case 'not-eligible': {
      const cls = getClass(stale.classId)
      const feature = cls ? getExpertiseFeatureName(cls) : 'Especialização'
      return `${stale.name} não ${plural ? 'entram' : 'entra'} na ${feature} — troque por outra`
    }
  }
}

/**
 * Tudo que o painel de uma classe precisa saber sobre proficiências: o que já está tomado em
 * cada um dos seus dois slots, o que o personagem tem no total (base da Especialização) e o que já
 * está dobrado por outra fonte.
 */
export type ClassSlotProficiencies = {
  excludedBaseSkills: string[]
  excludedBaseTools: string[]
  excludedSubclassSkills: string[]
  excludedSubclassTools: string[]
  excludedSubclassLanguages: string[]
  grantedSkills: string[]
  grantedTools: string[]
  excludedExpertise: string[]
  /**
   * Perícias e ferramentas escolhidas em cada slot que outra fonte já dá (id → aviso): ficam
   * marcadas, com o aviso, para o jogador trocar — a etapa reprova até lá (p. 127).
   */
  repeatedBase: Record<string, string>
  repeatedSubclass: Record<string, string>
}

export function getClassSlotProficiencies(
  draft: CharacterDraft,
  classId: string,
): ClassSlotProficiencies {
  const base: ClassSlot = { classId, part: 'base' }
  const subclass: ClassSlot = { classId, part: 'subclass' }
  return {
    excludedBaseSkills: getExcludedSkillsForClassSlot(draft, base),
    excludedBaseTools: getExcludedToolsForClassSlot(draft, base),
    excludedSubclassSkills: getExcludedSkillsForClassSlot(draft, subclass),
    excludedSubclassTools: getExcludedToolsForClassSlot(draft, subclass),
    excludedSubclassLanguages: getExcludedLanguagesForClassSlot(draft, classId),
    grantedSkills: getAllGrantedSkills(draft),
    grantedTools: getAllGrantedTools(draft),
    excludedExpertise: expertiseOutsideClassPicker(draft, classId),
    repeatedBase: getRepeatedProficiencyNotes(draft, { kind: 'class', slot: base }),
    repeatedSubclass: getRepeatedProficiencyNotes(draft, { kind: 'class', slot: subclass }),
  }
}

// ── Armaduras, armas e resistências (a permissão de USAR) ──────────────────────

/** Proficiências raciais de um tipo (ex.: anão da montanha = armadura leve e média). */
function raceGranted(draft: CharacterDraft, type: 'armor' | 'weapon'): string[] {
  const race = draft.race ? getRace(draft.race) : undefined
  if (!race) return []
  const subrace = draft.subrace ? (getSubrace(race, draft.subrace) ?? null) : null
  return getEffectiveGrantedProficiencies(race, subrace)
    .filter(g => g.type === type)
    .map(g => g.value)
}

/**
 * Proficiências de armadura de todas as fontes.
 *
 * A classe INICIAL concede a lista cheia; as adicionais só o subconjunto da Tabela de
 * Proficiências de Multiclasse (p. 163) — por isso `multiclassProficiencies.armor`.
 */
export function getArmorProficiencies(draft: CharacterDraft): ArmorProficiency[] {
  const fromPrimary = draft.class ? (getClass(draft.class)?.armorProficiencies ?? []) : []
  const fromAdditional = draft.additionalClasses.flatMap(
    e => getClass(e.classId)?.multiclassProficiencies.armor ?? [],
  )
  const fromSubclasses = classEntries(draft).flatMap(
    ({ classId, choices }) => subclassExtrasOf(classId, choices)?.grantedArmorProficiencies ?? [],
  )
  return uniq([
    ...raceGranted(draft, 'armor'),
    ...fromPrimary,
    ...fromAdditional,
    ...fromSubclasses,
    ...getFeatArmorProficiencies(draft),
  ]) as ArmorProficiency[]
}

/** Proficiências de arma: os tokens 'simple'/'martial' e/ou ids de armas específicas. */
export function getWeaponProficiencies(draft: CharacterDraft): string[] {
  const fromPrimary = draft.class ? (getClass(draft.class)?.weaponProficiencies ?? []) : []
  const fromAdditional = draft.additionalClasses.flatMap(
    e => getClass(e.classId)?.multiclassProficiencies.weapons ?? [],
  )
  const fromSubclasses = classEntries(draft).flatMap(
    ({ classId, choices }) => subclassExtrasOf(classId, choices)?.grantedWeaponProficiencies ?? [],
  )
  return uniq([
    ...raceGranted(draft, 'weapon'),
    ...fromPrimary,
    ...fromAdditional,
    ...fromSubclasses,
    ...getFeatWeaponProficiencies(draft),
  ])
}

/**
 * Testes de resistência com proficiência. Das proficiências INICIAIS, só a classe inicial concede:
 * multiclassar nunca dá proficiência em resistência (p. 166) — é a diferença mais esquecida da
 * tabela. Somam-se o talento (Resiliente) e as características de classe que dão resistência
 * (Mente Escorregadia, Alma de Diamante), estas de qualquer classe da multiclasse.
 */
export function getSavingThrowProficiencies(draft: CharacterDraft): AbilityScore[] {
  const fromClass = draft.class ? (getClass(draft.class)?.savingThrows ?? []) : []
  const granted = new Set([
    ...fromClass, ...getFeatSavingThrows(draft), ...getClassFeatureSavingThrows(draft),
  ])
  // Na ordem da ficha (FOR, DES, CON, INT, SAB, CAR), não na ordem das fontes.
  return ALL_ABILITY_SCORES.filter(ab => granted.has(ab))
}

export type SavingThrowCheck = { proficient: boolean; bonus: number }

/**
 * O número de cada teste de resistência: modificador do atributo + o bônus de proficiência, se
 * proficiente. Fonte única da Revisão e do PDF, que antes liam só `savingThrows` da classe e
 * perdiam o Resiliente. A Versatilidade não entra: ela vale para testes de habilidade, não de
 * resistência (p. 54).
 */
export function getSavingThrowChecks(
  draft: CharacterDraft,
  finalScores: Record<AbilityScore, number>,
): Record<AbilityScore, SavingThrowCheck> {
  const proficient = new Set(getSavingThrowProficiencies(draft))
  const prof = getProficiencyBonus(draft.level ?? 1)
  return Object.fromEntries(ALL_ABILITY_SCORES.map(ab => {
    const isProficient = proficient.has(ab)
    return [ab, { proficient: isProficient, bonus: calculateModifier(finalScores[ab]) + (isProficient ? prof : 0) }]
  })) as Record<AbilityScore, SavingThrowCheck>
}

/** O catálogo de armaduras diz 'shield'; a proficiência de classe diz 'shields'. */
const ARMOR_CATEGORY_TO_PROFICIENCY: Record<ArmorCategory, ArmorProficiency> = {
  light: 'light',
  medium: 'medium',
  heavy: 'heavy',
  shield: 'shields',
}

export function hasArmorProficiency(draft: CharacterDraft, armor: Armor): boolean {
  return getArmorProficiencies(draft).includes(ARMOR_CATEGORY_TO_PROFICIENCY[armor.category])
}

/** Proficiente com a arma pela categoria (simples/marcial) ou por concessão específica. */
export function hasWeaponProficiency(draft: CharacterDraft, weapon: Weapon): boolean {
  const profs = getWeaponProficiencies(draft)
  return profs.includes(weapon.category) || profs.includes(weapon.id)
}

/** A opção do equipamento inicial está disponível para a ficha, ou o motivo de não estar. */
export type EquipmentOptionAvailability = { available: true } | { available: false; reason: string }

/**
 * A opção do equipamento inicial está disponível para a ficha? O livro dá alguns itens só "se for
 * proficiente" (`ifProficient`: o martelo de guerra e a cota de malha do clérigo, p. 64), e a
 * proficiência é a do motor: a classe, o domínio (Guerra e Tempestade dão armas marciais e
 * armaduras pesadas; Vida e Natureza, armaduras pesadas), a raça (o anão e o martelo de guerra), o
 * talento (`hasWeaponProficiency`, `hasArmorProficiency`). Sem ela, a opção fica travada, com o
 * motivo; a já escolhida fica marcada, e a etapa Equipamento trava (`getUnavailableEquipmentChoices`).
 */
export function getEquipmentOptionAvailability(draft: CharacterDraft, option: EquipmentOption): EquipmentOptionAvailability {
  const reasons = option.flatMap(item => {
    if (item.kind !== 'specific' || !item.ifProficient) return []
    const book = `("se for proficiente", p. ${item.ifProficient.page})`
    const weapon = getWeaponById(item.id)
    if (weapon) {
      return hasWeaponProficiency(draft, weapon)
        ? []
        : [`${weapon.name} pede proficiência com ${WEAPON_CATEGORY_LABELS[weapon.category].toLowerCase()} ou com essa arma ${book}`]
    }
    const armor = getArmor(item.id)
    if (armor) {
      return hasArmorProficiency(draft, armor)
        ? []
        : [`${armor.name} pede proficiência com ${ARMOR_PROFICIENCY_LABELS[ARMOR_CATEGORY_TO_PROFICIENCY[armor.category]].toLowerCase()} ${book}`]
    }
    return []
  })
  return reasons.length === 0 ? { available: true } : { available: false, reason: reasons.join('; ') }
}

/** Uma escolha do equipamento inicial feita numa opção indisponível: a escolha (pela ordem) e o motivo. */
export type UnavailableEquipmentChoice = { choiceIndex: number; reason: string }

/**
 * As escolhas do equipamento inicial feitas numa opção que não está disponível: o item "se for
 * proficiente" sem a proficiência (a ficha trocou de domínio ou de raça depois, ou veio de um
 * arquivo). A escolha não some: fica marcada, com o aviso, e a etapa Equipamento trava até o jogador
 * trocar (`isStepComplete`, com o motivo em pendingReasons). Só no método padrão: com o ouro
 * inicial, o equipamento da classe não vale.
 */
export function getUnavailableEquipmentChoices(draft: CharacterDraft): UnavailableEquipmentChoice[] {
  if (draft.equipment.method !== 'standard') return []
  const cls = draft.class ? getClass(draft.class) : undefined
  if (!cls) return []
  return cls.startingEquipment.choices.flatMap((choice, choiceIndex) => {
    const option = choice.options[draft.equipment.classResolutions[choiceIndex]?.optionIndex ?? -1]
    if (!option) return []
    const availability = getEquipmentOptionAvailability(draft, option)
    return availability.available ? [] : [{ choiceIndex, reason: availability.reason }]
  })
}

/**
 * Armadura/escudo equipados sem a proficiência correspondente — no jogo, os vestidos (`session.worn`).
 *
 * "Se você vestir uma armadura com a qual não tem proficiência, terá desvantagem em qualquer
 * teste de habilidade, teste de resistência ou jogada de ataque que envolva Força ou Destreza, e
 * não poderá conjurar magias" (p. 144). O análogo da penalidade em dados do Ordem: a ficha não
 * some com o número, mostra a condição.
 */
export function getUnproficientArmor(draft: CharacterDraft, session: SheetSession = NO_SESSION): Armor[] {
  const { bodyArmor, hasShield } = getSessionArmor(draft, session)
  // getSessionArmor devolve só um booleano pro escudo; o item vem do catálogo pra nomear o aviso.
  const shield = hasShield ? getArmor('shield') : undefined
  const worn = [bodyArmor, shield].filter((a): a is Armor => a !== undefined)
  return worn.filter(armor => !hasArmorProficiency(draft, armor))
}

/**
 * A regra inteira de quem veste armadura sem proficiência (p. 144), pelos nomes: a desvantagem e o não
 * conjurar. Um texto só para o aviso de vestir no jogo e a seção Equipamento vestido.
 */
export function describeUnproficientArmorRules(armorNames: readonly string[]): string {
  return `Usando ${armorNames.join(' e ')} sem proficiência, você tem desvantagem em testes de habilidade, testes de resistência e jogadas de ataque que envolvam Força ou Destreza, e não pode conjurar magias (pág. 144).`
}

/**
 * O aviso de quem veste armadura sem proficiência (`getUnproficientArmor`, pelos nomes): não conjura
 * (p. 144). Um texto só para as notas do guia de rolagens e a recusa do "Usar" de Conjurar uma Magia.
 */
export function describeUnproficientArmorCasting(armorNames: readonly string[]): string {
  return `Usando ${armorNames.join(' e ')} sem proficiência, você não pode conjurar magias (pág. 144).`
}

/** O foco do bardo (p. 53), como `spellcasting.focus` o grava em classes.json. */
const INSTRUMENT_FOCUS = 'instrumento musical'

/**
 * Alguma classe do personagem (multiclasse inclusa) já conjura usando um instrumento musical
 * como foco — o bardo, desde o 1º nível (p. 53).
 */
export function hasInstrumentSpellcastingFocus(draft: CharacterDraft): boolean {
  return allClassEntries(draft).some(entry => {
    const cls = getClass(entry.classId)
    const sc = cls ? getSpellcastingSource(cls, entry.classChoices.subclass)?.spellcasting : undefined
    return sc?.focus === INSTRUMENT_FOCUS && entry.level >= sc.castingStartsAtLevel
  })
}

export type UnproficientTool = {
  /** A ferramenta para a regra (dados de osso → Conjunto de Dados). */
  tool: Tool
  /** O item como está no inventário: pode ser outro, quando declara `countsAsTool`. */
  itemId: string
  itemName: string
  /** Instrumento de quem conjura com foco instrumento musical: serve de foco mesmo sem proficiência. */
  spellcastingFocus: boolean
}

/**
 * Ferramentas e instrumentos carregados (equipamento de classe, escolhas, compras e itens do
 * antecedente) sem a proficiência correspondente. Não é erro de regra: o livro deixa usar, só
 * não soma o bônus de proficiência nos testes com ela (p. 156). E o instrumento continua sendo
 * foco de conjuração do bardo, que não exige proficiência (p. 53).
 *
 * Como `getUnproficientArmor`, vira aviso na ficha e não bloqueia nada.
 */
export function getUnproficientTools(draft: CharacterDraft): UnproficientTool[] {
  const classEquipment = draft.class ? getClass(draft.class)?.startingEquipment : undefined
  const carried = uniq([...getCarriedToolIds(draft.equipment, classEquipment), ...getBackgroundItemIds(draft)])
  const granted = new Set(getAllGrantedTools(draft))
  const instrumentFocus = hasInstrumentSpellcastingFocus(draft)
  return carried.flatMap(itemId => {
    // Os dados de osso do Soldado valem como conjunto de dados (p. 142): é a proficiência nele que conta.
    const tool = getToolEquivalent(itemId)
    if (!tool || granted.has(tool.id)) return []
    return [{
      tool,
      itemId,
      itemName: getItemName(itemId),
      spellcastingFocus: instrumentFocus && tool.category === 'musical-instrument',
    }]
  })
}

/** Ids dos itens que o antecedente dá, com as escolhas de item já resolvidas. */
function getBackgroundItemIds(draft: CharacterDraft): string[] {
  const bg = draft.background ? getBackground(draft.background) : undefined
  return bg
    ? resolveBackgroundItems(bg, draft.backgroundChoices)
      .map(item => item.id)
      .filter((id): id is string => id !== null)
    : []
}

/**
 * Os de `getUnproficientTools` que vêm do antecedente — o aviso da etapa Antecedente, onde se faz a
 * escolha que causa isso (os Dados de Osso do Soldado com proficiência em Baralho de Cartas).
 */
export function getBackgroundUnproficientTools(draft: CharacterDraft): UnproficientTool[] {
  const fromBackground = new Set(getBackgroundItemIds(draft))
  return getUnproficientTools(draft).filter(u => fromBackground.has(u.itemId))
}

/**
 * O que significa carregar a ferramenta sem proficiência, pra ler ao lado do nome: "pode usar,
 * mas não soma o bônus de proficiência nos testes com ele; continua servindo de foco de
 * conjuração". Fonte única do texto da etapa Equipamento, da Revisão e da ficha imprimível.
 */
export function describeToolWithoutProficiency(spellcastingFocus: boolean): string {
  const base = 'pode usar, mas não soma o bônus de proficiência nos testes com ele'
  return spellcastingFocus ? `${base}; continua servindo de foco de conjuração` : base
}

/**
 * Linha da Revisão, da ficha e da etapa Antecedente: "Sem proficiência: Alaúde — pode usar, mas não soma...". Item que
 * vale como outra ferramenta leva o nome dela junto: "Dados de Osso (Conjunto de Dados)".
 */
export function formatUnproficientTool({ tool, itemName, spellcastingFocus }: UnproficientTool): string {
  const name = itemName === tool.name ? tool.name : `${itemName} (${tool.name})`
  return `Sem proficiência: ${name} — ${describeToolWithoutProficiency(spellcastingFocus)}`
}

// ── Rótulos ────────────────────────────────────────────────────────────────────

export const ARMOR_PROFICIENCY_LABELS: Record<ArmorProficiency, string> = {
  light: 'Armaduras Leves',
  medium: 'Armaduras Médias',
  heavy: 'Armaduras Pesadas',
  shields: 'Escudos',
}

const WEAPON_CATEGORY_LABELS: Record<string, string> = {
  simple: 'Armas Simples',
  martial: 'Armas Marciais',
}

export function getArmorProficiencyLabels(draft: CharacterDraft): string[] {
  return getArmorProficiencies(draft).map(p => ARMOR_PROFICIENCY_LABELS[p] ?? p)
}

/** Categorias primeiro, depois as armas avulsas (as raciais), cada uma pelo nome do catálogo. */
export function getWeaponProficiencyLabels(draft: CharacterDraft): string[] {
  const profs = getWeaponProficiencies(draft)
  const categories = profs.filter(p => p in WEAPON_CATEGORY_LABELS)
  const specific = profs.filter(p => !(p in WEAPON_CATEGORY_LABELS))
  return [
    ...categories.map(c => WEAPON_CATEGORY_LABELS[c]),
    // Uma arma específica é redundante se a categoria dela já entrou (anão guerreiro: machado
    // de batalha é marcial, e o guerreiro já tem todas as marciais).
    ...specific
      .filter(id => {
        const weapon = getWeaponById(id)
        return !weapon || !categories.includes(weapon.category)
      })
      .map(id => getWeaponById(id)?.name ?? id),
  ]
}

// ── Idiomas ────────────────────────────────────────────────────────────────────

/**
 * Idiomas por fonte. Os da CLASSE vêm da subclasse — fixos (Dracônico da Linhagem Dracônica) e
 * escolhidos (os dois do Domínio do Conhecimento) —, que antes só apareciam como selo no passo
 * de classe e sumiam da ficha.
 */
export function getLanguagesBySource(draft: CharacterDraft): Record<ProficiencySource, string[]> {
  const race = draft.race ? getRace(draft.race) : undefined
  return {
    race: [...(race?.grantedLanguages ?? []), ...(draft.raceChoices.languages ?? [])],
    class: classEntries(draft).flatMap(({ classId, choices }) => [
      ...(subclassExtrasOf(classId, choices)?.grantedLanguages ?? []),
      ...(choices.subclassExtras.languages ?? []),
    ]),
    background: draft.backgroundChoices.languages ?? [],
  }
}

/** Idiomas já vindos de fontes DIFERENTES da informada (para excluir do picker). */
export function getExcludedLanguages(draft: CharacterDraft, source: ProficiencySource): string[] {
  const bySource = getLanguagesBySource(draft)
  return uniq([
    ...ALL_SOURCES.filter(s => s !== source).flatMap(s => bySource[s]),
    ...getFeatGrantedLanguages(draft),
  ])
}

/**
 * O que o seletor de idiomas da subclasse de UMA classe (Domínio do Conhecimento) não pode
 * oferecer: todo idioma que o personagem já fala — raça, antecedente, talento, idiomas fixos e
 * escolhidos de subclasse das outras classes da multiclasse — menos os que este slot escolheu.
 * `getExcludedLanguages(draft, 'class')` não serve: ignora a fonte 'class' inteira, então
 * deixaria livres os idiomas de subclasse de outra classe.
 */
export function getExcludedLanguagesForClassSlot(draft: CharacterDraft, classId: string): string[] {
  const own = classEntries(draft).find(e => e.classId === classId)?.choices.subclassExtras.languages ?? []
  return excludedExceptOwn(getAllGrantedLanguages(draft), own)
}

/** Todos os idiomas que o personagem fala (união das fontes). */
export function getAllGrantedLanguages(draft: CharacterDraft): string[] {
  const b = getLanguagesBySource(draft)
  return uniq([...b.race, ...b.class, ...b.background, ...getFeatGrantedLanguages(draft)])
}

/**
 * Idiomas exóticos que o jogador ESCOLHEU — raça (humano, alto elfo, meio-elfo), antecedente,
 * subclasse (Domínio do Conhecimento) e talento (Poliglota). Pelo livro (p. 125) a escolha sai
 * da tabela Idiomas Padrão; um exótico só com a permissão do Mestre. A ficha deixa escolher e
 * avisa, em vez de vetar.
 *
 * Os concedidos fixos não contam (Dracônico do draconato, Infernal do tiferino, Dracônico da
 * Linhagem Dracônica): esses o livro já dá, sem depender do Mestre.
 */
export function getChosenExoticLanguages(draft: CharacterDraft): string[] {
  const race = draft.race ? getRace(draft.race) : undefined
  const entries = classEntries(draft)
  const fixed = new Set([
    ...(race?.grantedLanguages ?? []),
    ...entries.flatMap(({ classId, choices }) => subclassExtrasOf(classId, choices)?.grantedLanguages ?? []),
  ])
  const chosen = [
    ...(draft.raceChoices.languages ?? []),
    ...entries.flatMap(({ choices }) => choices.subclassExtras.languages ?? []),
    ...(draft.backgroundChoices.languages ?? []),
    ...getFeatGrantedLanguages(draft),
  ]
  return uniq(chosen).filter(id => isExoticLanguage(id) && !fixed.has(id))
}

/** Nota que acompanha a marca "*" dos idiomas de getLanguageLabels, na Revisão e no PDF. */
export const EXOTIC_LANGUAGE_NOTE = '* idioma exótico: requer permissão do Mestre (p. 125)'

/**
 * Os idiomas da ficha em texto, como a Revisão e o PDF mostram: o exótico escolhido leva "*"
 * ("Dracônico*") e `hasExoticNote` diz se a EXOTIC_LANGUAGE_NOTE deve acompanhar a lista.
 */
export function getLanguageLabels(draft: CharacterDraft): { labels: string[]; hasExoticNote: boolean } {
  const exotic = new Set(getChosenExoticLanguages(draft))
  return {
    labels: getAllGrantedLanguages(draft).map(id => `${getLanguageName(id)}${exotic.has(id) ? '*' : ''}`),
    hasExoticNote: exotic.size > 0,
  }
}
