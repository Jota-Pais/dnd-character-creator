import type { Spell, SpellClass, SpellChoices, SpellSchool } from '../types/spell'
import type { GameClass, ClassChoiceSelections, ClassSpellcasting, ClassSubclass } from '../types/class'
import type { CastingTimeKind, RitualRule, SpellbookStatus } from '../types/spellbook'
import type { AbilityScore, CantripChoice } from '../types/race'
import type { CharacterDraft, ClassEntry, FeatSelections } from '../types/character'
import type { FeatureChoices } from '../types/effects'
import { ABILITY_LABELS, calculateModifier, formatModifier, getProficiencyBonus } from './abilityScoreUtils'
import { isActiveCaster, getClass, getSubclass, getSpellcastingSource } from './classUtils'
import { allClassEntries, getCasterProgression, getCombinedCasterLevel } from './multiclassUtils'
import { getKnownColumnSecretIds, getProgressionSlotsUpToLevel, getProgressionSpellIds, isSpellChoiceSlot } from './progressionChoiceUtils'
import { getRace, getSubrace, getAllChoices, getAvailableInnateSpells } from './raceUtils'
import { getGrantedSpellGroups } from './progressionOptions'
import { getOwnedFeats } from './ownedFeats'
import { joinPt } from './textUtils'
import spellsData from '../data/spells.json'
import progressionData from '../data/progression.json'

export const SPELLS: Spell[] = spellsData as Spell[]

const BY_ID = new Map(SPELLS.map(s => [s.id, s]))

export function getSpell(id: string): Spell | undefined {
  return BY_ID.get(id)
}

export function getSpellsByClass(classId: SpellClass | string): Spell[] {
  return SPELLS.filter(s => s.classes.includes(classId as SpellClass))
}

export function getCantrips(classId: SpellClass | string): Spell[] {
  return SPELLS.filter(s => s.level === 0 && s.classes.includes(classId as SpellClass))
}

export function getSpellsByLevel(classId: SpellClass | string, level: number): Spell[] {
  return SPELLS.filter(
    s => s.level === level && s.classes.includes(classId as SpellClass),
  )
}

// ── Progression helpers ───────────────────────────────────────────────────────

/** Tabela de espaços que a classe usa sozinha: plena, meia, um terço (via subclasse) ou Pacto. */
export type CasterType = 'full' | 'half' | 'third' | 'warlock'

/**
 * Tipo de conjurador da classe, já resolvendo a subclasse: guerreiro e ladino só conjuram como
 * Cavaleiro Arcano / Trapaceiro Arcano (um terço). Vem do `casterProgression` de classes.json.
 */
export function getCasterType(classId: string, subclassId?: string | null): CasterType | null {
  const cls = getClass(classId)
  if (!cls) return null
  const progression = getCasterProgression(cls, subclassId)
  if (progression === 'pact') return 'warlock'
  return progression === 'none' ? null : progression
}

function padSlots(row: number[]): number[] {
  return [...row, ...Array(9 - row.length).fill(0)]
}

/**
 * Espaços de magia por nível de magia (9 elementos, índice 0 = 1º nível) na tabela da própria
 * classe — ou da subclasse que conjura (Cavaleiro Arcano p. 86, Trapaceiro Arcano p. 93).
 */
export function getSpellSlots(classId: string, charLevel: number, subclassId?: string | null): number[] {
  const ctype = getCasterType(classId, subclassId)
  if (!ctype) return Array(9).fill(0)
  const idx = Math.max(1, Math.min(20, charLevel)) - 1

  if (ctype === 'warlock') {
    const entry = progressionData.spellSlots.warlock[idx]
    const arr = Array(9).fill(0)
    arr[entry.slotLevel - 1] = entry.slots
    return arr
  }
  if (ctype === 'half') return padSlots(progressionData.spellSlots.half[idx])
  if (ctype === 'third') return padSlots(progressionData.spellSlots.third[idx])
  return progressionData.spellSlots.full[idx]
}

/** Pact magic descriptor for warlocks (null for other classes). */
export function getWarlockPactSlots(charLevel: number): { slots: number; slotLevel: number } | null {
  const idx = Math.max(1, Math.min(20, charLevel)) - 1
  return progressionData.spellSlots.warlock[idx]
}

// ── Multiclasse: pool de espaços combinado (PHB pág. 166-167) ───────────────────

/**
 * Classes que compartilham o pool combinado: plenas, meias e um terço (Cavaleiro/Trapaceiro
 * Arcano), já conjurando no nível que têm. O Bruxo fica de fora (Pacto).
 */
function pooledCasterEntries(draft: CharacterDraft): ClassEntry[] {
  return allClassEntries(draft).filter(e => {
    const ct = getCasterType(e.classId, e.classChoices.subclass)
    const cls = getClass(e.classId)
    return (ct === 'full' || ct === 'half' || ct === 'third') && !!cls
      && isActiveCaster(cls, e.level, e.classChoices.subclass)
  })
}

/**
 * Espaços de magia do pool combinado (9 elementos, índice 0 = 1º nível). Com UMA classe
 * conjuradora usa a tabela própria dela (regra da classe); com DUAS ou mais, indexa a tabela
 * Multiclasse para Conjurador (= a de pleno, p. 167) pelo nível de conjurador combinado
 * (getCombinedCasterLevel: plenos inteiros, ⌊÷2⌋ dos meios, ⌊÷3⌋ dos de subclasse — p. 166).
 * O Bruxo (Pacto) nunca entra aqui — ver getPactSlots.
 */
export function getCombinedSpellSlots(draft: CharacterDraft): number[] {
  const pooled = pooledCasterEntries(draft)
  if (pooled.length === 0) return Array(9).fill(0)
  if (pooled.length === 1) return getSpellSlots(pooled[0].classId, pooled[0].level, pooled[0].classChoices.subclass)
  const level = getCombinedCasterLevel(draft)
  if (level < 1) return Array(9).fill(0)
  return progressionData.spellSlots.full[Math.min(20, level) - 1]
}

/** Espaços de Magia de Pacto do bruxo (separados do pool combinado), ou null se não houver bruxo. */
export function getPactSlots(draft: CharacterDraft): { slots: number; slotLevel: number } | null {
  const warlock = allClassEntries(draft).find(e => e.classId === 'warlock')
  const cls = getClass('warlock')
  if (!warlock || !cls || !isActiveCaster(cls, warlock.level)) return null
  return getWarlockPactSlots(warlock.level)
}

/**
 * Maior nível de magia que a classe aprende, pela tabela DELA (0 = nenhum). Na multiclasse as
 * magias conhecidas seguem cada classe "como se fosse um membro de única classe" (p. 166).
 */
export function getMaxSpellLevel(classId: string, charLevel: number, subclassId?: string | null): number {
  const slots = getSpellSlots(classId, charLevel, subclassId)
  for (let i = slots.length - 1; i >= 0; i--) {
    if (slots[i] > 0) return i + 1
  }
  return 0
}

/**
 * Truques conhecidos no nível dado (0 se não houver tabela). `casterId` é a classe, ou a
 * subclasse que conjura (eldritch-knight, arcane-trickster) — ver getSpellcastingSource.
 */
export function getCantripsKnownCount(casterId: string, charLevel: number): number {
  const table = (progressionData.cantripsKnown as Record<string, number[]>)[casterId]
  if (!table) return 0
  return table[Math.max(1, Math.min(20, charLevel)) - 1]
}

/** Magias conhecidas (conjuradores `known`) no nível dado; `casterId` como em getCantripsKnownCount. */
export function getSpellsKnownCount(casterId: string, charLevel: number): number {
  const table = (progressionData.spellsKnown as Record<string, number[]>)[casterId]
  if (!table) return 0
  return table[Math.max(1, Math.min(20, charLevel)) - 1]
}

// ── Conjuração por classe da ficha (classe ou subclasse) ──────────────────────

/**
 * A conjuração de uma classe da ficha, já resolvida: quem conjura (a classe ou a subclasse que dá
 * conjuração), a lista de onde escolhe e o rótulo. É a fonte única que a etapa Magias, a
 * Revisão, a ficha imprimível e a validação consultam — nunca `cls.spellcasting` direto.
 */
export type EntrySpellcasting = {
  spellcasting: ClassSpellcasting
  /** Chave das tabelas de progression.json: id da classe, ou da subclasse que conjura. */
  casterId: string
  /** Lista de magias de onde escolhe (o mago, para o Cavaleiro e o Trapaceiro Arcano). */
  spellList: SpellClass
  /** "Mago", ou "Guerreiro (Cavaleiro Arcano)" quando a conjuração vem da subclasse. */
  label: string
}

