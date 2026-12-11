/**
 * O texto do ritual dividido como o livro o diagrama: o efeito; as opções do efeito, quando o ritual
 * manda escolher uma ("Chamejar: …", "Fuja: …"); e as versões Discente e Verdadeiro, cada uma com o
 * custo a mais. rituals.json guarda o texto num parágrafo só. A divisão não muda nenhuma palavra: as
 * partes, juntadas, dão o texto de antes, e o teste confere isso em todos os rituais.
 */
export interface RitualTextPart {
  /** O rótulo que abre o parágrafo, como está no texto ("Chamejar:", "Discente (+3 PE):"); null no efeito. */
  label: string | null
  text: string
}

/**
 * O rótulo da versão: "Discente (+3 PE):", como o livro. Aceita também as grafias que a digitalização
 * tinha, "Verdadeiro (+ 7 PE):" e "Verdadeiro(+6 PE):", que os dados já não têm (M28 da sexta auditoria).
 */
const VERSION_LABEL = /(?<=^|\s)(?:Discente|Verdadeiro) ?\(\+ ?\d+ PE\):/gu

/**
 * O rótulo de uma opção do efeito: de uma a quatro palavras, a primeira com maiúscula, e os
 * dois-pontos, logo depois do fim de uma frase. Só vale com duas opções ou mais no efeito, a lista que
 * o livro põe em parágrafos; um rótulo sozinho pode ser só uma frase com dois-pontos.
 */
const OPTION_LABEL = /(?<=[.!?…)”"]\s)\p{Lu}[\p{L}-]*(?: [\p{L}-]+){0,3}:(?=\s)/gu

interface Cut {
  at: number
  label: string
}

function cutsOf(text: string, pattern: RegExp): Cut[] {
  return [...text.matchAll(pattern)].map(match => ({ at: match.index ?? 0, label: match[0] }))
}

/** O texto do ritual em parágrafos: o efeito, as opções dele e as versões, na ordem do texto. */
export function splitRitualDescription(description: string): RitualTextPart[] {
  const versions = cutsOf(description, VERSION_LABEL)
  const options = cutsOf(description.slice(0, versions[0]?.at ?? description.length), OPTION_LABEL)
  const cuts = [...(options.length >= 2 ? options : []), ...versions]
  const parts: RitualTextPart[] = []
  const effect = description.slice(0, cuts[0]?.at ?? description.length).trim()
  if (effect) parts.push({ label: null, text: effect })
  cuts.forEach((cut, i) => {
    const end = cuts[i + 1]?.at ?? description.length
    parts.push({ label: cut.label, text: description.slice(cut.at + cut.label.length, end).trim() })
  })
  return parts
}
