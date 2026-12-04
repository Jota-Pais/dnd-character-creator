import type {
  BackgroundChoiceSelections, CharacterDraft, ClassChoiceSelections, FeatSelections, RaceChoiceSelections,
} from '@rpg/rules/systems/dnd5e/types/character'
import { TOOLS, getSkillName, getToolName } from '@rpg/rules/systems/dnd5e/utils/backgroundUtils'
import {
  LANGUAGES, SKILLS, getLanguageName, isExoticLanguage,
} from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { listProficiencyGrants, type ProficiencyKind } from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'
import { joinPt } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import type { ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'

/** Onde a escolha de um grupo se grava: a classe (a inicial ou uma adicional), a raça, o antecedente ou um talento. */
export type ProficiencyPatch =
  | { to: 'class'; classId: string; primary: boolean; choices: Partial<ClassChoiceSelections> }
  | { to: 'race'; choices: Partial<RaceChoiceSelections> }
  | { to: 'background'; choices: Partial<BackgroundChoiceSelections> }
  | { to: 'feat'; featId: string; selections: Partial<FeatSelections> }

/** O que se escolhe no grupo: o catálogo de onde vêm as opções e o nome delas. */
export type GroupItemKind = 'skill' | 'tool' | 'language' | 'skill-or-tool'

export interface ProficiencyOption {
  value: string
  name: string
  /** Com a Ajuda e os atributos distribuídos, o bônus que a perícia teria ("+5"). */
  bonus: string | null
  /** O que vem depois do nome do idioma: quem o fala (com a Ajuda) e "exótico". */
  meta: string | null
  checked: boolean
  /** A marcada que não vale (repetida, fora da lista, a Especialização sem a proficiência), com o que fazer. */
  reason?: string
  suggested: boolean
}

export interface ProficiencyGroup {
  key: string
  /** O nome do botão da seção: "Perícias da classe (Guerreiro)". */
  title: string
  /** O nome do grupo de opções para o leitor de tela: "Perícias da classe". */
  label: string
  /** O que se escolhe, numa frase: "Escolha 2 entre as perícias da classe." */
  description: string
  kind: 'radio' | 'checkbox'
  counter: ChoiceCounter
  needsChange: boolean
  /** O escolhido, com a seção fechada: "Atletismo e Percepção". */
  summary?: string
  /** O que a ficha guarda, na ordem dela: o toque parte daqui. */
  chosen: readonly string[]
  options: ProficiencyOption[]
  /** O que não aparece e por quê: "Intuição e Religião não aparecem: já vêm do antecedente Acólito." */
  hidden: string | null
  /** A nota dos idiomas exóticos. */
  note: string | null
  /** A escolha de caixa cheia: o motivo do bloqueio das livres. */
  limitReason?: string
  /** A de 1: tocar em outra opção troca a marcada (o rádio e a substituta). */
  swaps: boolean
  /** A escolha substituta do antecedente (PHB p. 127): opcional, só pende com a marcada que não vale. */
  optional: boolean
  /** O que a ficha grava com os marcados de depois do toque. */
  patch: (next: string[]) => ProficiencyPatch
}

/** O que cada grupo recebe de quem o monta. */
export interface GroupInput {
  key: string
  title: string
  label: string
  description: string
  itemKind: GroupItemKind
  total: number
  chosen: readonly string[]
  /** As opções da escolha, antes de tirar o que outra fonte já dá. */
  allowed: readonly string[]
  /** O que outra fonte já dá: some da lista, com a nota de quem dá. */
  excluded: readonly string[]
  /** Os motivos das marcadas que não valem, por id. */
  reasons: Readonly<Record<string, string>>
  /** A nota do que não aparece, quando não é a de outra fonte (a Especialização). */
  hidden?: string | null
  patch: (next: string[]) => ProficiencyPatch
  optional?: boolean
}

/** O que o grupo precisa da ficha e da Ajuda para mostrar as opções. */
export interface GroupContext {
  draft: CharacterDraft
  /** O bônus de cada perícia com a proficiência, quando a Ajuda está ligada e os atributos distribuídos. */
  skillBonus: ((id: string, doubled: boolean) => number) | null
  help: boolean
  /** A Especialização: o bônus que se mostra é o dobrado. */
  doubled?: boolean
}

const SKILL_IDS: readonly string[] = SKILLS.map(skill => skill.id)
/** As perícias pelo nome, como a Revisão as lista: o catálogo segue a ordem do inglês. */
const SKILLS_BY_NAME: readonly string[] = [...SKILLS].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')).map(skill => skill.id)
const TOOL_IDS = TOOLS.map(tool => tool.id)
const LANGUAGE_IDS = LANGUAGES.map(language => language.id)

/** Perícia, ferramenta ou idioma, pelo id (os três não colidem). */
export function proficiencyName(id: string): string {
  if (SKILL_IDS.includes(id)) return getSkillName(id)
  if (LANGUAGE_IDS.includes(id)) return getLanguageName(id)
  return getToolName(id)
}

/**
 * A ordem das opções do grupo: as perícias pelo nome; as ferramentas por tipo (as de artesão, os
 * instrumentos, os jogos e as outras); os idiomas, os padrões e depois os exóticos (p. 125).
 */
export function catalogOf(kind: GroupItemKind): readonly string[] {
  if (kind === 'skill') return SKILLS_BY_NAME
  if (kind === 'tool') return TOOL_IDS
  if (kind === 'language') return LANGUAGE_IDS
  return [...SKILLS_BY_NAME, ...TOOL_IDS]
}

/** "Ferramentas de Ladrão", "Suprimentos de Alquimista": o nome no plural pede o verbo no plural. */
export function isPluralName(name: string): boolean {
  return /^\S+s\b/.test(name)
}

/** "Bardo (Colégio do Conhecimento)" vira "Bardo, Colégio do Conhecimento": o nome vai entre parênteses no título e na lista. */
export function plainOwner(name: string): string {
  return name.replace(/^(.+) \((.+)\)$/, '$1, $2')
}

/** O que outra fonte já dá: tudo o que a ficha tem, menos o que o próprio grupo escolheu. */
export function othersThan(granted: readonly string[], chosen: readonly string[]): string[] {
  return granted.filter(id => !chosen.includes(id))
}

/**
 * "Intuição e Religião não aparecem: já vêm do antecedente Acólito.", uma frase por fonte, na ordem da
 * ficha (a primeira que dá). As concessões vêm do motor (`listProficiencyGrants`), com quem dá.
 */
export function describeHidden(draft: CharacterDraft, kinds: readonly ProficiencyKind[], ids: readonly string[]): string | null {
  if (ids.length === 0) return null
  const grants = kinds.flatMap(kind => listProficiencyGrants(draft, kind))
  const bySource = new Map<string, string[]>()
  for (const grant of grants) {
    if (!ids.includes(grant.id)) continue
    if ([...bySource.values()].some(names => names.includes(proficiencyName(grant.id)))) continue
    bySource.set(grant.from, [...(bySource.get(grant.from) ?? []), proficiencyName(grant.id)])
  }
  const sentences = [...bySource].map(([from, names]) => {
    const plural = names.length > 1 || isPluralName(names[0])
    return `${joinPt(names)} não ${plural ? 'aparecem' : 'aparece'}: já ${plural ? 'vêm' : 'vem'} ${from}.`
  })
  return sentences.length > 0 ? sentences.join(' ') : null
}

/** A nota da Especialização: "Arcanismo não aparece: já tem o bônus dobrado pela classe Clérigo (Domínio do Conhecimento)." */
export function describeDoubledElsewhere(doubled: readonly { id: string; by: string }[]): string | null {
  const byWho = new Map<string, string[]>()
  for (const { id, by } of doubled) byWho.set(by, [...(byWho.get(by) ?? []), proficiencyName(id)])
  const sentences = [...byWho].map(([by, names]) => {
    const plural = names.length > 1 || isPluralName(names[0])
    return `${joinPt(names)} não ${plural ? 'aparecem' : 'aparece'}: já ${plural ? 'têm' : 'tem'} o bônus dobrado pela classe ${by}.`
  })
  return sentences.length > 0 ? sentences.join(' ') : null
}

/**
 * "Já são 2: desmarque uma para trocar.", no gênero de quem se escolhe. A de 1 só tem limite com
 * marcadas a mais (a raça trocada, que dá menos): "Só cabe uma: desmarque para trocar."
 */
function limitReasonOf(kind: GroupItemKind, total: number): string {
  const one = kind === 'language' ? 'um' : 'uma'
  return total === 1 ? `Só cabe ${one}: desmarque para trocar.` : `Já são ${total}: desmarque ${one} para trocar.`
}

/** O idioma com quem o fala (com a Ajuda) e "exótico": "Dracônico · Dragões, draconatos · exótico". */
function languageMeta(id: string, help: boolean): string | null {
  const language = LANGUAGES.find(item => item.id === id)
  const parts = [help ? language?.spokenBy : undefined, isExoticLanguage(id) ? 'exótico' : undefined].filter(Boolean)
  return parts.length > 0 ? parts.join(' · ') : null
}

function signed(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`
}

/**
 * Um grupo de escolha: as opções da lista, sem o que outra fonte já dá (com a nota), e as marcadas
 * sempre, mesmo fora dela, com o motivo. A de 1 é rádio (a outra opção troca a marcada); a de N, e a
 * de 1 com marcadas a mais, para no limite. Sem nada a escolher (a classe que deixou de dar a
 * escolha), ficam só as marcadas, para desmarcar.
 */
export function buildGroup(input: GroupInput, context: GroupContext): ProficiencyGroup {
  const { draft, skillBonus, help, doubled = false } = context
  const chosen = input.chosen
  const excluded = new Set(input.excluded)
  const total = input.total
  const free = total === 0 ? [] : input.allowed.filter(id => !excluded.has(id))
  const catalog = catalogOf(input.itemKind)
  const shown = new Set([...free, ...chosen])
  const ids = [...catalog.filter(id => shown.has(id)), ...chosen.filter(id => !catalog.includes(id))]
  // A marcada a trocar não dá o bônus ao lado: ela não mostra número nem entra no destaque.
  const valid = (id: string) => !(chosen.includes(id) && input.reasons[id] !== undefined)
  const bonusOf = (id: string) => (skillBonus && SKILL_IDS.includes(id) && valid(id) ? skillBonus(id, doubled) : null)
  const bonuses = ids.map(bonusOf).filter((value): value is number => value !== null)
  const best = bonuses.length > 0 ? Math.max(...bonuses) : null
  const options = ids.map((id): ProficiencyOption => {
    const bonus = bonusOf(id)
    return {
      value: id,
      name: proficiencyName(id),
      bonus: bonus === null ? null : signed(bonus),
      meta: input.itemKind === 'language' ? languageMeta(id, help) : null,
      checked: chosen.includes(id),
      reason: chosen.includes(id) ? input.reasons[id] : undefined,
      suggested: bonus !== null && bonus === best,
    }
  })
  const hiddenIds = input.allowed.filter(id => excluded.has(id) && !chosen.includes(id))
  const kinds: ProficiencyKind[] = input.itemKind === 'skill-or-tool' ? ['skill', 'tool'] : [input.itemKind]
  // A de 1 troca a marcada pela tocada: o rádio e a substituta, que é de caixa porque é opcional.
  const swaps = total === 1 && chosen.length <= 1
  const kind = swaps && !input.optional ? 'radio' : 'checkbox'
  return {
    key: input.key,
    title: input.title,
    label: input.label,
    description: input.description,
    kind,
    counter: { chosen: chosen.length, total },
    needsChange: options.some(option => option.reason !== undefined),
    summary: chosen.length > 0 ? joinPt(chosen.map(proficiencyName)) : undefined,
    chosen,
    options,
    hidden: total === 0 ? null : input.hidden !== undefined ? input.hidden : describeHidden(draft, kinds, hiddenIds),
    note: input.itemKind === 'language' ? 'Os exóticos pedem a permissão do Mestre (PHB p. 125).' : null,
    // Na que troca, nada se bloqueia; sem nada a escolher, não há livre a bloquear.
    limitReason: swaps || total === 0 ? undefined : limitReasonOf(input.itemKind, total),
    swaps,
    optional: input.optional ?? false,
    patch: input.patch,
  }
}