export function getEntrySpellcasting(
  cls: GameClass | null | undefined,
  subclassId?: string | null,
): EntrySpellcasting | null {
  if (!cls) return null
  const source = getSpellcastingSource(cls, subclassId)
  if (!source) return null
  return {
    spellcasting: source.spellcasting,
    casterId: source.id,
    spellList: source.spellcasting.spellList ?? (cls.id as SpellClass),
    label: source.subclass ? `${cls.name} (${source.subclass.name})` : cls.name,
  }
}

/** Truques que a conjuração dá sem escolha (Trapaceiro Arcano: mãos mágicas). */
export function getRequiredCantrips(spellcasting: ClassSpellcasting): string[] {
  return spellcasting.requiredCantrips ?? []
}

/** Total de truques conhecidos no nível (os dados de graça inclusos). */
export function getCantripsNeeded(casting: EntrySpellcasting, classLevel: number): number {
  return getCantripsKnownCount(casting.casterId, classLevel) || casting.spellcasting.cantripsKnown
}

/** Truques conhecidos: os que a característica dá, mais os escolhidos (sem repetir). */
export function getKnownCantrips(spellcasting: ClassSpellcasting, choices: SpellChoices): string[] {
  return [...new Set([...getRequiredCantrips(spellcasting), ...choices.cantrips])]
}

/** Segredos Mágicos que ocupam vaga das colunas de conhecidas, já separados por coluna. */
export type KnownColumnSecrets = { cantrips: string[]; spells: string[] }

/**
 * Os Segredos Mágicos do bardo "já estão incluídos no número da coluna Magias Conhecidas" (p. 54):
 * escolhidos nos slots com `countsAsKnownSpell`, ocupam vaga da tabela em vez de somar por cima.
 * Decisão do usuário (2026-10-25) para o que o livro não diz: Segredo escolhido como magia ocupa
 * vaga de Magias Conhecidas; escolhido como TRUQUE, ocupa vaga de Truques Conhecidos. Os Adicionais
 * do Colégio do Conhecimento (p. 55) "não contam no número" e ficam de fora.
 */
export function getKnownColumnSecrets(
  classId: string,
  subclassId: string | null | undefined,
  classLevel: number,
  progressionChoices: Record<string, string[]> | undefined,
): KnownColumnSecrets {
  const ids = getKnownColumnSecretIds(classId, subclassId ?? null, classLevel, progressionChoices ?? {})
  const cantrips: string[] = []
  const spells: string[] = []
  for (const id of ids) {
    const spell = getSpell(id)
    if (!spell) continue
    if (spell.level === 0) cantrips.push(id)
    else spells.push(id)
  }
  return { cantrips, spells }
}

/**
 * Quantos Segredos Mágicos (slots `countsAsKnownSpell`) podem ser truque: a coluna Truques
 * Conhecidos inteira da classe no nível que tem nela (decisão do usuário, ver
 * getKnownColumnSecrets). `used` são os que já são truque. O seletor da etapa Classe não deixa
 * passar de `max`, e getSecretSpellIssues reprova a ficha antiga ou importada que passou.
 */
export function getSecretCantripRoom(
  classId: string,
  subclassId: string | null | undefined,
  classLevel: number,
  progressionChoices: Record<string, string[]> | undefined,
): { max: number; used: string[] } {
  const casting = getEntrySpellcasting(getClass(classId), subclassId)
  const max = casting ? getCantripsNeeded(casting, classLevel) : 0
  return { max, used: getKnownColumnSecrets(classId, subclassId, classLevel, progressionChoices).cantrips }
}

/** Um problema nos Segredos Mágicos de uma classe que só se resolve na etapa Classe. */
export type SecretSpellIssue =
  | {
      kind: 'too-many-cantrips'
      /** Os Segredos que são truque. */
      cantrips: string[]
      /** Vagas da coluna Truques Conhecidos. */
      max: number
      excess: number
    }
  | {
      kind: 'above-level'
      /** "Segredos Mágicos" — o rótulo do slot onde a magia está. */
      slotLabel: string
      spellId: string
      spellLevel: number
      /**
       * Maior nível que o slot aceita: o que a classe conjura pela tabela dela (getMaxSpellLevel) ou
       * o teto do slot (`maxSpellLevel`), o que for menor — 0 nos truques do Livro das Sombras.
       */
      maxLevel: number
    }

/**
 * Segredos Mágicos que a etapa Classe precisa trocar: magia acima do nível que a classe conjura
 * ("de um nível que você possa conjurar, como mostrado na tabela O Bardo", pp. 54-55 — vale
 * também para os Adicionais do Conhecimento) e mais truques do que a coluna Truques Conhecidos
 * comporta. A etapa Classe reprova (draftValidation) e diz o motivo (pendingReasons).
 */
export function getSecretSpellIssues(
  classId: string,
  subclassId: string | null | undefined,
  classLevel: number,
  progressionChoices: Record<string, string[]> | undefined,
): SecretSpellIssue[] {
  const issues: SecretSpellIssue[] = []
  const classMax = getMaxSpellLevel(classId, classLevel, subclassId)
  for (const slot of getProgressionSlotsUpToLevel(classId, subclassId ?? null, classLevel, progressionChoices).filter(isSpellChoiceSlot)) {
    const maxLevel = Math.min(classMax, slot.maxSpellLevel ?? classMax)
    for (const spellId of progressionChoices?.[slot.id] ?? []) {
      const spell = getSpell(spellId)
      if (spell && spell.level > maxLevel) {
        issues.push({ kind: 'above-level', slotLabel: slot.label, spellId, spellLevel: spell.level, maxLevel })
      }
    }
  }
  const room = getSecretCantripRoom(classId, subclassId, classLevel, progressionChoices)
  if (room.used.length > room.max) {
    issues.push({ kind: 'too-many-cantrips', cantrips: room.used, max: room.max, excess: room.used.length - room.max })
  }
  return issues
}

/** Uma classe da ficha que conjura no nível que tem nela, com as magias que conhece. */
export type CasterEntry = {
  entry: ClassEntry
  cls: GameClass
  casting: EntrySpellcasting
  /** Truques conhecidos, os dados pela característica inclusos (mãos mágicas do Trapaceiro). */
  cantrips: string[]
  spells: string[]
  /**
   * Magias aprendidas em Segredos Mágicos (bardo 10/14/18, p. 54; Colégio do Conhecimento 6,
   * p. 55), guardadas nas escolhas de progressão e não em `spells`. Contam como magias da classe,
   * então a Revisão e a ficha imprimível as mostram junto das dela. Podem incluir truques. Também
   * os truques do Livro das Sombras (p. 59) e a magia que uma opção ensina (Pacto da Corrente).
   */
  bonusSpells: string[]
  /** Os de `bonusSpells` que ocupam vaga de Truques/Magias Conhecidas (getKnownColumnSecrets). */
  knownSecrets: KnownColumnSecrets
}

/** Classes conjuradoras ativas da ficha (primária + adicionais), na ordem da multiclasse. */
export function getCasterEntries(draft: CharacterDraft): CasterEntry[] {
  return allClassEntries(draft).flatMap(entry => {
    const cls = getClass(entry.classId)
    const subclass = entry.classChoices.subclass
    const casting = getEntrySpellcasting(cls, subclass)
    if (!cls || !casting || !isActiveCaster(cls, entry.level, subclass)) return []
    return [{
      entry,
      cls,
      casting,
      cantrips: getKnownCantrips(casting.spellcasting, entry.spellChoices),
      spells: entry.spellChoices.spells,
      bonusSpells: [...new Set([...getProgressionSpellIds(entry), ...getGrantedSpellGroups(entry).flatMap(g => g.spellIds)])],
      knownSecrets: getKnownColumnSecrets(entry.classId, subclass, entry.level, entry.classChoices.progressionChoices),
    }]
  })
}

/** Um grupo de magias de slot de progressão da Revisão e da ficha imprimível (getSecretSpellGroups). */
export type SecretSpellGroup = {
  kind: 'in-columns' | 'additional'
  /**
   * "Segredos Mágicos (contam nas conhecidas)"; os que vêm por cima levam o rótulo do slot:
   * "Segredos Mágicos Adicionais (por cima das conhecidas)", "Truques do Livro das Sombras (por
   * cima dos truques conhecidos)". A coluna concorda com o que o grupo tem (knownColumnsPhrase).
   */
  title: string
  /** O rótulo do slot de onde vêm ("Segredos Mágicos", "Truques do Livro das Sombras"). */
  label: string
  spells: Spell[]
}

/**
 * A coluna de que o grupo fala, concordando com o que ele tem: só truques → "truques conhecidos"
 * (Livro das Sombras, p. 59; Segredo truque, que ocupa vaga de Truques Conhecidos); só magias de 1º
 * nível ou mais → "conhecidas" (as Magias Conhecidas); os dois → "truques e magias conhecidos".
 * `prep` dá a contração: "nos"/"nas" (contam nas…) ou "dos"/"das" (por cima das…).
 */
