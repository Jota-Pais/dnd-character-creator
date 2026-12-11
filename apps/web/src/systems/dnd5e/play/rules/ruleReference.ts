import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import type { Spell } from '@rpg/rules/systems/dnd5e/types/spell'
import { formatSpellDuration } from '../../presentation/spellDuration'
import { spellFavoriteId } from '@rpg/rules/systems/dnd5e/utils/favorites'
import { getSheetInventory } from '@rpg/rules/systems/dnd5e/utils/inventoryPlay'
import { ABILITY_LABELS, formatMeters } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getCharacterFeats, getSheetClassFeatures } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { allClassEntries } from '@rpg/rules/systems/dnd5e/utils/multiclassUtils'
import { getProgressionChoiceBlocks } from '@rpg/rules/systems/dnd5e/utils/progressionOptions'
import {
  describeDarkvision, describeInnateSpellUsage, getEffectiveDarkvision,
  getEffectiveTraitsWithChoices, getRace, getSubrace,
} from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { formatCastingRestriction, getCastingRestrictions, getSheetFightingStyles } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { getKnownSpells, getOtherSpellcastings, subclassSpellcastingKey } from '@rpg/rules/systems/dnd5e/utils/sheetModel'
import { NO_SESSION, type SheetSession } from '@rpg/rules/systems/dnd5e/types/session'
import { FEAT_SPELL_USAGE } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { ordinal } from '../playFormat'
import { combatActionsSection, conditionsSection, flatSection, restSection } from './generalRules'
import { itemsSection } from './itemRules'
import { ruleExcerpt } from './ruleExcerpt'
import type { RuleBlock, RuleEntry, RuleFact, RuleGroup, RuleSection } from './ruleTypes'

const byName = (a: Spell, b: Spell) => a.name.localeCompare(b.name, 'pt-BR')

/** "Truque de evocação", "1º nível de evocação (ritual)". */
export function describeSpellKind(spell: Spell): string {
  const kind = spell.level === 0 ? `Truque de ${spell.school}` : `${ordinal(spell.level)} nível de ${spell.school}`
  return spell.ritual ? `${kind} (ritual)` : kind
}

/** A duração como a mesa lê: "Concentração, até 1 minuto", sem repetir a que a duração já traz. */
export function describeSpellDuration(spell: Spell): string {
  return formatSpellDuration(spell)
}

/** O que se lê antes de conjurar, no topo da folha da magia: o tempo, o alcance, os componentes e a duração. */
export function describeSpellRows(spell: Spell): RuleFact[] {
  return [
    { label: 'Tempo de conjuração', value: spell.castingTime },
    { label: 'Alcance', value: spell.range },
    { label: 'Componentes', value: spell.components },
    { label: 'Duração', value: describeSpellDuration(spell) },
  ]
}

/** A linha de baixo da magia: as marcas e a origem ("concentração · ritual · Pacto da Corrente"). */
function spellLine(spell: Spell, extra: string | null): string | null {
  const marks = [spell.concentration ? 'concentração' : null, spell.ritual ? 'ritual' : null, extra].filter(Boolean)
  return marks.length > 0 ? marks.join(' · ') : null
}

/**
 * A magia na lista: o tempo de conjuração ao lado do nome (sem a condição da reação, que a folha
 * diz) e, embaixo, as marcas e a origem. `metaExtra`: a origem da linha, quando difere da que a
 * folha mostra. A estrela é a da magia no grimório (`spellFavoriteId`, pela conjuração dela).
 */
function spellEntry(
  key: string, spell: Spell, source: string | null, notes: string[], casterKey: string | null, metaExtra = source, castLevel?: number,
): RuleEntry {
  return {
    key,
    name: spell.name,
    meta: spell.castingTime.split(',')[0],
    line: spellLine(spell, metaExtra),
    detail: { kind: 'spell', spell, source, notes, casterKey, ...(castLevel ? { castLevel } : {}) },
    ...(casterKey ? { favoriteId: spellFavoriteId(casterKey, spell.id) } : {}),
  }
}

