import type { CharacterDraft, FeatSelections } from '@rpg/rules/systems/dnd5e/types/character'
import type { DamageTypeId } from '@rpg/rules/systems/dnd5e/types/damage'
import type { Feat } from '@rpg/rules/systems/dnd5e/types/feat'
import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import { ABILITY_LABELS } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getRepeatedFeatRule } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { toggleChoice } from '@rpg/rules/systems/dnd5e/utils/choiceToggle'
import { getDamageType } from '@rpg/rules/systems/dnd5e/utils/damageTypes'
import { ALL_WEAPONS } from '@rpg/rules/systems/dnd5e/utils/equipmentUtils'
import { getAllFeats, getFeatDamageType } from '@rpg/rules/systems/dnd5e/utils/featUtils'
import { getManeuverOptions } from '@rpg/rules/systems/dnd5e/utils/maneuverUtils'
import { getExcludedWeaponsForFeat } from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'
import { stripInlineBold } from '@rpg/rules/systems/dnd5e/utils/ruleText'
import { getFeatChoiceSlots, getRepeatedFeatManeuvers, type FeatChoiceSlot } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import type { ChoiceCounter } from '../../../../../../core/ui/choice/choiceCounter'
import type { StepOption } from '../../../../../../core/ui/creator/stepOption'

const abilityName = (ability: AbilityScore) => ABILITY_LABELS[ability].long

/** As pílulas de atributo de um espaço: o +2, o +1 em dois ou o +1 do meio-talento. */
export interface AbilityPicksView {
  kind: 'radio' | 'checkbox'
  /** O nome do grupo para o leitor de tela: o título à vista é o da seção. */
  label: string
  /** A frase embaixo do seletor: o que o toque faz, com o teto. */
  description: string
  counter: ChoiceCounter
  /** Na de caixa, o motivo das livres com a escolha cheia. */
  limitReason?: string
  items: { value: AbilityScore; name: string; checked: boolean; disabled: boolean; reason?: string }[]
}

/** Uma escolha que o talento abre nesta etapa: as armas, as manobras, o tipo de dano. */
export interface FeatSubChoiceView {
  key: 'weapons' | 'maneuvers' | 'damageType'
  title: string
  kind: 'radio' | 'checkbox'
  layout: 'list' | 'picks'
  counter: ChoiceCounter
  needsChange: boolean
  description?: string
  limitReason?: string
  options: StepOption[]
  /** O que o toque grava nas escolhas do talento; `null` quando não muda nada. */
  patch: (value: string) => Partial<FeatSelections> | null
}

/** O talento marcado, no lugar da lista ("escolheu, vê só o escolhido"). */
export interface ChosenFeatView {
  id: string
  name: string
  /** "Pré-requisito: Força 13 ou maior." O app não o confere: é texto do livro. */
  prerequisite: string | null
  /** O texto do talento, com os marcadores ("- "), para o `RuleText`. */
  text: string
  /** O +1 que o talento dá num atributo só, em texto ("+1 em Carisma."): o fixo não tem marcador. */
  fixedIncrease: string | null
  /** O +1 à escolha entre mais de um atributo. */
  increase: AbilityPicksView | null
  /** O que o talento abre nesta etapa. */
  choices: FeatSubChoiceView[]
  /** O que o talento abre em outra etapa ("As 3 perícias ou ferramentas ficam em Perícias e idiomas."). */
  elsewhere: string | null
}

/** Quem já tem um talento na ficha, para o bloqueio na lista e o aviso do repetido. */
export interface FeatHolder {
  featId: string
  /** "no talento da raça", "no Incremento do 4º nível", "no Incremento do 4º nível de Guerreiro". */
  where: string
}

/** O texto do talento numa linha só, sem o negrito: o que a lista mostra, cortado, e o que a busca procura. */
export function flattenRuleText(text: string): string {
  return text
    .split('\n')
    .filter(line => line.trim() !== '' && !line.startsWith('## '))
    .map(line => stripInlineBold(line.startsWith('- ') ? `• ${line.slice(2)}` : line))
    .join(' ')
}

/** O +1 do meio-talento, para a lista: "+1 em Força ou Destreza", "+1 em um atributo à sua escolha". */
export function describeIncrease(feat: Feat): string | null {
  const options = feat.abilityIncrease ?? []
  if (options.length === 0) return null
  if (options.length === 6) return '+1 em um atributo à sua escolha'
  return `+1 em ${joinPt(options.map(abilityName), 'ou')}`
}