function knownColumnsPhrase(spells: Spell[], prep: 'em' | 'de'): string {
  const hasCantrip = spells.some(s => s.level === 0)
  const hasSpell = spells.some(s => s.level > 0)
  const masculine = prep === 'em' ? 'nos' : 'dos'
  if (hasCantrip && hasSpell) return `${masculine} truques e magias conhecidos`
  if (hasCantrip) return `${masculine} truques conhecidos`
  return prep === 'em' ? 'nas conhecidas' : 'das conhecidas'
}

/**
 * As magias de slot da classe em grupos, para quem lê a ficha saber quais estão dentro do número de
 * conhecidas: os Segredos Mágicos do bardo, que ocupam vaga das colunas (p. 54, knownSecrets), e,
 * um grupo por rótulo de slot, as que vêm por cima — os Adicionais do Colégio do Conhecimento
 * (p. 55), os truques do Livro das Sombras (p. 59) e, um grupo por opção, a magia que uma opção
 * ensina (convocar familiar do Pacto da Corrente, p. 58). Grupo vazio fica de fora.
 */
export function getSecretSpellGroups(caster: CasterEntry): SecretSpellGroup[] {
  const { entry } = caster
  const { progressionChoices } = entry.classChoices
  const inColumns = new Set([...caster.knownSecrets.cantrips, ...caster.knownSecrets.spells])
  const toSpells = (ids: string[]) => ids.map(getSpell).filter((s): s is Spell => s !== undefined)
  const secrets = toSpells(caster.bonusSpells.filter(id => inColumns.has(id)))
  const groups: SecretSpellGroup[] = [{
    kind: 'in-columns',
    title: `Segredos Mágicos (contam ${knownColumnsPhrase(secrets, 'em')})`,
    label: 'Segredos Mágicos',
    spells: secrets,
  }]
  const additionalByLabel = new Map<string, string[]>()
  const placed = new Set(inColumns)
  const slots = getProgressionSlotsUpToLevel(entry.classId, entry.classChoices.subclass, entry.level, progressionChoices)
  for (const slot of slots.filter(isSpellChoiceSlot)) {
    for (const id of progressionChoices[slot.id] ?? []) {
      if (placed.has(id)) continue
      placed.add(id)
      additionalByLabel.set(slot.label, [...(additionalByLabel.get(slot.label) ?? []), id])
    }
  }
  for (const granted of getGrantedSpellGroups(entry)) {
    const ids = granted.spellIds.filter(id => !placed.has(id))
    ids.forEach(id => placed.add(id))
    if (ids.length > 0) additionalByLabel.set(granted.label, [...(additionalByLabel.get(granted.label) ?? []), ...ids])
  }
  for (const [label, ids] of additionalByLabel) {
    const spells = toSpells(ids)
    groups.push({ kind: 'additional', title: `${label} (por cima ${knownColumnsPhrase(spells, 'de')})`, label, spells })
  }
  return groups.filter(g => g.spells.length > 0)
}

/** "Bola de Fogo (3º)", "Raio de Fogo (truque)" — como um Segredo aparece na Revisão e no PDF. */
export function formatSecretSpellName(spell: Spell): string {
  return `${spell.name} (${spell.level === 0 ? 'truque' : `${spell.level}º`})`
}

/**
 * Uma magia de um grupo de getSecretSpellGroups na Revisão e no PDF: com o nível
 * (formatSecretSpellName), salvo no grupo só de truques — o título já diz "truques conhecidos"
 * (Truques do Livro das Sombras, Segredo truque), e o "(truque)" em cada item sobraria.
 */
export function formatSecretGroupSpellName(group: SecretSpellGroup, spell: Spell): string {
  return group.spells.every(s => s.level === 0) ? spell.name : formatSecretSpellName(spell)
}

// ── Magias ensinadas por talento (Iniciado em Magia, p. 170) ──────────────────

/** O que um talento que ensina magias oferece (`choices.spellChoice` em feats.json). */
export type FeatSpellChoice = NonNullable<FeatureChoices['spellChoice']>

/** As escolhas de um talento que ensina magias, só as válidas (getFeatSpellPicks). */
export type FeatSpellPicks = {
  /** A classe escolhida, se é uma das que o talento oferece; senão null (e nada mais vale). */
  spellClass: SpellClass | null
  cantrips: string[]
  spells: string[]
}

/**
 * O que vale das escolhas gravadas: a classe, se o talento a oferece, e, da lista DELA, os truques
 * e as magias do nível do talento, sem repetir e até o que o talento dá. O resto (ficha importada
 * ou editada, magia de outra lista) não entra na ficha — e a escolha volta a ficar pendente.
 */
export function getFeatSpellPicks(choice: FeatSpellChoice, selections: FeatSelections): FeatSpellPicks {
  const picked = selections.spellClass
  const spellClass = picked && choice.classes.includes(picked) ? (picked as SpellClass) : null
  if (!spellClass) return { spellClass: null, cantrips: [], spells: [] }
  const valid = (ids: string[] | undefined, level: number, max: number) => [...new Set(ids ?? [])]
    .filter(id => {
      const spell = getSpell(id)
      return !!spell && spell.level === level && spell.classes.includes(spellClass)
    })
    .slice(0, max)
  return {
    spellClass,
    cantrips: valid(selections.cantrips, 0, choice.cantrips),
    spells: valid(selections.spells, choice.spellLevel, choice.spells),
  }
}

/** As magias de um nível da lista da classe, em ordem alfabética — o catálogo do slot do talento. */
export function getFeatSpellOptions(spellClass: SpellClass, level: number): Spell[] {
  return getSpellsByLevel(spellClass, level).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}

/**
 * Atributo de conjuração das magias do talento: o da classe escolhida (Carisma para bardo, bruxo e
 * feiticeiro; Sabedoria para clérigo e druida; Inteligência para mago — p. 170), lido da
 * conjuração dela em classes.json.
 */
export function getFeatSpellcastingAbility(spellClass: SpellClass): AbilityScore | null {
  return getClass(spellClass)?.spellcasting?.ability ?? null
}

/** "Iniciado em Magia (Mago)" — a fonte das magias do talento na ficha e no aviso de repetida. */
export function formatFeatSpellSource(featName: string, spellClass: SpellClass): string {
  return `${featName} (${getClass(spellClass)?.name ?? spellClass})`
}

/** Como a magia de 1º nível do talento se usa: a regra da p. 170, que vale só para ela. */
export const FEAT_SPELL_USAGE = '1×/descanso longo, no menor nível possível'

/** As magias que um talento ensina, como a seção Magias da Revisão e do PDF mostra. */
export type FeatSpellBlock = {
  featId: string
  /** "Iniciado em Magia (Mago)". */
  label: string
  spellClass: SpellClass
  ability: AbilityScore
  /** CD e ataque pelo atributo da classe escolhida, com os atributos FINAIS e a proficiência do personagem. */
  saveDc: number
  attackBonus: string
  cantrips: Spell[]
  spells: Spell[]
  /** Título das magias de 1º nível ou mais, com o uso: "1º nível — 1×/descanso longo, ...". */
  spellsTitle: string
}

/**
 * Os talentos que ensinam magias (Iniciado em Magia), um bloco por talento com a classe escolhida:
 * os truques (à vontade) e a magia de 1º nível (uma vez por descanso longo), com a CD e o ataque
 * pelo atributo de conjuração daquela classe. Vale para qualquer personagem, conjurador ou não.
 */
export function getFeatSpellBlocks(
  draft: CharacterDraft,
  finalScores: Partial<Record<AbilityScore, number | null>>,
): FeatSpellBlock[] {
  return getOwnedFeats(draft).flatMap((feat): FeatSpellBlock[] => {
    const choice = feat.effects?.choices?.spellChoice
    if (!choice) return []
    const picks = getFeatSpellPicks(choice, draft.featSelections[feat.id] ?? {})
    const sc = picks.spellClass ? getClass(picks.spellClass)?.spellcasting : undefined
    if (!picks.spellClass || !sc) return []
    const toSpells = (ids: string[]) => ids.map(getSpell).filter((s): s is Spell => s !== undefined)
    const level = draft.level ?? 1
    return [{
      featId: feat.id,
      label: formatFeatSpellSource(feat.name, picks.spellClass),
      spellClass: picks.spellClass,
      ability: sc.ability,
      saveDc: getSpellSaveDC(sc, finalScores, level),
      attackBonus: formatSpellAttackBonus(sc, finalScores, level),
      cantrips: toSpells(picks.cantrips),
      spells: toSpells(picks.spells),
      spellsTitle: `${choice.spellLevel}º nível — ${FEAT_SPELL_USAGE}`,
    }]
  })
}