/** A escolha feita numa característica, com o rótulo da Revisão e do PDF ("Escolha" sem ele). */
function choiceFacts(chosen: string | null | undefined, label: string | null | undefined): RuleFact[] {
  return chosen ? [{ label: label ?? 'Escolha', value: chosen }] : []
}

/** A linha de baixo de uma característica: a escolha feita nela ou, sem escolha, a primeira frase. */
function featureLine(facts: RuleFact[], text: string): string | null {
  return facts.length > 0 ? facts.map(f => `${f.label}: ${f.value}`).join(' · ') : ruleExcerpt(text)
}

/** Uma característica, um traço ou um talento: o texto, com a escolha feita nele. */
function textEntry(
  key: string, name: string, meta: string | null, kicker: string, text: string, facts: RuleFact[] = [],
): RuleEntry {
  return { key, name, meta, line: featureLine(facts, text), detail: { kind: 'text', kicker, text, facts } }
}

/** Agrupa por nível de magia, truques primeiro, alfabético dentro de cada nível. */
function groupByLevel(
  items: { spell: Spell; source: string | null; castLevel?: number }[], keyPrefix: string, notes: string[], casterKey: string | null,
): RuleGroup[] {
  const levels = [...new Set(items.map(i => i.spell.level))].sort((a, b) => a - b)
  return levels.map(level => ({
    title: level === 0 ? 'Truques' : `${ordinal(level)} nível`,
    entries: items
      .filter(i => i.spell.level === level)
      .sort((a, b) => byName(a.spell, b.spell))
      .map(i => spellEntry(`${keyPrefix}:${i.spell.id}`, i.spell, i.source, notes, casterKey, i.source, i.castLevel)),
  }))
}

/**
 * Magias: as que o personagem conhece por qualquer via (`getKnownSpells`, as mesmas da Revisão e
 * da ficha imprimível) — um bloco por classe conjuradora, com a origem das de slot de progressão
 * (o grupo da Revisão e do PDF: Segredos Mágicos, Truques do Livro das Sombras, Pacto da
 * Corrente…, nunca um rótulo fixo), um por talento que ensina magias, e depois um por conjuração de
 * fora da classe — a raça (o truque e as magias inatas, com o jeito de usar de
 * `describeInnateSpellUsage`) e o truque de cada subclasse —, os mesmos blocos do grimório, cada um
 * com a chave da conjuração no guia de rolagens. A restrição de conjuração (em fúria,
 * `getCastingRestrictions`) vale para toda magia, de qualquer fonte: sai sob o título da seção e na
 * folha de cada uma — com a fúria ligada na sessão, dizendo que está em vigor.
 */
