import type { PrintFact } from '../../../core/ui/print/PrintEntries'
import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import type { ClassSpellcasting } from '@rpg/rules/systems/dnd5e/types/class'
import type { Spell } from '@rpg/rules/systems/dnd5e/types/spell'
import { calculateModifier, formatModifier, ABILITY_LABELS } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getMaxPreparedSpells } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { describeResource, type ResourceDisplay, type SheetResource } from '@rpg/rules/systems/dnd5e/utils/classResourceUtils'

/**
 * Os textos da ficha impressa que não cabem numa linha de componente. Os números vêm das funções do
 * motor, as mesmas da Revisão e do jogo; aqui só se monta a frase.
 */

/**
 * Quantas magias a classe tem a cada descanso, na linguagem da mesa. As três formas do livro:
 *
 * - `known` (bardo, feiticeiro, bruxo, patrulheiro): a lista é fixa, não se remonta;
 * - `prepared` (clérigo, druida, paladino): prepara N magias a cada descanso longo, e N vem da
 *   fórmula da classe (mod. do atributo + nível, ou metade dele no paladino);
 * - `hybrid` (mago): o grimório é fixo, mas prepara N dele a cada descanso longo.
 */
export function describeSpellRefresh(
  sc: ClassSpellcasting,
  classLevel: number,
  scores: Record<AbilityScore, number>,
): string {
  const abilityLabel = ABILITY_LABELS[sc.ability].short
  const abilityMod = calculateModifier(scores[sc.ability])
  const prepared = getMaxPreparedSpells(sc, scores, classLevel)
  const formula = sc.preparedFormula
    ? ` (${abilityLabel} ${formatModifier(abilityMod)} + ${sc.preparedFormula.includes('metade') ? `metade do nível ${classLevel}` : `nível ${classLevel}`})`
    : ''

  if (sc.type === 'prepared') {
    return `Prepara ${prepared} magias a cada descanso longo${formula}.`
  }
  if (sc.type === 'hybrid') {
    return `Grimório fixo; prepara ${prepared} magias dele a cada descanso longo${formula}.`
  }
  return 'Magias conhecidas fixas — não se troca em descanso (só ao subir de nível).'
}

/** As magias de uma lista por nível, do menor para o maior, com os nomes na ordem da escolha. */
export function groupSpellNamesByLevel(spells: readonly Spell[]): { level: number; names: string[] }[] {
  const byLevel = new Map<number, string[]>()
  for (const spell of spells) byLevel.set(spell.level, [...(byLevel.get(spell.level) ?? []), spell.name])
  return [...byLevel.entries()].sort(([a], [b]) => a - b).map(([level, names]) => ({ level, names }))
}

/**
 * A linha de um recurso em pedaços, para as bolinhas e o branco do lápis virarem desenho: "Inspiração
 * de Bardo d6" (`head`), "4 usos" (`body`), como marcar (`track`) e "recupera em descanso longo"
 * (`tail`). Juntos, com " — " antes do corpo e o fim entre parênteses, dizem o mesmo que o
 * `formatResourceLine` do motor.
 */
export interface ResourceLineParts {
  head: string
  body: string
  track: ResourceDisplay['track']
  tail: string
}

export function resourceLineParts(resource: SheetResource): ResourceLineParts {
  const d = describeResource(resource)
  return {
    head: d.die ? `${d.name} ${d.die}` : d.name,
    body: [d.amount, d.quantity].filter(Boolean).join(' · '),
    track: d.track,
    tail: [d.recharge, ...d.notes].filter(Boolean).join('; '),
  }
}

/** O nível e a escola, como no livro: "Truque de evocação", "1º nível de adivinhação (ritual)". */
export function describeSpellKind(spell: Spell): string {
  const kind = spell.level === 0 ? `Truque de ${spell.school}` : `${spell.level}º nível de ${spell.school}`
  return spell.ritual ? `${kind} (ritual)` : kind
}

/** A primeira letra em maiúscula, como o livro escreve os fatos da magia ("Pessoal", "Instantânea"). */
function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1)
}

/**
 * Os fatos da magia, como no livro, um por linha: o tempo de conjuração, o alcance, os componentes e a
 * duração, com a concentração na frente dela ("Concentração, até 1 minuto"). A duração que já começa
 * pela concentração (a Velocidade, o Voo) não a repete.
 */
export function getSpellFacts(spell: Spell): PrintFact[] {
  const duration = spell.concentration && !/^concentração/iu.test(spell.duration)
    ? `Concentração, ${spell.duration}`
    : capitalize(spell.duration)
  return [
    { label: 'Tempo de conjuração', value: capitalize(spell.castingTime) },
    { label: 'Alcance', value: capitalize(spell.range) },
    { label: 'Componentes', value: spell.components },
    { label: 'Duração', value: duration },
  ]
}

/** O texto da magia em partes: o efeito e, à parte, o "Em níveis superiores". */
export interface SpellTextParts {
  body: string
  higherLevels: string | null
}

const HIGHER_LEVELS = '## Em níveis superiores'

/**
 * O texto da magia como o livro o diagrama: sem o título "Descrição", que o livro não tem, e com o "Em
 * níveis superiores" à parte, para virar o rótulo do parágrafo dele. O parágrafo marcado como título
 * por engano na digitalização (a linha inteira com "## ") volta a ser parágrafo. Nenhuma palavra muda.
 */
export function splitSpellText(description: string): SpellTextParts {
  const lines = description.split('\n')
  const at = lines.indexOf(HIGHER_LEVELS)
  const asParagraph = (line: string) => (line.startsWith('## ') ? line.slice(3) : line)
  const body = (at < 0 ? lines : lines.slice(0, at)).filter(line => line !== '## Descrição').map(asParagraph)
  const higher = at < 0 ? [] : lines.slice(at + 1).filter(line => line.trim() !== '').map(asParagraph)
  return { body: body.join('\n').trim(), higherLevels: higher.length > 0 ? higher.join(' ') : null }
}