/** A magia de 1º nível escolhida no talento (o nome do recurso de uso), ou undefined. */
export function getFeatChosenSpell(choice: FeatSpellChoice, selections: FeatSelections): Spell | undefined {
  const [id] = getFeatSpellPicks(choice, selections).spells
  return id ? getSpell(id) : undefined
}

// ── O truque escolhido na raça e na subclasse ──────────────────────────────────

/**
 * Um truque gravado que a escolha não aceita: fora da lista dela (ficha importada, raça ou
 * subclasse trocada para outra com outra lista), magia que não é truque, ou o texto livre do campo
 * de antes do seletor do Domínio da Natureza. A escolha fica no draft, marcada no seletor com o
 * aviso, e a etapa dona não fecha até a troca: nunca some em silêncio.
 */
export type InvalidCantrip = {
  /** O valor gravado: o id da magia ou o texto. */
  value: string
  /** De onde o truque tem de sair: "da lista de magias de mago". */
  list: string
}

/** "da lista de magias de mago", "da lista de magias de druida". */
function cantripListLabel(classId: string): string {
  return `da lista de magias de ${getClass(classId)?.name.toLowerCase() ?? classId}`
}

/**
 * Os truques que a escolha de truque da raça aceita: os da lista de magias de mago (o Alto Elfo,
 * "um truque, à sua escolha, da lista de truques do mago", pág. 24, linhas 1882-1884) ou os que o
 * traço lista. Fonte única do seletor da etapa Raça, da validação e da ficha.
 */
export function getRaceCantripOptions(choice: CantripChoice): Spell[] {
  return choice.from === 'wizard-list'
    ? getCantrips('wizard')
    : SPELLS.filter(s => s.level === 0 && choice.from.includes(s.id))
}

/** O truque gravado na escolha da raça que ela não aceita, ou null (vale, ou nada gravado). */
export function findInvalidRaceCantrip(choice: CantripChoice, value: string | undefined): InvalidCantrip | null {
  if (!value || getRaceCantripOptions(choice).some(s => s.id === value)) return null
  return { value, list: choice.from === 'wizard-list' ? cantripListLabel('wizard') : 'das opções do traço' }
}

/** A escolha de truque da raça e da sub-raça da ficha (o Alto Elfo), ou null sem ela. */
function getRaceCantripChoice(draft: CharacterDraft): CantripChoice | null {
  const race = draft.race ? getRace(draft.race) : undefined
  if (!race) return null
  const subrace = draft.subrace ? getSubrace(race, draft.subrace) ?? null : null
  return getAllChoices(race, subrace).find((c): c is CantripChoice => c.kind === 'cantrip') ?? null
}

/** O truque da raça que vale: o escolhido, quando a escolha da raça o aceita. */
export function getValidRaceCantrip(draft: CharacterDraft): { spell: Spell; choice: CantripChoice } | null {
  const choice = getRaceCantripChoice(draft)
  const id = draft.raceChoices.cantrip
  const spell = choice && id ? getRaceCantripOptions(choice).find(s => s.id === id) : undefined
  return choice && spell ? { spell, choice } : null
}

/** O truque da raça gravado que a escolha dela não aceita (a etapa Raça não fecha), ou null. */
export function getInvalidRaceCantrip(draft: CharacterDraft): InvalidCantrip | null {
  const choice = getRaceCantripChoice(draft)
  return choice ? findInvalidRaceCantrip(choice, draft.raceChoices.cantrip) : null
}

/**
 * Os truques que a subclasse deixa escolher (`extras.cantripChoice`, a classe da lista): o Acólito
 * da Natureza, "um truque de druida, à sua escolha" (Domínio da Natureza, pág. 69, linhas
 * 5737-5741). Vazia para a subclasse sem a escolha.
 */
export function getSubclassCantripOptions(classId: string, subclassId: string | null): Spell[] {
  const cls = getClass(classId)
  const list = cls && subclassId ? getSubclass(cls, subclassId)?.extras?.cantripChoice : null
  return list ? getCantrips(list) : []
}

/**
 * O truque gravado na subclasse que a lista dela não aceita, ou null: vale, nada gravado, ou a
 * subclasse ainda não chegou no nível (a escolha só existe com ela).
 */
export function findInvalidSubclassCantrip(
  cls: GameClass,
  choices: Pick<ClassChoiceSelections, 'subclass' | 'subclassExtras'>,
  level: number,
): InvalidCantrip | null {
  const value = choices.subclassExtras.cantrip
  const list = choices.subclass ? getSubclass(cls, choices.subclass)?.extras?.cantripChoice : null
  if (!value || !list || cls.subclassLevel > level) return null
  return getCantrips(list).some(s => s.id === value) ? null : { value, list: cantripListLabel(list) }
}

/**
 * Os truques de subclasse que valem, de cada classe da multiclasse: o escolhido, com a subclasse
 * no nível e a lista dela o aceitando. A sobra de outra subclasse (trocada, ficha importada) e o
 * truque fora da lista não viram magia.
 */
export function getValidSubclassCantrips(draft: CharacterDraft): { cls: GameClass; subclass: ClassSubclass; spell: Spell }[] {
  return allClassEntries(draft).flatMap(entry => {
    const cls = getClass(entry.classId)
    const subclass = cls && entry.classChoices.subclass ? getSubclass(cls, entry.classChoices.subclass) : undefined
    const id = entry.classChoices.subclassExtras.cantrip
    if (!cls || !subclass || !id || cls.subclassLevel > entry.level) return []
    const spell = getSubclassCantripOptions(cls.id, subclass.id).find(s => s.id === id)
    return spell ? [{ cls, subclass, spell }] : []
  })
}

/** Os truques de subclasse gravados que a lista não aceita, por classe (a etapa Classe não fecha). */
export function getInvalidSubclassCantrips(draft: CharacterDraft): { classId: string; invalid: InvalidCantrip }[] {
  return allClassEntries(draft).flatMap(entry => {
    const cls = getClass(entry.classId)
    const invalid = cls ? findInvalidSubclassCantrip(cls, entry.classChoices, entry.level) : null
    return invalid ? [{ classId: entry.classId, invalid }] : []
  })
}

/** "Raio de Fogo não é truque da lista de magias de druida: troque por um da lista". */
export function formatInvalidCantrip(invalid: InvalidCantrip): string {
  const spell = getSpell(invalid.value)
  return `${spell ? spell.name : `"${invalid.value}"`} não é truque ${invalid.list}: troque por um da lista`
}

// ── Magia repetida entre fontes (decisão do usuário, 2026-10-25) ──────────────

/** De onde vêm magias da ficha, para achar a mesma magia em duas (getRepeatedSpells). */
export type SpellSource = {
  /** Estável: 'class:wizard', 'secrets:bard:Segredos Mágicos', 'subclass:nature-domain', 'race-cantrip', 'race-innate', 'feat:iniciado-em-magia'. */
  key: string
  /** "Mago", "Guerreiro (Cavaleiro Arcano)", "Bardo — Segredos Mágicos", "Clérigo (Domínio da Natureza)", "Alto Elfo (raça)", "Iniciado em Magia (Mago)". */
  label: string
  /** Classe conjuradora dona da fonte (a seção da etapa Magias); null para a raça e o talento. */
  classId: string | null
  spellIds: string[]
}

/**
 * As fontes de magia da ficha: cada classe conjuradora ativa (truques, os dados pela
 * característica inclusos, e magias — getCasterEntries), os Segredos Mágicos dela por slot, o
 * truque escolhido na subclasse (Domínio da Natureza) e o escolhido na raça (Alto Elfo), só quando a
 * escolha os aceita, os truques inatos da raça e os truques de talento (Iniciado em Magia). Das magias inatas de 1º nível ou mais a raça dá um uso sem espaço por descanso longo
 * (p. 24, 43), o que a magia da classe não repete — por isso só os truques inatos entram; pelo
 * mesmo motivo, só os truques do talento (a magia de 1º dele tem o uso por descanso longo, p. 170).
 */