function spellSection(draft: CharacterDraft, session: SheetSession): RuleSection | null {
  const known = getKnownSpells(draft)
  const isMc = allClassEntries(draft).length > 1
  const notes = getCastingRestrictions(draft, session).map(formatCastingRestriction)
  const blocks: RuleBlock[] = known.classes.map(({ caster, spells }) => {
    // Conjuração de subclasse (Cavaleiro/Trapaceiro Arcano) se identifica mesmo sem multiclasse.
    const showLabel = isMc || caster.casting.casterId !== caster.cls.id
    const items = spells.map(({ spell, group }) => ({ spell, source: group }))
    return { label: showLabel ? caster.casting.label : null, groups: groupByLevel(items, caster.cls.id, notes, `class:${caster.cls.id}`) }
  })

  // Talento que ensina magias (Iniciado em Magia, p. 170): um bloco por talento, como na Revisão e
  // no PDF. A magia de 1º nível sai sob o título com o uso (`spellsTitle`), e a folha dela o repete:
  // é lá que a mesa lê antes de conjurar.
  for (const feat of known.feats) {
    const groups: RuleGroup[] = []
    const entries = (spells: Spell[], source: string) =>
      [...spells].sort(byName).map(s => spellEntry(`feat:${feat.featId}:${s.id}`, s, source, notes, `feat:${feat.featId}`, null))
    if (feat.cantrips.length > 0) groups.push({ title: 'Truques', entries: entries(feat.cantrips, feat.label) })
    if (feat.spells.length > 0) {
      groups.push({ title: feat.spellsTitle, entries: entries(feat.spells, `${feat.label} · ${FEAT_SPELL_USAGE}`) })
    }
    blocks.push({ label: feat.label, groups })
  }

  // De fora da classe e do talento, um bloco por conjuração, como no grimório (`getOtherSpellcastings`,
  // decisão de 2026-10-31): a raça (o truque e as inatas, com o jeito de usar) e o truque de cada
  // subclasse, com a chave da conjuração, de onde a receita tira a CD e o ataque.
  for (const other of getOtherSpellcastings(draft)) {
    const items: { spell: Spell; source: string | null; castLevel?: number }[] = other.kind === 'race'
      ? [
        ...(known.raceCantrip ? [{ spell: known.raceCantrip, source: 'da raça' }] : []),
        ...known.innate.map(({ spell, innate }) => ({
          spell,
          source: `${describeInnateSpellUsage(innate, spell.level).text} · ${ABILITY_LABELS[innate.ability].short}`,
          ...(innate.castLevel ? { castLevel: innate.castLevel } : {}),
        })),
      ]
      : known.subclassCantrips
        .filter(s => subclassSpellcastingKey(s.subclassId) === other.key)
        .map(({ spell, subclassName }) => ({ spell, source: `de ${subclassName}` }))
    blocks.push({ label: other.label, groups: groupByLevel(items, other.key, notes, other.key) })
  }

  const filled = blocks.filter(b => b.groups.length > 0)
  return filled.length > 0 ? { id: 'spells', title: 'Magias', notes, blocks: nameRepeatedStars(filled) } : null
}

/**
 * A mesma magia em duas conjurações (o Escudo Arcano do mago e o do Iniciado em Magia) tem uma
 * estrela em cada bloco, cada uma com o seu favorito: a do bloco com rótulo leva o rótulo no nome,
 * como o "Conjurar" do grimório (`castButtonLabel`), para as duas não se chamarem igual.
 */
function nameRepeatedStars(blocks: RuleBlock[]): RuleBlock[] {
  const count = new Map<string, number>()
  for (const entry of blocks.flatMap(b => b.groups.flatMap(g => g.entries))) count.set(entry.name, (count.get(entry.name) ?? 0) + 1)
  return blocks.map(block => ({
    ...block,
    groups: block.groups.map(group => ({
      ...group,
      entries: group.entries.map(entry => (block.label && entry.favoriteId && (count.get(entry.name) ?? 0) > 1
        ? { ...entry, favoriteName: `${entry.name} — ${block.label}` }
        : entry)),
    })),
  }))
}

/**
 * Características de classe: por classe da multiclasse, as de `getSheetClassFeatures` (classe,
 * subclasse e Incrementos, no nível que tem nela), o Estilo de Luta e as Escolhas de Progressão
 * (`getProgressionChoiceBlocks`, sem os Segredos Mágicos, que estão nas magias).
 */
function classSection(draft: CharacterDraft): RuleSection | null {
  const entries = allClassEntries(draft)
  const isMc = entries.length > 1
  const styles = getSheetFightingStyles(draft)
  const progression = getProgressionChoiceBlocks(entries)
  const blocks: RuleBlock[] = entries.flatMap(entry => {
    const cls = getClass(entry.classId)
    if (!cls) return []
    const groups: RuleGroup[] = []
    const features = getSheetClassFeatures(entry)
    if (features.length > 0) {
      groups.push({
        title: null,
        entries: features.map((f, i) => textEntry(
          `${entry.classId}:feature:${i}`, f.name, `${ordinal(f.level)} nível`, `${cls.name} · ${ordinal(f.level)} nível`,
          f.description, choiceFacts(f.chosen, f.chosenLabel),
        )),
      })
    }
    const style = styles.find(s => s.classId === entry.classId)?.style
    if (style) {
      groups.push({
        title: 'Estilo de Luta',
        entries: [textEntry(`${entry.classId}:style`, style.name, null, `${cls.name} · Estilo de Luta`, style.description)],
      })
    }
    for (const { slot, picks } of progression.find(b => b.entry.classId === entry.classId)?.slots ?? []) {
      groups.push({
        // Slot cumulativo se repete por nível (Invocações do 2º e do 5º): o nível distingue, como na Revisão.
        title: slot.cumulative ? `${slot.label} (${ordinal(slot.level)} nível)` : slot.label,
        entries: picks.map(p => textEntry(`${entry.classId}:${slot.id}:${p.id}`, p.name, null, `${cls.name} · ${slot.label}`, p.text)),
      })
    }
    return groups.length > 0 ? [{ label: isMc ? `${cls.name} ${ordinal(entry.level)}` : null, groups }] : []
  })
  return blocks.length > 0 ? { id: 'class', title: 'Características de classe', blocks } : null
}

