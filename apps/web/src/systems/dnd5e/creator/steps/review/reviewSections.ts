import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { ABILITY_LABELS, ALL_ABILITY_SCORES } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getCharacterFeats, getFinalAbilityScores } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { SKILLS, getBackground, getToolName } from '@rpg/rules/systems/dnd5e/utils/backgroundUtils'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import type { CreatorStep } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { describeStartingMoneySource, formatCoins, getStartingMoney } from '@rpg/rules/systems/dnd5e/utils/equipmentUtils'
import { allClassEntries, formatClassLevelLabel } from '@rpg/rules/systems/dnd5e/utils/multiclassUtils'
import {
  EXOTIC_LANGUAGE_NOTE,
  describeUnproficientArmorRules,
  formatUnproficientTool,
  getAllGrantedSkills,
  getAllGrantedTools,
  getExpertiseSkills,
  getExpertiseTools,
  getLanguageLabels,
  getUnproficientArmor,
  getUnproficientTools,
} from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'
import { getProgressionChoiceBlocks } from '@rpg/rules/systems/dnd5e/utils/progressionOptions'
import { getRace, getSubrace } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { getSheetFightingStyles } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { getKnownSpells, getStartingInventory, type InventorySource } from '@rpg/rules/systems/dnd5e/utils/sheetModel'
import { formatRepeatedSpell, getRepeatedSpells } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { countLabel, joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import { isText, stepAnswers, type StepAnswers } from '../../../../../core/ui/creator/reviewSectionView'
import { ABILITY_METHODS } from '../abilities/useAbilitiesStepView'

/** "Borin · nível 3"; sem o nome, só o nível, e a falta dele vai na linha do que falta. */
function nameAnswers(draft: CharacterDraft): StepAnswers {
  const name = draft.name.trim()
  return stepAnswers([name ? `${name} · nível ${draft.level}` : `Nível ${draft.level}`])
}

/**
 * A classe com o nível e a subclasse (a multiclasse, cada uma), o Estilo de Luta e as escolhas por
 * nível (manobras, invocações, metamagia), cada uma com a classe na multiclasse e o nível quando o
 * espaço se repete ("Invocações Místicas (5º nível)").
 */
function classAnswers(draft: CharacterDraft): StepAnswers {
  const label = formatClassLevelLabel(draft)
  if (!label) return stepAnswers([])
  const entries = allClassEntries(draft)
  const multi = entries.length > 1
  const className = (id: string) => getClass(id)?.name ?? id
  const styles = getSheetFightingStyles(draft).map(({ classId, style }) => `Estilo de Luta${multi ? ` (${className(classId)})` : ''}: ${style.name}`)
  const picks = getProgressionChoiceBlocks(entries).flatMap(({ entry, slots }) =>
    slots.map(({ slot, picks: chosen }) => {
      const where = [multi ? className(entry.classId) : null, slot.cumulative ? `${slot.level}º nível` : null].filter(isText)
      return `${slot.label}${where.length > 0 ? ` (${where.join(', ')})` : ''}: ${joinPt(chosen.map(pick => pick.name))}`
    }),
  )
  return stepAnswers([label, ...styles, ...picks], { moreLabel: 'Ver as escolhas da classe', notes: [] })
}

/** A sub-raça pelo nome dela quando ele já diz a raça ("Anão da Colina"), senão com a raça ("Halfling (Pés Leves)"). */
function raceAnswers(draft: CharacterDraft): StepAnswers {
  const race = draft.race ? getRace(draft.race) : undefined
  if (!race) return stepAnswers([])
  const subrace = draft.subrace ? getSubrace(race, draft.subrace) : undefined
  if (subrace) return stepAnswers([subrace.name.includes(race.name) ? subrace.name : `${race.name} (${subrace.name})`])
  return stepAnswers([race.baseOption?.name ?? race.name])
}

function backgroundAnswers(draft: CharacterDraft): StepAnswers {
  const background = draft.background ? getBackground(draft.background) : undefined
  return stepAnswers([background?.name ?? null])
}

/**
 * O método e os seis valores finais, os da coluna "Final" da etapa (com a raça e os aprimoramentos),
 * e os talentos. O atributo ainda sem valor fica com "—": o final dele sairia de um 10 que ninguém
 * escolheu.
 */
function abilitiesAnswers(draft: CharacterDraft): StepAnswers {
  const scores = draft.abilityScores
  const anySet = ALL_ABILITY_SCORES.some(ability => scores[ability] !== null)
  const final = getFinalAbilityScores(draft)
  const values = ALL_ABILITY_SCORES.map(ability => `${ABILITY_LABELS[ability].short} ${scores[ability] === null ? '—' : final[ability]}`).join(' · ')
  const method = ABILITY_METHODS.find(item => item.value === draft.abilityMethod)?.name
  const feats = getCharacterFeats(draft).map(({ feat, chosen }) => (chosen ? `${feat.name} (${chosen})` : feat.name))
  return stepAnswers(
    [
      anySet && (method ? `${method}. Finais: ${values}` : `Finais: ${values}`),
      feats.length > 0 && `${feats.length === 1 ? 'Talento' : 'Talentos'}: ${joinPt(feats)}`,
    ],
    { moreLabel: 'Ver os talentos', notes: [] },
  )
}

/** As perícias na ordem do livro, a Especialização, as ferramentas e os idiomas, de todas as fontes. */
function proficienciesAnswers(draft: CharacterDraft): StepAnswers {
  const skillNames = (ids: readonly string[]) => SKILLS.filter(skill => ids.includes(skill.id)).map(skill => skill.name)
  const skills = skillNames(getAllGrantedSkills(draft))
  const expertise = [...skillNames(getExpertiseSkills(draft)), ...getExpertiseTools(draft).map(getToolName)]
  const tools = getAllGrantedTools(draft).map(getToolName)
  const { labels: languages, hasExoticNote } = getLanguageLabels(draft)
  const counts = [
    skills.length > 0 && countLabel(skills.length, 'perícia', 'perícias'),
    tools.length > 0 && countLabel(tools.length, 'ferramenta', 'ferramentas'),
    languages.length > 0 && countLabel(languages.length, 'idioma', 'idiomas'),
  ].filter(isText)
  return stepAnswers(
    [
      skills.length > 0 && `Perícias: ${joinPt(skills)}`,
      expertise.length > 0 && `Especialização: ${joinPt(expertise)}`,
      tools.length > 0 && `Ferramentas: ${joinPt(tools)}`,
      languages.length > 0 && `Idiomas: ${joinPt(languages)}`,
    ],
    {
      brief: joinPt(counts),
      moreLabel: 'Ver as perícias, as ferramentas e os idiomas',
      notes: hasExoticNote ? [EXOTIC_LANGUAGE_NOTE] : [],
    },
  )
}

/** "3 truques e 6 magias", contando os truques à parte. */
function spellCount(levels: readonly number[]): string {
  const cantrips = levels.filter(level => level === 0).length
  const spells = levels.length - cantrips
  return joinPt([cantrips > 0 && countLabel(cantrips, 'truque', 'truques'), spells > 0 && countLabel(spells, 'magia', 'magias')].filter(isText))
}

/**
 * As magias escolhidas, por via: cada classe conjuradora (os truques, as magias e as de slot de
 * progressão, como os Segredos Mágicos, no grupo delas), os talentos, o truque da raça e o da
 * subclasse. As magias inatas da raça não são escolha, e ficam de fora.
 */
function spellsAnswers(draft: CharacterDraft): StepAnswers {
  const known = getKnownSpells(draft)
  const lines: string[] = []
  const counts: string[] = []
  for (const { caster, spells } of known.classes) {
    const label = caster.casting.label
    const own = spells.filter(item => item.group === null).map(item => item.spell)
    const names = (level: 'cantrips' | 'spells') => own.filter(spell => (level === 'cantrips') === (spell.level === 0)).map(spell => spell.name)
    if (names('cantrips').length > 0) lines.push(`Truques de ${label}: ${joinPt(names('cantrips'))}`)
    if (names('spells').length > 0) lines.push(`Magias de ${label}: ${joinPt(names('spells'))}`)
    const groups = [...new Set(spells.flatMap(item => (item.group ? [item.group] : [])))]
    for (const group of groups) {
      lines.push(`${group} (${label}): ${joinPt(spells.filter(item => item.group === group).map(item => item.spell.name))}`)
    }
    if (spells.length > 0) counts.push(`${label}: ${spellCount(spells.map(item => item.spell.level))}`)
  }
  for (const block of known.feats) {
    const spells = [...block.cantrips, ...block.spells]
    if (spells.length === 0) continue
    lines.push(`${block.label}: ${joinPt(spells.map(spell => spell.name))}`)
    counts.push(`${block.label}: ${spellCount(spells.map(spell => spell.level))}`)
  }
  const race = draft.race ? getRace(draft.race) : undefined
  const subrace = race && draft.subrace ? getSubrace(race, draft.subrace) : undefined
  const raceName = subrace?.name ?? race?.name
  if (known.raceCantrip && raceName) {
    lines.push(`Truque de ${raceName}: ${known.raceCantrip.name}`)
    counts.push(`${raceName}: 1 truque`)
  }
  for (const cantrip of known.subclassCantrips) {
    lines.push(`Truque de ${cantrip.subclassName}: ${cantrip.spell.name}`)
    counts.push(`${cantrip.subclassName}: 1 truque`)
  }
  return {
    lines,
    brief: counts.join('. '),
    moreLabel: 'Ver as magias',
    notes: getRepeatedSpells(draft).map(formatRepeatedSpell),
  }
}

/**
 * O que o personagem carrega, por origem (a classe no método padrão, as compras no da riqueza, o
 * antecedente nos dois), e o dinheiro com de onde ele vem. Os avisos: a armadura e a ferramenta sem
 * proficiência.
 */
function equipmentAnswers(draft: CharacterDraft): StepAnswers {
  const inventory = getStartingInventory(draft)
  const from = (...sources: InventorySource[]) => inventory.filter(item => sources.includes(item.source)).map(item => item.label)
  const background = draft.background ? getBackground(draft.background) : undefined
  const money = getStartingMoney(draft.equipment, background?.equipment.goldPo ?? 0)
  const source = describeStartingMoneySource(money)
  const coins = formatCoins(money.totalCopper)
  const classItems = from('class-fixed', 'class-choice')
  const bought = from('purchased')
  const backgroundItems = from('background')
  const armor = getUnproficientArmor(draft).map(item => item.name)
  return stepAnswers(
    [
      classItems.length > 0 && `Da classe: ${joinPt(classItems)}`,
      bought.length > 0 && `Compras: ${joinPt(bought)}`,
      backgroundItems.length > 0 && `Do antecedente: ${joinPt(backgroundItems)}`,
      (draft.equipment.method !== null || !!background) && `Dinheiro: ${coins}${source ? ` (${source})` : ''}`,
    ],
    {
      brief: `${countLabel(inventory.length, 'item', 'itens')} e ${coins}`,
      moreLabel: 'Ver o equipamento',
      notes: [...(armor.length > 0 ? [describeUnproficientArmorRules(armor)] : []), ...getUnproficientTools(draft).map(formatUnproficientTool)],
    },
  )
}

/** As respostas de cada etapa. A Revisão não tem seção dela. */
export const STEP_ANSWERS: Record<Exclude<CreatorStep, 'review'>, (draft: CharacterDraft) => StepAnswers> = {
  name: nameAnswers,
  class: classAnswers,
  race: raceAnswers,
  background: backgroundAnswers,
  abilities: abilitiesAnswers,
  proficiencies: proficienciesAnswers,
  spells: spellsAnswers,
  equipment: equipmentAnswers,
}