export function getSpellSources(draft: CharacterDraft): SpellSource[] {
  const sources: SpellSource[] = []
  for (const caster of getCasterEntries(draft)) {
    const { entry, casting } = caster
    sources.push({
      key: `class:${entry.classId}`,
      label: casting.label,
      classId: entry.classId,
      spellIds: [...caster.cantrips, ...caster.spells],
    })
    const bySlotLabel = new Map<string, string[]>()
    for (const slot of getProgressionSlotsUpToLevel(entry.classId, entry.classChoices.subclass, entry.level, entry.classChoices.progressionChoices).filter(isSpellChoiceSlot)) {
      const picked = entry.classChoices.progressionChoices[slot.id] ?? []
      bySlotLabel.set(slot.label, [...(bySlotLabel.get(slot.label) ?? []), ...picked])
    }
    for (const [slotLabel, ids] of bySlotLabel) {
      if (ids.length === 0) continue
      sources.push({
        key: `secrets:${entry.classId}:${slotLabel}`,
        label: `${casting.label} — ${slotLabel}`,
        classId: entry.classId,
        spellIds: ids,
      })
    }
    // Magia que uma opção ensina (convocar familiar do Pacto da Corrente): também é uma fonte.
    for (const granted of getGrantedSpellGroups(entry)) {
      sources.push({
        key: `granted:${entry.classId}:${granted.label}`,
        label: `${casting.label} — ${granted.label}`,
        classId: entry.classId,
        spellIds: granted.spellIds,
      })
    }
  }
  // O truque de subclasse (o Acólito da Natureza): da classe dona, na seção dela da etapa Magias.
  for (const { cls, subclass, spell } of getValidSubclassCantrips(draft)) {
    sources.push({ key: `subclass:${subclass.id}`, label: `${cls.name} (${subclass.name})`, classId: cls.id, spellIds: [spell.id] })
  }
  const race = draft.race ? getRace(draft.race) : undefined
  if (race) {
    const subrace = draft.subrace ? getSubrace(race, draft.subrace) ?? null : null
    const label = `${subrace?.name ?? race.name} (raça)`
    const cantrip = getValidRaceCantrip(draft)
    if (cantrip) {
      sources.push({ key: 'race-cantrip', label, classId: null, spellIds: [cantrip.spell.id] })
    }
    const innateCantrips = getAvailableInnateSpells(race, subrace, draft.level ?? 1)
      .map(s => s.spellId)
      .filter(id => getSpell(id)?.level === 0)
    if (innateCantrips.length > 0) {
      sources.push({ key: 'race-innate', label, classId: null, spellIds: innateCantrips })
    }
  }
  // Talento (Iniciado em Magia): os truques. A magia de 1º nível fica de fora pelo mesmo motivo das
  // inatas: o uso do talento por descanso longo (p. 170) não se repete na magia da classe.
  for (const feat of getOwnedFeats(draft)) {
    const choice = feat.effects?.choices?.spellChoice
    if (!choice) continue
    const picks = getFeatSpellPicks(choice, draft.featSelections[feat.id] ?? {})
    if (!picks.spellClass || picks.cantrips.length === 0) continue
    sources.push({
      key: `feat:${feat.id}`,
      label: formatFeatSpellSource(feat.name, picks.spellClass),
      classId: null,
      spellIds: picks.cantrips,
    })
  }
  return sources.map(s => ({ ...s, spellIds: [...new Set(s.spellIds)] }))
}

/** Uma magia que aparece em mais de uma fonte da ficha. */
export type RepeatedSpell = {
  spellId: string
  name: string
  /** As fontes onde ela está, na ordem da ficha (sem `spellIds`). */
  sources: Omit<SpellSource, 'spellIds'>[]
}

/**
 * A mesma magia escolhida em duas fontes — duas classes da multiclasse (mago e Cavaleiro Arcano),
 * um Segredo Mágico igual a magia de outra classe, o truque da raça igual ao da classe. A regra não
 * proíbe (cada magia fica associada a uma classe, p. 166), mas não faz sentido e quase sempre é
 * engano: a ficha AVISA na etapa Magias e na Revisão, sem bloquear nem apagar (decisão do
 * usuário, 2026-10-25) — por isso não entra em isStepComplete nem em pendingReasons.
 */
export function getRepeatedSpells(draft: CharacterDraft): RepeatedSpell[] {
  const where = new Map<string, Omit<SpellSource, 'spellIds'>[]>()
  for (const { spellIds, ...source } of getSpellSources(draft)) {
    for (const id of spellIds) where.set(id, [...(where.get(id) ?? []), source])
  }
  return [...where]
    .filter(([, sources]) => sources.length > 1)
    .map(([spellId, sources]) => ({ spellId, name: getSpell(spellId)?.name ?? spellId, sources }))
}

/** Linha da Revisão, da ficha e da etapa Magias: onde a magia aparece e o que fazer. */
export function formatRepeatedSpell(repeated: RepeatedSpell): string {
  return `${repeated.name} aparece em ${joinPt(repeated.sources.map(s => s.label))}. `
    + 'Repetir não é proibido, mas gasta uma escolha à toa — provavelmente foi engano: troque uma delas.'
}

/**
 * Nota curta do card da etapa Magias, para a seção `sourceKey` (a classe dona do card): "também
 * em Feiticeiro". Por magia repetida que está nessa fonte.
 */
export function getRepeatedSpellNotes(repeated: RepeatedSpell[], sourceKey: string): Record<string, string> {
  const notes: Record<string, string> = {}
  for (const r of repeated) {
    if (!r.sources.some(s => s.key === sourceKey)) continue
    notes[r.spellId] = `também em ${joinPt(r.sources.filter(s => s.key !== sourceKey).map(s => s.label))}`
  }
  return notes
}

/**
 * Notas dos cards da seção de uma classe na etapa Magias. A grade mostra as escolhas da classe e os
 * Segredos que ocupam vaga das colunas (knownSecrets); cada card é de UMA fonte — a classe, ou o
 * slot de Segredo que conta nas conhecidas quando a magia não é escolha da classe — e a nota lista
 * as outras, inclusive as da mesma classe ("também em Bruxo — Truques do Livro das Sombras").
 * Juntar as notas de todas as fontes da classe fazia a nota de um slot sobrescrever a da classe e
 * apontar para ela mesma ("também em Bruxo").
 */
export function getSpellCardNotes(repeated: RepeatedSpell[], caster: CasterEntry): Record<string, string> {
  const { entry } = caster
  const classKey = `class:${entry.classId}`
  const columnSecretKeys = new Set(
    getProgressionSlotsUpToLevel(entry.classId, entry.classChoices.subclass, entry.level, entry.classChoices.progressionChoices)
      .filter(slot => isSpellChoiceSlot(slot) && slot.countsAsKnownSpell)
      .map(slot => `secrets:${entry.classId}:${slot.label}`),
  )
  const inColumns = new Set([...caster.knownSecrets.cantrips, ...caster.knownSecrets.spells])
  const notes: Record<string, string> = {}
  for (const r of repeated) {
    const own = r.sources.find(s => s.key === classKey)
      ?? (inColumns.has(r.spellId) ? r.sources.find(s => columnSecretKeys.has(s.key)) : undefined)
    if (!own) continue
    notes[r.spellId] = `também em ${joinPt(r.sources.filter(s => s.key !== own.key).map(s => s.label))}`
  }
  return notes
}

// ── Restrição de escola (Cavaleiro Arcano p. 86, Trapaceiro Arcano p. 93) ──────

export type SchoolRestrictionStatus = {
  schools: SpellSchool[]
  /** Quantas magias conhecidas podem ser de qualquer escola até este nível da classe. */
  freeSlots: number
  /** Quantas das escolhidas já estão fora das escolas. */
  freeUsed: number
}

/** A magia (de 1° nível ou superior) cai fora das escolas da restrição? Truques nunca. */
export function isOutsideSchoolRestriction(spellcasting: ClassSpellcasting, spell: Spell): boolean {
  const restriction = spellcasting.schoolRestriction
  return !!restriction && spell.level > 0 && !restriction.schools.includes(spell.school)
}

/**
 * Situação da restrição de escola: as escolhas livres acumuladas até o nível da classe (uma das três
 * iniciais e as do 8°, 14° e 20°) contra as escolhidas fora da escola. null sem restrição.
 */
export function getSchoolRestrictionStatus(
  spellcasting: ClassSpellcasting,
  classLevel: number,
  spellIds: string[],
): SchoolRestrictionStatus | null {
  const restriction = spellcasting.schoolRestriction
  if (!restriction) return null
  const freeSlots = restriction.freeChoices
    .filter(c => classLevel >= c.level)
    .reduce((sum, c) => sum + c.count, 0)
  const freeUsed = spellIds.filter(id => {
    const spell = getSpell(id)
    return !!spell && isOutsideSchoolRestriction(spellcasting, spell)
  }).length
  return { schools: restriction.schools, freeSlots, freeUsed }
}

/** A restrição de escola ainda deixa acrescentar esta magia? (fora da escola só com escolha livre sobrando) */
export function isAllowedBySchoolRestriction(
  spellcasting: ClassSpellcasting,
  classLevel: number,
  spellIds: string[],
  spell: Spell,
): boolean {
  if (!isOutsideSchoolRestriction(spellcasting, spell)) return true
  const status = getSchoolRestrictionStatus(spellcasting, classLevel, spellIds)
  return !status || status.freeUsed < status.freeSlots
}

