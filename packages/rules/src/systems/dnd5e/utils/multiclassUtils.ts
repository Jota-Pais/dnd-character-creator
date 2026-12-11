import type { AbilityScore } from '../types/race'
import type { GameClass, CasterProgression } from '../types/class'
import type { CharacterDraft, ClassEntry, AsiChoice } from '../types/character'
import { getClass, getSubclass, getAverageHpPerLevel, getHpAtLevel1 } from './classUtils'
import { ABILITY_LABELS } from './abilityScoreUtils'
import { getSubclassDetails } from './progressionOptions'
import { getAsiSlotCount } from './asiLevels'

/** Mínimo de atributo para qualquer pré-requisito de multiclasse (PHB pág. 166 — sempre 13). */
export const MULTICLASS_MIN_SCORE = 13

/** "FOR 13 ou DES 13", "DES 13 e SAB 13", "INT 13" — o pré-requisito de multiclasse, legível. */
export function describeMulticlassPrereq(cls: GameClass): string {
  const { mode, abilities } = cls.multiclassPrereq
  const sep = mode === 'any' ? ' ou ' : ' e '
  return abilities.map(a => `${ABILITY_LABELS[a].short} ${MULTICLASS_MIN_SCORE}`).join(sep)
}

/** Atende ao pré-requisito de atributo para ter níveis nesta classe? (usa atributos FINAIS) */
export function meetsMulticlassPrereq(
  cls: GameClass,
  finalScores: Partial<Record<AbilityScore, number>>,
): boolean {
  const { mode, abilities } = cls.multiclassPrereq
  const ok = (ab: AbilityScore) => (finalScores[ab] ?? 0) >= MULTICLASS_MIN_SCORE
  return mode === 'any' ? abilities.some(ok) : abilities.every(ok)
}

/**
 * Atributos que impedem o pré-requisito (para mensagem de UI). Vazio quando cumpre.
 * 'any' não cumprido → devolve todos (qualquer um resolveria); 'all' → só os abaixo de 13.
 */
export function getUnmetPrereqAbilities(
  cls: GameClass,
  finalScores: Partial<Record<AbilityScore, number>>,
): AbilityScore[] {
  if (meetsMulticlassPrereq(cls, finalScores)) return []
  const { mode, abilities } = cls.multiclassPrereq
  if (mode === 'any') return abilities
  return abilities.filter(ab => (finalScores[ab] ?? 0) < MULTICLASS_MIN_SCORE)
}

/**
 * Progressão de conjuração efetiva (classe + subclasse) para o nível de conjurador combinado.
 * Guerreiro e Ladino são 'none' na classe, mas 'third' via Cavaleiro Arcano / Trapaceiro Arcano.
 */
export function getCasterProgression(
  cls: GameClass,
  subclassId: string | null | undefined,
): CasterProgression {
  if (cls.casterProgression !== 'none') return cls.casterProgression
  if (subclassId) {
    const sub = cls.subclasses.find(s => s.id === subclassId)
    if (sub?.casterProgression) return sub.casterProgression
  }
  return 'none'
}

// ── Agregação de classes (primária + adicionais) ────────────────────────────────

/** Há mais de uma classe? É o que define, mecanicamente, "é multiclasse". */
export function isMulticlassed(draft: CharacterDraft): boolean {
  return draft.additionalClasses.length > 0
}

/** Nível da classe primária = nível total (orçamento) − soma dos níveis das adicionais (mín. 1). */
export function getPrimaryLevel(draft: CharacterDraft): number {
  const additional = draft.additionalClasses.reduce((sum, c) => sum + c.level, 0)
  return Math.max(1, draft.level - additional)
}

/**
 * Todas as classes como uma lista uniforme: a primária (campos de topo do draft, com o nível
 * derivado) seguida das adicionais. Lista vazia se nenhuma classe foi escolhida. É a base para
 * iterar features/magias/PV de forma simétrica na Revisão e na ficha.
 */
export function allClassEntries(draft: CharacterDraft): ClassEntry[] {
  if (!draft.class) return []
  return [
    {
      classId: draft.class,
      level: getPrimaryLevel(draft),
      classChoices: draft.classChoices,
      spellChoices: draft.spellChoices,
      asiChoices: draft.asiChoices,
      hpRolls: draft.hpRolls,
    },
    ...draft.additionalClasses,
  ]
}

/**
 * PV total pela média. A 1ª classe (primária) recebe o dado máximo no 1º nível; todo nível
 * seguinte, de qualquer classe, usa a média do dado dela. CON soma por nível de personagem.
 * Para classe única equivale a getAverageHpAtLevel.
 */
export function getTotalHpAverage(draft: CharacterDraft, conModifier: number): number {
  let total = 0
  allClassEntries(draft).forEach((entry, i) => {
    const cls = getClass(entry.classId)
    if (!cls) return
    const avgGain = getAverageHpPerLevel(cls) + conModifier
    if (i === 0) {
      total += getHpAtLevel1(cls, conModifier) + Math.max(0, entry.level - 1) * avgGain
    } else {
      total += entry.level * avgGain
    }
  })
  return total
}

/**
 * PV total pelas rolagens. hpRolls é por classe: na primária cobre os níveis 2..L; nas adicionais
 * cobre os níveis 1..L (nenhum nível de classe adicional usa o dado máximo). Rolagem ausente cai
 * na média do dado daquela classe. Para classe única equivale a getRolledHpAtLevel.
 */
