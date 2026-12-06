import type { CharacterDraft, ClassChoiceSelections, SpellChoices } from '@rpg/rules/systems/dnd5e/types/character'
import type { GameClass } from '@rpg/rules/systems/dnd5e/types/class'
import { toggleChoice } from '@rpg/rules/systems/dnd5e/utils/choiceToggle'
import {
  SUBCLASS_LABEL,
  getClassFightingStyleOptions,
  getSubclassFeaturesUpToLevel,
  subclassChangesSpellcasting,
} from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { MANEUVER_LIST_ID } from '@rpg/rules/systems/dnd5e/utils/maneuverUtils'
import {
  getActivePicks,
  getProgressionSlotsUpToLevel,
  isSingleChoiceSlot,
  isSpellChoiceSlot,
  type ProgressionSlot,
} from '@rpg/rules/systems/dnd5e/utils/progressionChoiceUtils'
import { describeRequiredPick, getProgressionOptions, getUnmetRequirement } from '@rpg/rules/systems/dnd5e/utils/progressionOptions'
import { getFeatChoiceSlots, getTakenFightingStyles } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { SPELLS, getMaxSpellLevel, getSecretCantripRoom } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import { describeChoiceCounter, type ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import { describeSpellLine } from '../common/spellLine'
import type { StepOption } from '../../../../../core/ui/creator/stepOption'

/**
 * Uma escolha que a classe abre (o Estilo de Luta, a subclasse, as escolhas por nível), com o que
 * o toque em cada opção grava.
 */
export interface ClassChoiceBlock {
  /** Estável entre os desenhos: a key da seção ("style:fighter", "subclass:fighter", "slot:…"). */
  key: string
  /** O nível na classe que dá a escolha. */
  level: number
  /** O que se escolhe ("Estilo de Luta", "Arquétipo Marcial", "Invocações Místicas"). */
  title: string
  kind: 'radio' | 'checkbox'
  counter: ChoiceCounter
  /** Cheia, mas com uma marcada que não vale (o estilo repetido, a opção sem o pré-requisito). */
  needsChange: boolean
  /** O escolhido, por extenso, para a seção fechada. */
  summary?: string
  /** A linha que explica a escolha (a dica do slot: o Ancestral Dracônico, os totens). */
  description?: string
  /** Com a Ajuda ligada, a faixa dela (o Estilo de Luta: o livro não sugere). */
  help?: string
  /** Na de caixa, o motivo das livres cheia a escolha. */
  limitReason?: string
  options: StepOption[]
  /** `spells`: a escolha entre muitas magias (os Segredos Mágicos), com a busca em cima das opções. */
  picker?: 'spells'
  /** O que o toque grava nas escolhas da classe; `null` quando não muda nada (o rádio já marcado). */
  patch: (value: string) => Partial<ClassChoiceSelections> | null
  /** O que o toque apaga (a subclasse trocada, com escolhas que dependiam dela); vazio, não pergunta. */
  losses: (value: string) => string[]
}

/** A escolha que ainda pede algo: falta marcar, há marcada a mais ou uma que não vale. */
export function isBlockPending(block: ClassChoiceBlock): boolean {
  return describeChoiceCounter(block.counter, block.needsChange).state !== 'done'
}

/** Uma classe da ficha: a classe, o nível que se tem nela e as escolhas dela. */
export interface ClassEntryChoices {
  cls: GameClass
  level: number
  choices: ClassChoiceSelections
  spellChoices: SpellChoices
}

export const STYLE_HELP = 'O livro não sugere estilo. Cada um vale numa situação, que o texto dele diz: escolha pelo jeito que você quer lutar.'
const TAKEN_STYLE = 'Você já tem este estilo: o mesmo não se escolhe duas vezes (p. 85).'
const REPEATED_STYLE = 'Você já tem este estilo por outra escolha, e o mesmo não vale duas vezes (p. 85): troque por outro.'

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** O Estilo de Luta da classe, no nível em que ela o dá (guerreiro no 1º; paladino e patrulheiro no 2º). */
function fightingStyleBlock(draft: CharacterDraft, { cls, level, choices }: ClassEntryChoices, help: boolean): ClassChoiceBlock[] {
  const styles = getClassFightingStyleOptions(cls, level)
  if (styles.length === 0 || !cls.fightingStyleGrant) return []
  // O que outra escolha já tomou (outra classe, o Estilo de Luta Adicional do Campeão): p. 85.
  const taken = getTakenFightingStyles(draft, cls.id).class
  const current = choices.fightingStyle
  const chosen = styles.find(style => style.id === current)
  return [
    {
      key: `style:${cls.id}`,
      level: cls.fightingStyleGrant.level,
      title: 'Estilo de Luta',
      kind: 'radio',
      counter: { chosen: chosen ? 1 : 0, total: 1 },
      needsChange: !!chosen && taken.includes(chosen.id),
      summary: chosen?.name,
      help: help ? STYLE_HELP : undefined,
      options: styles.map(style => {
        const checked = style.id === current
        const isTaken = taken.includes(style.id)
        return {
          value: style.id,
          name: style.name,
          line: style.description,
          checked,
          disabled: isTaken && !checked,
          reason: isTaken ? (checked ? REPEATED_STYLE : TAKEN_STYLE) : undefined,
        }
      }),
      patch: value => (value === current ? null : { fightingStyle: value }),
      losses: () => [],
    },
  ]
}

/**
 * O que trocar a subclasse de uma classe apaga: as escolhas que ela abriu (as perícias e os idiomas
 * do Domínio do Conhecimento, o truque do Domínio da Natureza) e, quando a troca muda quem conjura
 * (o Cavaleiro Arcano), as magias escolhidas. É o que o `updateClassChoices` da store limpa.
 */
export function getSubclassLosses({ cls, choices, spellChoices }: ClassEntryChoices, to: string): string[] {
  if (!choices.subclass || to === choices.subclass) return []
  const extras = choices.subclassExtras
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
  const out: string[] = []
  if (extras.skills?.length) out.push(count(extras.skills.length, 'perícia', 'perícias'))
  if (extras.languages?.length) out.push(count(extras.languages.length, 'idioma', 'idiomas'))
  if (extras.tools?.length) out.push(count(extras.tools.length, 'ferramenta', 'ferramentas'))
  if (extras.cantrip) out.push('o truque escolhido')
  const spells = spellChoices.cantrips.length + spellChoices.spells.length
  if (spells > 0 && subclassChangesSpellcasting(cls, choices.subclass, to)) out.push('as magias escolhidas')
  return out
}

/** "No 3º nível: Crítico Aprimorado." — o que a subclasse dá ao ser escolhida. */
function describeSubclassStart(cls: GameClass, subclassId: string): string | undefined {
  const names = getSubclassFeaturesUpToLevel(subclassId, cls.subclassLevel).map(feature => feature.name)
  return names.length > 0 ? `No ${cls.subclassLevel}º nível: ${joinPt(names)}.` : undefined
}

/** A subclasse, quando o nível na classe a alcança. */
function subclassBlock(entry: ClassEntryChoices): ClassChoiceBlock[] {
  const { cls, level, choices } = entry
  if (level < cls.subclassLevel) return []
  const current = choices.subclass
  const chosen = cls.subclasses.find(sub => sub.id === current)
  return [
    {
      key: `subclass:${cls.id}`,
      level: cls.subclassLevel,
      title: SUBCLASS_LABEL[cls.id] ?? 'Subclasse',
      kind: 'radio',
      counter: { chosen: chosen ? 1 : 0, total: 1 },
      needsChange: false,
      summary: chosen?.name,
      options: cls.subclasses.map(sub => ({
        value: sub.id,
        name: sub.name,
        line: sub.description,
        note: describeSubclassStart(cls, sub.id),
        checked: sub.id === current,
      })),
      // As escolhas que a subclasse abriu são dela: a outra começa sem nenhuma.
      patch: value => (value === current ? null : { subclass: value, subclassExtras: {} }),
      losses: value => getSubclassLosses(entry, value),
    },
  ]
}

/** As manobras que o personagem aprendeu por talento (o Adepto Marcial), com o nome do talento. */
function getFeatManeuverSources(draft: CharacterDraft): Map<string, string> {
  const sources = new Map<string, string>()
  for (const slot of getFeatChoiceSlots(draft)) {
    if (!slot.choices.maneuverChoice) continue
    for (const id of slot.selections.maneuvers ?? []) if (!sources.has(id)) sources.set(id, slot.feat.name)
  }
  return sources
}

interface SlotContext {
  entry: ClassEntryChoices
  /** Os slots que o nível já liberou. */
  slots: ProgressionSlot[]
  activePicks: Set<string>
  takenStyles: string[]
  featManeuvers: Map<string, string>
}

/** Uma opção de um slot e se, marcada, ela não vale (o contador pede a troca). */
interface SlotOption {
  choice: StepOption
  invalid: boolean
}

/** A opção de um slot, com o bloqueio e o aviso: na ordem, o que impede de valer vem primeiro. */
function slotOption(context: SlotContext, slot: ProgressionSlot, option: ReturnType<typeof getProgressionOptions>[number]): SlotOption {
  const { entry, slots, activePicks, takenStyles, featManeuvers } = context
  const pc = entry.choices.progressionChoices
  const checked = (pc[slot.id] ?? []).includes(option.id)
  const unmet = getUnmetRequirement(entry.cls.id, entry.choices.subclass, activePicks, option)
  // A mesma lista em outro nível (as invocações, as manobras): aprender de novo não dá nada.
  const elsewhere = slots.find(other => other.id !== slot.id && other.optionsListId === slot.optionsListId && (pc[other.id] ?? []).includes(option.id))
  const styleTaken = slot.optionsListId === 'FIGHTING_STYLES' && takenStyles.includes(option.id)
  const feat = slot.optionsListId === MANEUVER_LIST_ID ? featManeuvers.get(option.id) : undefined

  // A marcada que não vale (sem o pré-requisito, o estilo repetido) pede a troca; a repetida em outro
  // nível ou no talento só avisa, porque a pendência dela é de outro lugar. A livre se bloqueia.
  let reason: string | undefined
  let invalid = false
  if (checked) {
    invalid = !!unmet || styleTaken
    if (unmet) reason = `Sem o pré-requisito: ${describeRequiredPick(unmet)}. Não vale até ser cumprido.`
    else if (styleTaken) reason = REPEATED_STYLE
    else if (elsewhere) reason = `Também escolhida no ${elsewhere.level}º nível.`
    else if (feat) reason = `Também escolhida no talento ${feat}, que vai pedir outra na etapa Atributos.`
  } else if (elsewhere) reason = `Já escolhida no ${elsewhere.level}º nível.`
  else if (styleTaken) reason = TAKEN_STYLE
  else if (feat) reason = `Você já a conhece pelo talento ${feat}.`
  else if (unmet) reason = `${capitalize(describeRequiredPick(unmet))}.`
  const choice: StepOption = {
    value: option.id,
    name: option.name,
    line: option.description,
    note: option.prerequisite ? `Pré-requisito: ${option.prerequisite}.` : undefined,
    checked,
    disabled: !checked && reason !== undefined,
    reason,
  }
  return { choice, invalid }
}

/** O que o toque grava no slot; `null` quando não muda nada. */
function slotPatch(pc: Record<string, string[]>, slot: ProgressionSlot, value: string): Partial<ClassChoiceSelections> | null {
  const picked = pc[slot.id] ?? []
  // O de 1 é rádio: a marcada não se desmarca, e outra troca a marcada (e a de mais, da ficha antiga).
  if (isSingleChoiceSlot(slot)) return picked.length === 1 && picked[0] === value ? null : { progressionChoices: { ...pc, [slot.id]: [value] } }
  const next = toggleChoice(picked, value, slot.count, false)
  return next ? { progressionChoices: { ...pc, [slot.id]: next } } : null
}

/** A escolha de um slot de progressão, com as opções já conferidas. */
function progressionBlock(context: SlotContext, slot: ProgressionSlot, options: SlotOption[], description: string | undefined): ClassChoiceBlock {
  const pc = context.entry.choices.progressionChoices
  const single = isSingleChoiceSlot(slot)
  const names = options.filter(({ choice }) => choice.checked).map(({ choice }) => choice.name)
  return {
    key: `slot:${slot.id}`,
    level: slot.level,
    title: slot.label,
    kind: single ? 'radio' : 'checkbox',
    counter: { chosen: (pc[slot.id] ?? []).length, total: slot.count },
    needsChange: options.some(({ invalid }) => invalid),
    summary: names.length > 0 ? names.join(', ') : undefined,
    description,
    limitReason: single ? undefined : `Já são ${slot.count}: desmarque uma para trocar.`,
    options: options.map(({ choice }) => choice),
    patch: value => slotPatch(pc, slot, value),
    losses: () => [],
  }
}

/** Um slot de progressão (as manobras, as invocações, a Dádiva do Pacto, o Ancestral Dracônico). */
function slotBlock(context: SlotContext, slot: ProgressionSlot): ClassChoiceBlock {
  const options = getProgressionOptions(slot.optionsListId).map(option => slotOption(context, slot, option))
  return progressionBlock(context, slot, options, slot.hint)
}

/**
 * O maior nível que o slot de magia aceita: o que a classe conjura pela tabela dela, no nível que se
 * tem nela ("de um nível que você possa conjurar, como mostrado na tabela O Bardo", pp. 54-55), ou o
 * teto do slot, o que for menor (0 nos truques do Livro das Sombras, p. 59).
 */
function getSpellSlotMaxLevel({ cls, level, choices }: ClassEntryChoices, slot: ProgressionSlot): number {
  const classMax = getMaxSpellLevel(cls.id, level, choices.subclass)
  return Math.min(classMax, slot.maxSpellLevel ?? classMax)
}

/** O que a escolha de magia é, quando o slot não traz a dica: os Segredos Mágicos do bardo e os Adicionais. */
function describeSpellSlot(cls: GameClass, slot: ProgressionSlot, maxLevel: number): string {
  if (slot.hint) return slot.hint
  const what = `Magia de qualquer classe de até ${maxLevel}º nível (o que você conjura pela tabela do ${cls.name}), ou um truque.`
  return slot.countsAsKnownSpell
    ? `${what} Ocupa uma vaga das suas Magias Conhecidas, ou dos Truques Conhecidos se for truque, e a etapa Magias pede uma a menos (p. 54).`
    : `${what} Não conta no número de magias conhecidas: vem por cima das escolhidas na etapa Magias (p. 55).`
}

/**
 * As magias de um slot de magia: as de até o nível que ele aceita e as marcadas acima dele (ficha
 * antiga), que pedem a troca. O Segredo que é truque ocupa vaga de Truques Conhecidos (p. 54): com a
 * coluna cheia de Segredos, os truques livres se bloqueiam, e, passada dela, os marcados pedem a troca.
 */
function spellSlotOptions(context: SlotContext, slot: ProgressionSlot, maxLevel: number): SlotOption[] {
  const { cls, level, choices } = context.entry
  const pc = choices.progressionChoices
  const picked = pc[slot.id] ?? []
  const room = slot.countsAsKnownSpell ? getSecretCantripRoom(cls.id, choices.subclass, level, pc) : null
  const others = context.slots.filter(other => other.id !== slot.id && other.optionsListId === slot.optionsListId)
  return SPELLS.filter(spell => spell.level <= maxLevel || picked.includes(spell.id)).map(spell => {
    const checked = picked.includes(spell.id)
    const elsewhere = others.find(other => (pc[other.id] ?? []).includes(spell.id))
    const cantrip = spell.level === 0
    let reason: string | undefined
    let invalid = false
    if (checked) {
      if (spell.level > maxLevel) {
        invalid = true
        reason = maxLevel === 0 ? 'Aqui só entram truques: troque por um.' : `Você conjura até o ${maxLevel}º nível: troque por outra.`
      } else if (cantrip && room && room.used.length > room.max) {
        invalid = true
        const excess = room.used.length - room.max
        reason = `São ${room.used.length} truques em Segredos Mágicos, e a coluna Truques Conhecidos tem ${room.max}: troque ${excess === 1 ? 'um' : excess} por magia de 1º nível ou mais.`
      } else if (elsewhere) reason = `Também escolhida no ${elsewhere.level}º nível.`
    } else if (elsewhere) reason = `Já escolhida no ${elsewhere.level}º nível.`
    else if (cantrip && room && room.used.length >= room.max) {
      reason = `A coluna Truques Conhecidos tem ${room.max}, e todos já são Segredos Mágicos: escolha magia de 1º nível ou mais.`
    }
    const choice: StepOption = { value: spell.id, name: spell.name, line: describeSpellLine(spell), checked, disabled: !checked && reason !== undefined, reason }
    return { choice, invalid }
  })
}

/** Um slot de magia (os Segredos Mágicos, os Adicionais do Conhecimento, os truques do Livro das Sombras). */
function spellSlotBlock(context: SlotContext, slot: ProgressionSlot): ClassChoiceBlock {
  const maxLevel = getSpellSlotMaxLevel(context.entry, slot)
  const options = spellSlotOptions(context, slot, maxLevel)
  return { ...progressionBlock(context, slot, options, describeSpellSlot(context.entry.cls, slot, maxLevel)), picker: 'spells' }
}

/** As escolhas de progressão que o nível na classe liberou. */
function progressionBlocks(draft: CharacterDraft, entry: ClassEntryChoices): ClassChoiceBlock[] {
  const { cls, level, choices } = entry
  const context: SlotContext = {
    entry,
    slots: getProgressionSlotsUpToLevel(cls.id, choices.subclass, level, choices.progressionChoices),
    activePicks: getActivePicks(cls.id, choices.subclass, level, choices.progressionChoices),
    takenStyles: getTakenFightingStyles(draft, cls.id).slot,
    featManeuvers: getFeatManeuverSources(draft),
  }
  return context.slots.map(slot => (isSpellChoiceSlot(slot) ? spellSlotBlock(context, slot) : slotBlock(context, slot)))
}

/**
 * As escolhas que uma classe da ficha abre, pelo nível em que vêm: o Estilo de Luta, a subclasse e
 * as escolhas por nível. No mesmo nível, nessa ordem. As de magia (os Segredos Mágicos, os truques do
 * Livro das Sombras) vêm com `picker: 'spells'`: a lista é longa, e elas pedem a busca.
 */
export function getClassChoiceBlocks(draft: CharacterDraft, entry: ClassEntryChoices, help: boolean): ClassChoiceBlock[] {
  return [...fightingStyleBlock(draft, entry, help), ...subclassBlock(entry), ...progressionBlocks(draft, entry)].sort(
    (a, b) => a.level - b.level,
  )
}