/** Wizard spellbook size at a given level (6 at level 1, +2 per level). */
export function getWizardSpellbookSize(charLevel: number): number {
  return 6 + 2 * (Math.max(1, charLevel) - 1)
}

// ── Spell casting stats ───────────────────────────────────────────────────────

// Só o atributo pesa: a conjuração da classe e a de fora dela (a raça, o truque da subclasse,
// `getOtherSpellcastings`) passam pela mesma conta.
export function getSpellSaveDC(
  spellcasting: Pick<ClassSpellcasting, 'ability'>,
  abilityScores: Partial<Record<AbilityScore, number | null>>,
  level = 1,
): number {
  const score = abilityScores[spellcasting.ability] ?? 10
  return 8 + getProficiencyBonus(level) + calculateModifier(score)
}

export function getSpellAttackBonus(
  spellcasting: Pick<ClassSpellcasting, 'ability'>,
  abilityScores: Partial<Record<AbilityScore, number | null>>,
  level = 1,
): number {
  const score = abilityScores[spellcasting.ability] ?? 10
  return getProficiencyBonus(level) + calculateModifier(score)
}

export function formatSpellAttackBonus(
  spellcasting: ClassSpellcasting,
  abilityScores: Partial<Record<AbilityScore, number | null>>,
  level = 1,
): string {
  const bonus = getSpellAttackBonus(spellcasting, abilityScores, level)
  return bonus >= 0 ? `+${bonus}` : `${bonus}`
}

/** Foco e rituais de uma classe conjuradora, já em texto — a Revisão e a ficha imprimível leem daqui. */
export type CastingAids = {
  /** `null` quando o livro não dá foco à classe (patrulheiro do PHB 2014). */
  focus: string | null
  /** `null` quando a classe não conjura rituais. */
  ritual: string | null
}

/**
 * Com quais magias a Conjuração de Ritual da classe vale (págs. 203-204, linhas 18174-18191, e a
 * característica de cada classe): o mago, qualquer uma do grimório, mesmo sem prepará-la (pág. 96);
 * o clérigo e o druida, as preparadas (págs. 65 e 73, pelo inglês: ver pt-BR × inglês no CLAUDE.md);
 * o bardo, as que conhece (pág. 53). null para quem não tem a característica. Uma regra só: o texto
 * da Revisão (`describeCastingAids`) e o grimório do jogo (`canCastAsRitual`) leem daqui.
 */
export function getRitualRule(spellcasting: ClassSpellcasting): RitualRule | null {
  if (!spellcasting.ritualCasting) return null
  return spellcasting.type === 'hybrid' ? 'spellbook' : spellcasting.type === 'prepared' ? 'prepared' : 'known'
}

const RITUAL_WHICH: Record<RitualRule, string> = {
  spellbook: 'qualquer magia com o descritor ritual que esteja no grimório, mesmo sem prepará-la',
  prepared: 'as magias com o descritor ritual que você tem preparadas',
  known: 'as magias com o descritor ritual que você conhece',
}

/** O status do grimório que cada regra de ritual alcança. */
const RITUAL_STATUS: Record<RitualRule, SpellbookStatus> = { spellbook: 'inSpellbook', prepared: 'prepared', known: 'known' }

/**
 * A magia vai como ritual (págs. 203-204): tem o descritor e a característica de quem a dá alcança
 * o jeito como ela está no grimório — a do grimório do mago, a preparada do clérigo e do druida, a
 * conhecida do bardo. Na multiclasse, a característica de uma classe vale só para as magias dela
 * (pág. 166): por isso a pergunta é feita a cada conjuração. `grantedAsRitual`: a opção que ensinou
 * a magia também a deixa ir como ritual (o Pacto da Corrente: convocar familiar, pág. 58).
 */
export function canCastAsRitual(
  rule: RitualRule | null,
  status: SpellbookStatus,
  spell: Pick<Spell, 'ritual'>,
  grantedAsRitual = false,
): boolean {
  if (!spell.ritual) return false
  return grantedAsRitual || (rule !== null && RITUAL_STATUS[rule] === status)
}

/**
 * O foco substitui os componentes materiais que não têm custo indicado (p. 204) — é o que faz o
 * alaúde do bardo valer pela "lã" da Ilusão Menor. O ritual leva 10 minutos a mais e não gasta
 * espaço (p. 202); quais magias valem depende da classe (`getRitualRule`).
 */
export function describeCastingAids(spellcasting: ClassSpellcasting): CastingAids {
  const focus = spellcasting.focus
    ? `Foco de conjuração: ${spellcasting.focus} — substitui componentes materiais sem custo indicado.`
    : null
  const rule = getRitualRule(spellcasting)
  if (!rule) return { focus, ritual: null }
  return { focus, ritual: `Rituais: conjura como ritual ${RITUAL_WHICH[rule]} (+10 minutos, sem gastar espaço).` }
}

/**
 * O "Em níveis superiores" do texto da magia (`spells.json`), sem o título: o que o espaço acima do
 * nível dela muda. A folha de conjurar o lê quando o dano estruturado da magia ainda não chegou (os
 * lotes de `spell-mechanics.json`). Null para a magia sem a seção.
 */
export function getHigherLevelsText(spell: Pick<Spell, 'description'>): string | null {
  const heading = /^##\s*Em níveis superiores\s*$/im.exec(spell.description)
  if (!heading) return null
  // A seção é a última do texto, e parágrafo nunca leva o "## " do título (bookText.test.ts).
  const text = spell.description.slice(heading.index + heading[0].length)
    .split('\n').map(line => line.trim()).filter(Boolean).join(' ')
  return text || null
}

/**
 * A magia tem componente verbal (pág. 205, linhas 18254-18261): quem não pode falar não a conjura.
 * Lido da lista antes do material entre parênteses ("V, S, M (…)").
 */
export function hasVerbalComponent(spell: Pick<Spell, 'components'>): boolean {
  return spell.components.split('(')[0].split(',').some(c => c.trim() === 'V')
}

/**
 * O tempo de conjuração no turno (pág. 204, linhas 18200-18228): a ação, a ação bônus, a reação ou
 * mais que isso (minutos, horas: gasta a ação a cada turno e pede concentração enquanto se conjura,
 * fora do checklist). Lido dos valores de `spells.json → castingTime` ("1 reação, que você faz
 * quando…", com o gatilho). O único composto, "1 ação ou 8 horas" (ampliar plantas), fica com a
 * ação, a forma que cabe no turno: a de 8 horas não marca nada, e o toque no checklist corrige.
 */
export function castingTimeKind(spell: Pick<Spell, 'castingTime'>): CastingTimeKind {
  const time = spell.castingTime.trim()
  if (/^1 ação bônus\b/.test(time)) return 'bonusAction'
  if (/^1 reação\b/.test(time)) return 'reaction'
  if (/^1 ação\b/.test(time)) return 'action'
  return 'longer'
}

/** As parcelas da conta das preparadas: o modificador e o nível na classe (a metade, no paladino). */
function preparedSpellParts(
  spellcasting: ClassSpellcasting,
  abilityScores: Partial<Record<AbilityScore, number | null>>,
  level: number,
): { modifier: number; levelPart: number; halfLevel: boolean; sum: number; total: number } {
  const modifier = calculateModifier(abilityScores[spellcasting.ability] ?? 10)
  // Paladino: "metade do seu nível de paladino, arredondado para baixo" (p. 110).
  const halfLevel = spellcasting.preparedFormula?.includes('metade') ?? false
  const levelPart = halfLevel ? Math.floor(level / 2) : level
  const sum = modifier + levelPart
  return { modifier, levelPart, halfLevel, sum, total: Math.max(1, sum) }
}

export function getMaxPreparedSpells(
  spellcasting: ClassSpellcasting,
  abilityScores: Partial<Record<AbilityScore, number | null>>,
  level = 1,
): number {
  return preparedSpellParts(spellcasting, abilityScores, level).total
}

/** Quantas magias a classe prepara, com a conta (getPreparedSpellCount). */
export type PreparedSpellCount = {
  /** O modificador + o nível na classe (a metade, para baixo, no paladino); no mínimo 1. */
  total: number
  /**
   * "modificador de Sabedoria (+3) + nível de clérigo (3) = 6"; no paladino, "+ metade do nível de
   * paladino, para baixo (2)"; abaixo de 1, "… = 0; o mínimo é 1".
   */
  formula: string
}