/** A nota da opção da lista: o +1 e o pré-requisito, que o app não confere. */
function featNote(feat: Feat): string | undefined {
  const parts = [describeIncrease(feat), feat.prerequisite ? `Pré-requisito: ${feat.prerequisite}` : null].filter(Boolean)
  return parts.length > 0 ? `${parts.join('. ')}.` : undefined
}

/**
 * Os talentos do livro (p. 165-171) para um espaço: o marcado, e os que outro espaço já tem, bloqueados
 * com o motivo (p. 167: só uma vez, salvo o que o talento diz; a ficha guarda cada um uma vez só).
 */
export function getFeatOptions(chosen: string | null, others: readonly FeatHolder[]): StepOption[] {
  return getAllFeats().map(feat => {
    const checked = feat.id === chosen
    const holder = others.find(other => other.featId === feat.id)
    return {
      value: feat.id,
      name: feat.name,
      line: flattenRuleText(feat.description),
      note: featNote(feat),
      checked,
      disabled: !checked && !!holder,
      reason: holder && !checked ? `Já está na ficha, ${holder.where}: ${getRepeatedFeatRule(feat.id)}.` : undefined,
    }
  })
}

/**
 * O +1 do meio-talento: as pílulas, com o teto de 20 (o talento diz "até o máximo de 20") quando o +1
 * é de um incremento. `room` é quanto cada atributo ainda sobe sem passar do teto, fora este espaço;
 * `null`, sem teto (o +1 do talento da raça entra no bônus da raça).
 */
export function getIncreasePicks(feat: Feat, chosen: AbilityScore | undefined, room: Record<AbilityScore, number> | null): AbilityPicksView | null {
  const options = feat.abilityIncrease ?? []
  if (options.length === 0) return null
  const items = options.map(ability => {
    const checked = ability === chosen
    const over = room !== null && room[ability] < 1
    return {
      value: ability,
      name: abilityName(ability),
      checked,
      disabled: over && !checked,
      reason: over ? (checked ? 'Com o +1 passa de 20, o máximo: troque o atributo ou o talento.' : 'Com +1 passaria de 20, o máximo do talento.') : undefined,
    }
  })
  return {
    kind: 'radio',
    label: `Atributo que ganha +1 do talento ${feat.name}`,
    description: 'O talento soma +1 num destes atributos.',
    counter: { chosen: items.some(item => item.checked) ? 1 : 0, total: 1 },
    items,
  }
}

const MANEUVER_TAKEN = 'Você já a conhece pelo Mestre de Batalha: troque por outra.'

/** As armas do Mestre de Armas: as que você já sabe usar ficam apagadas, com o motivo. */
function weaponChoice(draft: CharacterDraft, slot: FeatChoiceSlot, count: number): FeatSubChoiceView {
  const selected = slot.selections.weapons ?? []
  const known = new Set(getExcludedWeaponsForFeat(draft, slot.feat.id))
  return {
    key: 'weapons',
    title: 'Armas',
    kind: 'checkbox',
    layout: 'picks',
    counter: { chosen: selected.length, total: count },
    needsChange: false,
    limitReason: `Já são ${count}: desmarque uma para trocar.`,
    options: ALL_WEAPONS.map(weapon => {
      const checked = selected.includes(weapon.id)
      const taken = known.has(weapon.id) && !checked
      return { value: weapon.id, name: weapon.name, checked, disabled: taken, reason: taken ? 'Apagadas: você já tem proficiência com elas.' : undefined }
    }),
    patch: value => {
      const next = toggleChoice(selected, value, count)
      return next ? { weapons: next } : null
    },
  }
}

/**
 * As manobras do Adepto Marcial (p. 167), da lista do Mestre de Batalha. As que o arquétipo já
 * ensinou não aparecem; a marcada que ele passou a ensinar fica, com o aviso, até a troca.
 */
function maneuverChoice(slot: FeatChoiceSlot, count: number): FeatSubChoiceView {
  const selected = slot.selections.maneuvers ?? []
  const repeated = getRepeatedFeatManeuvers(slot)
  return {
    key: 'maneuvers',
    title: 'Manobras',
    kind: 'checkbox',
    layout: 'list',
    counter: { chosen: selected.length, total: count },
    needsChange: repeated.length > 0,
    description:
      slot.takenManeuvers.length > 0
        ? 'Da lista do Mestre de Batalha. As que você já conhece pelo arquétipo não aparecem.'
        : 'Da lista do Mestre de Batalha.',
    limitReason: `Já são ${count}: desmarque uma para trocar.`,
    options: getManeuverOptions()
      .filter(option => !slot.takenManeuvers.includes(option.id) || selected.includes(option.id))
      .map(option => ({
        value: option.id,
        name: option.name,
        line: option.description,
        checked: selected.includes(option.id),
        reason: repeated.includes(option.id) ? MANEUVER_TAKEN : undefined,
      })),
    patch: value => {
      const next = toggleChoice(selected, value, count)
      return next ? { maneuvers: next } : null
    },
  }
}