/**
 * Traços da raça e da sub-raça, com a escolha feita em cada um (`getEffectiveTraitsWithChoices`).
 * A Visão no Escuro vem antes, como no livro: os dados guardam só o alcance (`getEffectiveDarkvision`,
 * o mesmo da Revisão e da ficha imprimível), fora de `traits`.
 */
function raceSection(draft: CharacterDraft): RuleSection | null {
  const race = draft.race ? getRace(draft.race) : undefined
  if (!race) return null
  const subrace = draft.subrace ? getSubrace(race, draft.subrace) : undefined
  const kicker = `Traço · ${subrace?.name ?? race.name}`
  const darkvision = getEffectiveDarkvision(race, subrace ?? null)
  const entries: RuleEntry[] = [
    ...(darkvision > 0
      ? [textEntry('race:darkvision', 'Visão no Escuro', formatMeters(darkvision), kicker, describeDarkvision(darkvision))]
      : []),
    ...getEffectiveTraitsWithChoices(race, subrace ?? null, draft.raceChoices).map(({ trait, chosen }, i) =>
      textEntry(`race:${i}:${trait.name}`, trait.name, null, kicker, trait.description, choiceFacts(chosen, null))),
  ]
  return entries.length > 0 ? flatSection('race', 'Traços raciais', entries) : null
}

/**
 * Talentos (`getCharacterFeats`: o racial do Humano Variante e os dos Incrementos), com a origem e a
 * escolha que o talento mostra (o tipo de dano do Adepto Elemental), como na Revisão e no PDF.
 */
function featSection(draft: CharacterDraft): RuleSection | null {
  const feats = getCharacterFeats(draft)
  if (feats.length === 0) return null
  return flatSection('feats', 'Talentos', feats.map(({ feat, origin, chosen, chosenLabel }) =>
    textEntry(`feat:${feat.id}`, feat.name, origin, `Talento · ${origin}`, feat.description, choiceFacts(chosen, chosenLabel))))
}

/**
 * A aba "Regras", só para leitura e por tipo, como no protótipo: primeiro o que o personagem sabe
 * fazer, montado das mesmas funções que a Revisão e a ficha imprimível usam — as magias, as
 * características de classe, os traços raciais, os talentos e os itens que ele carrega —, e depois
 * as regras de todo personagem: as ações em combate, as condições e o descanso. Nenhuma lista é
 * agregada aqui, e seção vazia fica de fora.
 *
 * A sessão (os efeitos ligados) só muda a restrição de conjuração das magias: em vigor ou não.
 * `itemIds`: os itens que o personagem carrega agora, na ordem da bolsa (a aba passa os da bolsa do
 * jogo); sem ele, os do inventário da ficha (`getSheetInventory`).
 */
export function getRuleReference(
  draft: CharacterDraft,
  session: SheetSession = NO_SESSION,
  itemIds: readonly string[] = getSheetInventory(draft).map(item => item.id),
): RuleSection[] {
  return [
    spellSection(draft, session),
    classSection(draft),
    raceSection(draft),
    featSection(draft),
    itemsSection(draft, itemIds),
    combatActionsSection(draft),
    conditionsSection(),
    restSection(),
  ].filter((s): s is RuleSection => s !== null)
}
