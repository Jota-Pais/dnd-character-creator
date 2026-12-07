import restRulesData from '../data/rest-rules.json'

/**
 * As regras do descanso, para ler na mesa (pág. 188, `docs/regras-descanso.md`, seções 1 e 2): a aba
 * Regras do jogo as mostra ao lado das ações em combate e das condições. É o texto do livro, com a
 * ortografia corrigida e, no descanso longo, o mínimo de 1 Dado de Vida do inglês ("minimum of one
 * die"), que o pt-BR omite (decisão de 2026-10-24, `regras-descanso.md`, Pontos em aberto, item 1).
 * Quem faz o descanso são as operações de `playState.ts`: isto é só o texto.
 */
export type RestRule = {
  id: 'short-rest' | 'long-rest'
  /** "Descanso curto", como o título do livro em caixa de frase. */
  name: string
  page: number
  /** As linhas do extrato (`docs/_book-extracts/dnd-phb.txt`), do título ao último parágrafo. */
  bookLines: [number, number]
  /** Os parágrafos do livro, na ordem. */
  text: string[]
}

/** O descanso curto e o longo, na ordem do livro. */
export const REST_RULES = restRulesData as RestRule[]