/** O tipo de dano do Adepto Elemental (p. 167): um, entre os que o talento oferece. */
function damageTypeChoice(slot: FeatChoiceSlot, from: readonly DamageTypeId[]): FeatSubChoiceView {
  const picked = getFeatDamageType(slot.feat, slot.selections)
  return {
    key: 'damageType',
    title: 'Tipo de dano',
    kind: 'radio',
    layout: 'picks',
    counter: { chosen: picked ? 1 : 0, total: 1 },
    needsChange: false,
    options: from.map(id => ({ value: id, name: getDamageType(id).name, checked: id === picked })),
    patch: value => (value === picked ? null : { damageType: from.find(id => id === value) }),
  }
}

/** As escolhas que o talento abre nesta etapa (a etapa Atributos é a dona delas: creatorSteps). */
function getSubChoices(draft: CharacterDraft, slot: FeatChoiceSlot | undefined): FeatSubChoiceView[] {
  if (!slot) return []
  const { choices } = slot
  return [
    choices.weaponChoice ? weaponChoice(draft, slot, choices.weaponChoice.count) : null,
    choices.maneuverChoice ? maneuverChoice(slot, choices.maneuverChoice.count) : null,
    choices.damageTypeChoice ? damageTypeChoice(slot, choices.damageTypeChoice.from) : null,
  ].filter((choice): choice is FeatSubChoiceView => choice !== null)
}

/** O que o talento abre em outra etapa, numa frase. */
function describeElsewhere(feat: Feat): string | null {
  const choices = feat.effects?.choices
  if (!choices) return null
  const parts: string[] = []
  if (choices.skillOrToolChoice) {
    const n = choices.skillOrToolChoice.count
    parts.push(`${n === 1 ? 'a perícia ou ferramenta' : `as ${n} perícias ou ferramentas`} em Perícias e idiomas`)
  }
  if (choices.languageChoice) {
    const n = choices.languageChoice.count
    parts.push(`${n === 1 ? 'o idioma' : `os ${n} idiomas`} em Perícias e idiomas`)
  }
  if (choices.spellChoice) parts.push('a classe e as magias em Magias')
  return parts.length > 0 ? `O talento pede ${joinPt(parts)}.` : null
}

/** O talento marcado, com o +1 e as escolhas que ele abre. `room`: ver `getIncreasePicks`. */
export function getChosenFeat(
  draft: CharacterDraft,
  feat: Feat,
  chosenIncrease: AbilityScore | undefined,
  room: Record<AbilityScore, number> | null,
): ChosenFeatView {
  const options = feat.abilityIncrease ?? []
  // O +1 de um atributo só é fixo, e a escolha do talento já o grava. O que falta (o arquivo de
  // antes) ou passa de 20 aparece como pílula, para ser marcado ou com o motivo.
  const fixed = options.length === 1 && chosenIncrease === options[0] && !(room !== null && room[options[0]] < 1)
  return {
    id: feat.id,
    name: feat.name,
    prerequisite: feat.prerequisite ? `Pré-requisito: ${feat.prerequisite}.` : null,
    text: feat.description,
    fixedIncrease: fixed ? `+1 em ${abilityName(options[0])}.` : null,
    increase: fixed ? null : getIncreasePicks(feat, chosenIncrease, room),
    choices: getSubChoices(draft, getFeatChoiceSlots(draft).find(slot => slot.feat.id === feat.id)),
    elsewhere: describeElsewhere(feat),
  }
}

/** O que o talento marcado pede nesta etapa, somado: o talento, o +1 e as escolhas dele. */
export function countFeatPicks(chosen: ChosenFeatView | null): ChoiceCounter {
  if (!chosen) return { chosen: 0, total: 1 }
  const parts = [chosen.increase?.counter, ...chosen.choices.map(choice => choice.counter)].filter((c): c is ChoiceCounter => !!c)
  return {
    chosen: 1 + parts.reduce((sum, c) => sum + Math.min(c.chosen, c.total), 0),
    total: 1 + parts.reduce((sum, c) => sum + c.total, 0),
  }
}