/**
 * Quantas magias a classe prepara, com a conta do livro: "seu modificador de Sabedoria + seu nível
 * de clérigo (mínimo de uma magia)" (clérigo, p. 65; druida, p. 73; o mago, do grimório, p. 96) e
 * "modificador de Carisma + metade do seu nível de paladino, arredondado para baixo (mínimo de uma
 * magia)" (p. 110). Na multiclasse, cada classe à parte, pelo nível nela (p. 166). Os atributos são
 * os finais (getFinalAbilityScores). Null para quem não prepara (as conhecidas da tabela).
 */
export function getPreparedSpellCount(
  casting: EntrySpellcasting,
  classLevel: number,
  abilityScores: Partial<Record<AbilityScore, number | null>>,
): PreparedSpellCount | null {
  const sc = casting.spellcasting
  if (!sc.preparedFormula) return null
  const { modifier, levelPart, halfLevel, sum, total } = preparedSpellParts(sc, abilityScores, classLevel)
  // Quem prepara é a classe, e o rótulo da conjuração de classe é o nome dela ("Clérigo").
  const className = casting.label.toLowerCase()
  const levelTerm = halfLevel ? `metade do nível de ${className}, para baixo` : `nível de ${className}`
  const formula = `modificador de ${ABILITY_LABELS[sc.ability].long} (${formatModifier(modifier)}) + ${levelTerm} (${levelPart}) = ${sum}`
  return { total, formula: sum < 1 ? `${formula}; o mínimo é 1` : formula }
}

/** A classe que prepara com menos magias preparadas que a conta do livro (getPreparedSpellShortfall). */
export type PreparedSpellShortfall = {
  /** O rótulo da conjuração ("Clérigo"). */
  label: string
  chosen: number
  total: number
  missing: number
  /** A conta (PreparedSpellCount.formula). */
  formula: string
}

/**
 * Faltam magias preparadas? Decisão do dono de 2026-12-10: a etapa Magias pede o número do livro
 * (getPreparedSpellCount), e a ficha com menos fica pendente, com o motivo dizendo quantas faltam e
 * a conta. Só o clérigo, o druida e o paladino escolhem as preparadas na etapa; o mago escolhe o
 * grimório e prepara dele na mesa (p. 96). Null quando não falta.
 */
export function getPreparedSpellShortfall(
  casting: EntrySpellcasting,
  classLevel: number,
  choices: SpellChoices,
  finalScores: Partial<Record<AbilityScore, number | null>>,
): PreparedSpellShortfall | null {
  if (casting.spellcasting.type !== 'prepared') return null
  const count = getPreparedSpellCount(casting, classLevel, finalScores)
  if (!count) return null
  const chosen = choices.spells.length
  const missing = count.total - chosen
  if (missing <= 0) return null
  return { label: casting.label, chosen, total: count.total, missing, formula: count.formula }
}

/** As de cada classe que conjura: travam a etapa Magias (draftValidation) e viram motivo (pendingReasons). */
export function getPreparedSpellShortfalls(
  casters: CasterEntry[],
  finalScores: Partial<Record<AbilityScore, number | null>>,
): PreparedSpellShortfall[] {
  return casters.flatMap(caster => {
    const shortfall = getPreparedSpellShortfall(caster.casting, caster.entry.level, caster.entry.spellChoices, finalScores)
    return shortfall ? [shortfall] : []
  })
}

/**
 * Quantas magias de 1° nível ou superior a classe escolhe na etapa: preparadas (fórmula), o
 * grimório do mago, ou as conhecidas da tabela (a da subclasse, no Cavaleiro/Trapaceiro Arcano).
 */
export function getSpellsToChoose(
  casting: EntrySpellcasting,
  classLevel: number,
  abilityScores: Partial<Record<AbilityScore, number | null>>,
): number {
  const sc = casting.spellcasting
  if (sc.type === 'prepared') return getMaxPreparedSpells(sc, abilityScores, classLevel)
  if (sc.type === 'hybrid') return getWizardSpellbookSize(classLevel)
  return getSpellsKnownCount(casting.casterId, classLevel) || sc.spellsAtLevel1
}

/**
 * Uma coluna de conhecidas (truques ou magias) da etapa Magias: o total da tabela, quanto os
 * Segredos Mágicos já ocupam e quanto sobra para escolher. Um Segredo que repete uma escolhida
 * não ocupa duas vagas (conta uma vez só).
 */
export type KnownColumn = {
  /** Vagas da coluna: tabela, fórmula de preparadas ou grimório. */
  total: number
  /** Escolhidas na etapa (nos truques, com os dados pela característica). */
  chosen: number
  /** Vagas que os Segredos Mágicos já ocupam. */
  fromSecrets: number
  /** O que a etapa deixa escolher: total − fromSecrets. */
  toChoose: number
}

function buildColumn(total: number, chosenIds: string[], secretIds: string[]): KnownColumn {
  const fromSecrets = secretIds.filter(id => !chosenIds.includes(id)).length
  return {
    total,
    chosen: chosenIds.length,
    fromSecrets,
    toChoose: total === Infinity ? Infinity : Math.max(0, total - fromSecrets),
  }
}

/** A coluna Truques Conhecidos da classe, com os Segredos Mágicos que a ocupam. */
export function getCantripColumn(
  casting: EntrySpellcasting,
  classLevel: number,
  choices: SpellChoices,
  secrets: KnownColumnSecrets,
): KnownColumn {
  return buildColumn(
    getCantripsNeeded(casting, classLevel),
    getKnownCantrips(casting.spellcasting, choices),
    secrets.cantrips,
  )
}

/** A coluna de magias (conhecidas, preparadas ou grimório), com os Segredos Mágicos que a ocupam. */
export function getSpellColumn(
  casting: EntrySpellcasting,
  classLevel: number,
  abilityScores: Partial<Record<AbilityScore, number | null>>,
  choices: SpellChoices,
  secrets: KnownColumnSecrets,
): KnownColumn {
  return buildColumn(getSpellsToChoose(casting, classLevel, abilityScores), choices.spells, secrets.spells)
}

/** "12 + 2 de Segredos Mágicos = 14" — de onde vem o total da coluna; null sem Segredo ocupando vaga. */
export function describeSecretsInColumn(column: KnownColumn): string | null {
  if (column.fromSecrets === 0 || column.total === Infinity) return null
  return `${column.toChoose} + ${column.fromSecrets} de Segredos Mágicos = ${column.total}`
}

/**
 * Quantas a classe tem numa coluna, contando os Segredos que a ocupam: "13 + 1 de Segredos Mágicos
 * = 14", ou só "13" sem Segredo. Conta o que está na ficha (escolhidas + Segredos), não o teto.
 */
export function formatColumnCount(column: KnownColumn): string {
  if (column.fromSecrets === 0) return String(column.chosen)
  return `${column.chosen} + ${column.fromSecrets} de Segredos Mágicos = ${column.chosen + column.fromSecrets}`
}

/** Os títulos das colunas de uma classe na Revisão e na ficha imprimível. */
export type CasterColumnHeadings = {
  /** "Truques (3 + 1 de Segredos Mágicos = 4)". */
  cantrips: string
  /** "Conhecidas (13 + 1 de Segredos Mágicos = 14)", ou "Preparadas (5)". */
  spells: string
  /** Há truque na coluna (escolhido ou Segredo)? Sem nenhum, a seção não aparece. */
  hasCantrips: boolean
  hasSpells: boolean
}

/**
 * Títulos com o total de cada coluna — o mesmo número que a etapa Magias mostra — para quem lê a
 * ficha não somar os títulos e chegar a mais magias do que tem (os Segredos já estão dentro).
 */
export function getCasterColumnHeadings(
  caster: CasterEntry,
  finalScores: Partial<Record<AbilityScore, number | null>>,
): CasterColumnHeadings {
  const choices = caster.entry.spellChoices
  const cantrips = getCantripColumn(caster.casting, caster.entry.level, choices, caster.knownSecrets)
  const spells = getSpellColumn(caster.casting, caster.entry.level, finalScores, choices, caster.knownSecrets)
  const word = caster.casting.spellcasting.type === 'prepared' ? 'Preparadas' : 'Conhecidas'
  return {
    cantrips: `Truques (${formatColumnCount(cantrips)})`,
    spells: `${word} (${formatColumnCount(spells)})`,
    hasCantrips: cantrips.chosen + cantrips.fromSecrets > 0,
    hasSpells: spells.chosen + spells.fromSecrets > 0,
  }
}

/** Escolhas além do teto de uma coluna (ver getSpellChoiceOverflows). */
export type SpellChoiceOverflow = {
  /** "Clérigo", ou "Guerreiro (Cavaleiro Arcano)". */
  label: string
  /** Total na coluna: as escolhidas mais as vagas dos Segredos Mágicos. */
  chosen: number
  max: number
  excess: number
  /** Quantas vagas os Segredos Mágicos ocupam nesse total. */
  fromSecrets: number
  /** Texto pronto para a etapa Magias, a Revisão e a ficha imprimível. */
  text: string
}

