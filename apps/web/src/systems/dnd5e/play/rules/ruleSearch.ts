import { matchesSearch } from '../../../../core/utils/searchText'
import { describeSpellKind, describeSpellRows } from './ruleReference'
import type { RuleEntry, RuleSection } from './ruleTypes'

/** O que a busca achou: as seções com só as linhas achadas, e quantas linhas são. */
export type RuleSearchResult = { sections: RuleSection[]; count: number }

/**
 * O texto em que a busca procura uma linha: o nome, o que a linha mostra, os títulos de onde ela mora
 * ("Magias", "Mago", "1º nível") e tudo o que a folha dela diz — na magia, o tipo, a origem, o tempo,
 * o alcance, os componentes, a duração (sem os rótulos, que toda magia tem: "alcance" não acharia
 * uma só) e a descrição; nas outras, o tipo, a escolha feita ("Tipo de dano: elétrico") e o texto.
 */
export function ruleSearchText(entry: RuleEntry, place: readonly (string | null)[]): string {
  const { detail } = entry
  const sheet = detail.kind === 'spell'
    ? [describeSpellKind(detail.spell), detail.source, ...describeSpellRows(detail.spell).map(row => row.value), detail.spell.description]
    : [detail.kicker, ...detail.facts.map(fact => `${fact.label}: ${fact.value}`), detail.text]
  return [entry.name, entry.meta, entry.line, ...place, ...sheet].filter(Boolean).join('\n')
}

function countEntries(sections: readonly RuleSection[]): number {
  return sections.reduce((total, s) => total + s.blocks.reduce((n, b) => n + b.groups.reduce((m, g) => m + g.entries.length, 0), 0), 0)
}

/**
 * A busca da aba Regras: as linhas com todas as palavras digitadas, em qualquer ordem e sem
 * diferença de acento nem de maiúscula (`matchesSearch`, a dos catálogos do criador), no nome, no
 * tipo ou no texto. As seções, os blocos e os subtítulos ficam como sem a busca, só com as linhas
 * achadas. As seções em que alguma linha tem a busca no nome vêm antes, na ordem de sempre: quem
 * busca "caído" vê a condição antes das magias que falam de uma criatura caída. A busca vazia
 * devolve tudo.
 */
export function searchRules(sections: readonly RuleSection[], query: string): RuleSearchResult {
  if (query.trim() === '') return { sections: [...sections], count: countEntries(sections) }
  const found = sections.flatMap(section => {
    const blocks = section.blocks.flatMap(block => {
      const groups = block.groups.flatMap(group => {
        const place = [section.title, block.label, group.title]
        const entries = group.entries.filter(entry => matchesSearch(ruleSearchText(entry, place), query))
        return entries.length > 0 ? [{ ...group, entries }] : []
      })
      return groups.length > 0 ? [{ ...block, groups }] : []
    })
    return blocks.length > 0 ? [{ ...section, blocks }] : []
  })
  const namesMatch = (section: RuleSection) =>
    section.blocks.some(b => b.groups.some(g => g.entries.some(e => matchesSearch(e.name, query))))
  return {
    sections: [...found.filter(namesMatch), ...found.filter(s => !namesMatch(s))],
    count: countEntries(found),
  }
}

/** O que a região viva diz a cada busca: quantas linhas ela achou, ou que não achou nada. */
export function describeFound(count: number): string {
  if (count === 0) return 'Nada encontrado.'
  return count === 1 ? '1 resultado.' : `${count} resultados.`
}
