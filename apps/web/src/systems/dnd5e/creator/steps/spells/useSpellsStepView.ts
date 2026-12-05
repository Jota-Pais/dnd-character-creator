import { useMemo } from 'react'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { getFinalAbilityScores } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { getClass, getSubclass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { allClassEntries } from '@rpg/rules/systems/dnd5e/utils/multiclassUtils'
import {
  formatRepeatedSpell,
  getCasterEntries,
  getCombinedSpellSlots,
  getPactSlots,
  getRepeatedSpells,
} from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { countLabel } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import { describeChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import { useCharacterStore } from '../../../stores/characterStore'
import { classSource } from './classSource'
import { featSources, raceSource, subclassCantripGroup } from './otherSources'
import type { SpellContext, SpellGroup, SpellSource } from './spellGroups'

export interface SpellsStepView {
  /** Falta a classe: a etapa diz isso e leva até ela, e as outras fontes continuam à mão. */
  noClass: boolean
  /** A faixa da Ajuda ligada; null com ela desligada. */
  help: string | null
  /** Os espaços de magia da ficha: os do pool, por nível, e os de Pacto. */
  slots: { label: string; value: string }[]
  /** As fontes, na ordem da ficha: as classes, a raça e os talentos. */
  sources: SpellSource[]
  /** O primeiro grupo que falta: o "Resolver agora" vai a ele. */
  firstPending: string | null
}

/** O grupo pende: falta escolher, passou do limite ou há marcada a trocar. */
export function isGroupPending(group: SpellGroup): boolean {
  return describeChoiceCounter(group.counter, group.needsChange).state !== 'done'
}

/** Os espaços de magia, como a tabela da classe (ou a de multiclasse, PHB p. 167) os dá. */
function describeSlots(draft: CharacterDraft): SpellsStepView['slots'] {
  const slots = getCombinedSpellSlots(draft).flatMap((count, index) =>
    count > 0 ? [{ label: `${index + 1}º nível`, value: countLabel(count, 'espaço', 'espaços') }] : [])
  const pact = getPactSlots(draft)
  if (pact) {
    const back = pact.slots === 1 ? 'volta' : 'voltam'
    slots.push({ label: 'Pacto', value: `${countLabel(pact.slots, 'espaço', 'espaços')} de ${pact.slotLevel}º nível, que ${back} no descanso curto ou longo` })
  }
  return slots
}

/** As classes: a seção de cada uma que conjura, com o truque da subclasse dentro; sem conjurar, só o truque da subclasse. */
function classSources(context: SpellContext): SpellSource[] {
  const casters = getCasterEntries(context.draft)
  return allClassEntries(context.draft).flatMap(entry => {
    const caster = casters.find(item => item.entry.classId === entry.classId)
    const subclassGroup = subclassCantripGroup(context, entry)
    if (caster) {
      const source = classSource(context, caster)
      return [subclassGroup ? { ...source, groups: [...source.groups, subclassGroup] } : source]
    }
    if (!subclassGroup) return []
    const cls = getClass(entry.classId)
    const subclass = cls && entry.classChoices.subclass ? getSubclass(cls, entry.classChoices.subclass) : undefined
    return [{
      key: `class:${entry.classId}`,
      title: subclass ? `${cls?.name} (${subclass.name})` : (cls?.name ?? entry.classId),
      facts: [],
      classNotes: [],
      warnings: [],
      groups: [subclassGroup],
      owns: source => source.classId === entry.classId,
    }]
  })
}

/** A magia repetida avisa uma vez, na primeira seção que a tem: repetir não é proibido, e nada se apaga. */
function withRepeatedWarnings(sources: SpellSource[], context: SpellContext): SpellSource[] {
  const warnings = new Map<string, SpellSource['warnings']>()
  for (const repeated of context.repeated) {
    const owner = sources.find(source => repeated.sources.some(source.owns)) ?? sources[0]
    if (!owner) continue
    warnings.set(owner.key, [...(warnings.get(owner.key) ?? []), { title: 'Magia repetida.', text: formatRepeatedSpell(repeated) }])
  }
  return sources.map(source => (warnings.has(source.key) ? { ...source, warnings: [...source.warnings, ...warnings.get(source.key)!] } : source))
}

/** O que a Ajuda diz da etapa inteira: o que é o truque e o que o espaço de magia paga. */
function describeHelp(sources: readonly SpellSource[]): string {
  const suggested = sources.some(source => source.groups.some(group => group.options.some(option => option.suggested)))
  return [
    'Truque é a magia que você conjura sem limite e sem gastar espaço (PHB p. 203). As de 1º nível ou mais gastam, a cada vez, um espaço do nível delas ou maior.',
    suggested ? 'Em destaque, o que a Construção Rápida da classe sugere.' : null,
  ].filter(Boolean).join(' ')
}

/**
 * A etapa Magias (arquitetura, etapa 7; fluxos F2, passo 8): os truques e as magias de cada fonte da
 * ficha, cada fonte numa seção, com os espaços e o limite dela. Os números saem todos do motor, e o
 * estado de cada grupo é o que ele cobra na etapa (`creatorSteps`).
 */
export function getSpellsStepView(draft: CharacterDraft, help: boolean): SpellsStepView {
  const context: SpellContext = { draft, help, scores: getFinalAbilityScores(draft), repeated: getRepeatedSpells(draft) }
  const race = raceSource(context)
  const sources = withRepeatedWarnings([...classSources(context), ...(race ? [race] : []), ...featSources(context)], context)
  return {
    noClass: !draft.class,
    help: help ? describeHelp(sources) : null,
    slots: describeSlots(draft),
    sources,
    firstPending: sources.flatMap(source => source.groups).find(isGroupPending)?.key ?? null,
  }
}

export function useSpellsStepView(help: boolean): SpellsStepView {
  const draft = useCharacterStore(state => state.draft)
  return useMemo(() => getSpellsStepView(draft, help), [draft, help])
}