function countWord(n: number, one: string): string {
  return n === 1 ? one : String(n)
}

/**
 * Mais magias do que o teto da classe permite com os atributos FINAIS (raça + aprimoramentos) —
 * o jogador voltou e baixou o atributo de um conjurador preparado — ou, no bardo, escolhidas
 * contando os Segredos Mágicos por cima (fichas salvas antes de eles ocuparem vaga, p. 54). A
 * ficha não decide qual magia sai: nada é apagado, mas a etapa Magias fica pendente até o jogador
 * desmarcar (getSpellStepOverflows). null quando está dentro do teto.
 */
export function getSpellChoiceOverflow(
  caster: CasterEntry,
  finalScores: Partial<Record<AbilityScore, number | null>>,
): SpellChoiceOverflow | null {
  const col = getSpellColumn(caster.casting, caster.entry.level, finalScores, caster.entry.spellChoices, caster.knownSecrets)
  const chosen = col.chosen + col.fromSecrets
  const max = col.total
  if (max === Infinity || chosen <= max) return null
  const excess = chosen - max
  const type = caster.casting.spellcasting.type
  const what = type === 'prepared' ? 'magias preparadas'
    : type === 'hybrid' ? 'magias no grimório'
    : 'magias conhecidas'
  const label = caster.casting.label
  const text = col.fromSecrets > max
    ? secretsOverflowText(label, col, 'magias de 1º nível ou mais', 'Magias Conhecidas', 'por um truque', 'as', 'escolhidas')
    : col.fromSecrets === 0
    ? `${label}: ${chosen} ${what}, mas o máximo é ${max} — ${excess} a mais. Desmarque ${countWord(excess, 'uma')} na etapa Magias.`
    : `${label}: ${col.chosen} ${what} escolhidas + ${col.fromSecrets} de Segredos Mágicos = ${chosen}, mas o máximo é ${max} — ${excess} a mais. `
      + `Os Segredos Mágicos já ocupam vaga de Magias Conhecidas (p. 54): desmarque ${countWord(excess, 'uma')} das ${col.chosen} escolhidas na etapa Magias `
      + `(fica ${col.chosen - excess} + ${col.fromSecrets} = ${max}).`
  return { label, chosen, max, excess, fromSecrets: col.fromSecrets, text }
}

/**
 * Os Segredos Mágicos sozinhos passam da coluna: desmarcar na etapa Magias não resolve, a troca é
 * de Segredo, na etapa Classe (que fica pendente — getSecretSpellIssues). As escolhidas na etapa
 * Magias, se houver, também sobram.
 */
function secretsOverflowText(
  label: string,
  col: KnownColumn,
  what: string,
  column: string,
  swapFor: string,
  article: 'os' | 'as',
  chosenWord: string,
): string {
  const secretsExcess = col.fromSecrets - col.total
  const also = col.chosen > 0 ? ` Depois, desmarque ${article} ${col.chosen} ${chosenWord} na etapa Magias: a coluna fica toda com os Segredos.` : ''
  return `${label}: ${col.fromSecrets} Segredos Mágicos são ${what}, mas a coluna ${column} tem ${col.total}. `
    + `Na etapa Classe, troque ${secretsExcess} desses Segredos ${swapFor}.${also}`
}

/**
 * Mais truques do que a coluna Truques Conhecidos — no bardo, um Segredo Mágico escolhido como
 * truque, que ocupa vaga dessa coluna (decisão do usuário, ver getKnownColumnSecrets). Aviso,
 * nada apagado. null quando está dentro do teto.
 */
export function getCantripChoiceOverflow(caster: CasterEntry): SpellChoiceOverflow | null {
  const col = getCantripColumn(caster.casting, caster.entry.level, caster.entry.spellChoices, caster.knownSecrets)
  const chosen = col.chosen + col.fromSecrets
  const max = col.total
  if (chosen <= max) return null
  const excess = chosen - max
  const label = caster.casting.label
  const text = col.fromSecrets > max
    ? secretsOverflowText(label, col, 'truques', 'Truques Conhecidos', 'por magia de 1º nível ou mais', 'os', 'escolhidos')
    : col.fromSecrets === 0
    ? `${label}: ${chosen} truques, mas o máximo é ${max} — ${excess} a mais. Desmarque ${countWord(excess, 'um')} na etapa Magias.`
    : `${label}: ${col.chosen} truques escolhidos + ${col.fromSecrets} de Segredos Mágicos = ${chosen}, mas o máximo é ${max} — ${excess} a mais. `
      + `O Segredo Mágico escolhido como truque ocupa vaga de Truques Conhecidos: desmarque ${countWord(excess, 'um')} dos ${col.chosen} escolhidos na etapa Magias `
      + `(fica ${col.chosen - excess} + ${col.fromSecrets} = ${max}).`
  return { label, chosen, max, excess, fromSecrets: col.fromSecrets, text }
}

/**
 * Excessos que travam a etapa Magias (decisão do usuário, 2026-10-25: ficha com escolhas além do
 * teto não conclui). Fica de fora o que só se resolve trocando Segredo Mágico — esse trava a etapa
 * Classe (getSecretSpellIssues).
 */
export function getSpellStepOverflows(
  casters: CasterEntry[],
  finalScores: Partial<Record<AbilityScore, number | null>>,
): SpellChoiceOverflow[] {
  return casters
    .flatMap(caster => getSpellChoiceOverflows(caster, finalScores))
    .filter(o => o.fromSecrets <= o.max)
}

/** Os avisos de excesso da classe — truques e magias — na ordem em que a ficha mostra. */
export function getSpellChoiceOverflows(
  caster: CasterEntry,
  finalScores: Partial<Record<AbilityScore, number | null>>,
): SpellChoiceOverflow[] {
  return [getCantripChoiceOverflow(caster), getSpellChoiceOverflow(caster, finalScores)]
    .filter((o): o is SpellChoiceOverflow => o !== null)
}

export function isSpellStepComplete(
  cls: GameClass | null,
  choices: SpellChoices,
  level = 1,
  subclassId?: string | null,
  /** Escolhas de progressão da classe: os Segredos Mágicos ocupam vaga das colunas (p. 54). */
  progressionChoices: Record<string, string[]> = {},
): boolean {
  const casting = getEntrySpellcasting(cls, subclassId)
  if (!cls || !casting) return true
  if (!isActiveCaster(cls, level, subclassId)) return true

  const sc = casting.spellcasting
  const secrets = getKnownColumnSecrets(cls.id, subclassId, level, progressionChoices)

  const cantrips = getCantripColumn(casting, level, choices, secrets)
  if (cantrips.total > 0 && cantrips.chosen + cantrips.fromSecrets < cantrips.total) return false

  if (sc.type === 'known') {
    const needed = getSpellsKnownCount(casting.casterId, level) || sc.spellsAtLevel1
    const fromSecrets = secrets.spells.filter(id => !choices.spells.includes(id)).length
    if (needed > 0 && choices.spells.length + fromSecrets < needed) return false
  }

  // Cavaleiro/Trapaceiro Arcano: mais magias fora da escola do que as escolhas livres permitem.
  const school = getSchoolRestrictionStatus(sc, level, choices.spells)
  if (school && school.freeUsed > school.freeSlots) return false

  if (sc.type === 'hybrid') {
    const needed = getWizardSpellbookSize(level)
    if (choices.spells.length < needed) return false
  }

  // Conjuradores preparados: o piso de 1 magia vale com qualquer atributo (o "mínimo de uma magia").
  // O número do livro (mod. + nível) sai dos atributos finais, que esta função não recebe: quem o
  // cobra é getPreparedSpellShortfalls, na etapa (draftValidation) e na pendência.
  if (sc.type === 'prepared') {
    if (choices.spells.length < 1) return false
  }

  return true
}

export const SCHOOL_COLORS: Record<string, string> = {
  abjuração:   '#2e86c1',
  adivinhação: '#8e44ad',
  conjuração:  '#1e8449',
  encantamento:'#c0392b',
  evocação:    '#d35400',
  ilusão:      '#7d3c98',
  necromancia: '#2c3e50',
  transmutação:'#b7770d',
}

export const SCHOOL_EMOJI: Record<string, string> = {
  abjuração:   '🛡️',
  adivinhação: '🔮',
  conjuração:  '🌀',
  encantamento:'💫',
  evocação:    '✨',
  ilusão:      '👁️',
  necromancia: '💀',
  transmutação:'⚗️',
}