export function getTotalHpRolled(draft: CharacterDraft, conModifier: number): number {
  let total = 0
  allClassEntries(draft).forEach((entry, i) => {
    const cls = getClass(entry.classId)
    if (!cls) return
    const avgGain = getAverageHpPerLevel(cls)
    const startLevel = i === 0 ? 2 : 1
    if (i === 0) total += getHpAtLevel1(cls, conModifier)
    for (let lvl = startLevel; lvl <= entry.level; lvl++) {
      const roll = entry.hpRolls[lvl - startLevel]
      total += (roll !== undefined ? roll : avgGain) + conModifier
    }
  })
  return total
}

/** Poço de Dados de Vida agrupado por tipo de dado, do maior pro menor (ex.: 3d10 + 2d6). */
export function getHitDicePool(draft: CharacterDraft): { die: number; count: number }[] {
  const byDie = new Map<number, number>()
  for (const entry of allClassEntries(draft)) {
    const cls = getClass(entry.classId)
    if (!cls) continue
    byDie.set(cls.hitDie, (byDie.get(cls.hitDie) ?? 0) + entry.level)
  }
  return [...byDie.entries()].sort((a, b) => b[0] - a[0]).map(([die, count]) => ({ die, count }))
}

/**
 * Rótulo de classe e nível do cabeçalho de identidade, o mesmo na Revisão e na ficha imprimível.
 * Classe única: "Bardo 4º (Colégio do Conhecimento)" — o nível já está no rótulo, sem repetir.
 * Multiclasse: "Mago 3º / Guerreiro 2º (Mestre de Batalha) — nível 5" (o total vem no fim).
 * A escolha que qualifica a subclasse vem junto: "Feiticeiro 6º (Linhagem Dracônica, ancestral
 * Vermelho)" (getSubclassDetails).
 * null quando nenhuma classe foi escolhida (cada tela decide o que mostrar no lugar).
 */
export function formatClassLevelLabel(draft: CharacterDraft): string | null {
  const entries = allClassEntries(draft)
  if (entries.length === 0) return null
  const label = entries.map(e => {
    const cls = getClass(e.classId)
    const sub = cls && e.classChoices.subclass ? getSubclass(cls, e.classChoices.subclass) : undefined
    const subLabel = sub ? [sub.name, ...getSubclassDetails(e)].join(', ') : ''
    return `${cls?.name ?? e.classId} ${e.level}º${subLabel ? ` (${subLabel})` : ''}`
  }).join(' / ')
  return entries.length > 1 ? `${label} — nível ${draft.level}` : label
}

/**
 * As escolhas de ASI/talento que valem na ficha: as dos espaços que o nível alcançou, em cada
 * classe (a primária e as adicionais, cada uma no nível que tem NELA). A escolha de um espaço
 * adiante — ficha importada, ou o nível da classe inicial que baixou ao entrar uma classe adicional
 * — fica no draft, mas não conta: nem o atributo, nem o talento (os atributos finais, os talentos
 * possuídos, a resistência do Resiliente).
 */
export function getReachedAsiChoices(draft: CharacterDraft): AsiChoice[] {
  return allClassEntries(draft).flatMap(entry =>
    (entry.asiChoices ?? []).slice(0, getAsiSlotCount(entry.classId, entry.level)),
  )
}

/**
 * Nível de conjurador combinado (PHB pág. 166-167): soma níveis inteiros de conjuradores plenos,
 * metade (⌊÷2⌋) dos meio-conjuradores e um terço (⌊÷3⌋) dos de subclasse (Cavaleiro Arcano /
 * Trapaceiro Arcano). Bruxo (Pacto) e não-conjuradores não entram. Indexa a tabela de slots plena.
 */
export function getCombinedCasterLevel(draft: CharacterDraft): number {
  let total = 0
  for (const entry of allClassEntries(draft)) {
    const cls = getClass(entry.classId)
    if (!cls) continue
    const prog = getCasterProgression(cls, entry.classChoices.subclass)
    if (prog === 'full') total += entry.level
    else if (prog === 'half') total += Math.floor(entry.level / 2)
    else if (prog === 'third') total += Math.floor(entry.level / 3)
  }
  return total
}

/** Níveis já alocados às classes adicionais (o resto do orçamento fica com a primária). */
export function getAdditionalLevelsUsed(draft: CharacterDraft): number {
  return draft.additionalClasses.reduce((sum, c) => sum + c.level, 0)
}

/** Ainda cabe outra classe? A primária precisa manter ao menos 1 nível. */
export function canAddAnotherClass(draft: CharacterDraft): boolean {
  return getAdditionalLevelsUsed(draft) < draft.level - 1
}

/**
 * Todas as classes cumprem seus pré-requisitos de multiclasse (PHB pág. 166)? Só se aplica quando
 * há multiclasse — classe única não tem pré-requisito. Usa os atributos FINAIS (o chamador passa
 * getFinalAbilityScores; assim este módulo não depende de asiUtils, evitando ciclo de import).
 */
export function meetsAllMulticlassPrereqs(
  draft: CharacterDraft,
  finalScores: Partial<Record<AbilityScore, number>>,
): boolean {
  if (!isMulticlassed(draft)) return true
  for (const entry of allClassEntries(draft)) {
    const cls = getClass(entry.classId)
    if (!cls || !meetsMulticlassPrereq(cls, finalScores)) return false
  }
  return true
}
