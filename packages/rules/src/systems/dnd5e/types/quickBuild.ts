import type { AbilityScore } from './race'

/**
 * Uma opção de atributo da Construção Rápida: onde pôr o maior valor de habilidade, ou o segundo.
 */
export type QuickBuildAbility = {
  ability: AbilityScore
  /** A condição do livro para esta opção, com as palavras dele, quando a classe tem mais de uma. */
  when?: string
  /**
   * A subclasse que o livro liga a esta opção ("se você planeja adotar o arquétipo marcial
   * Cavaleiro Arcano"). A opção só vale para quem segue essa subclasse; com ela já escolhida, é a
   * sugestão (`getQuickBuildOptions`).
   */
  subclass?: string
}

/**
 * A Construção Rápida de uma classe: "onde colocar seus maiores valores de habilidade, um
 * antecedente interessante para a classe e magias iniciais" (PHB p. 11). Cada classe do cap. 3 tem
 * a sua; a digitalização está em `docs/regras-construcao-rapida.md`.
 */
export type QuickBuild = {
  classId: string
  /** A página impressa da seção. */
  page: number
  /** As linhas do extrato do livro, do título ao fim do texto. */
  bookLines: [number, number]
  /** Onde pôr o maior valor de habilidade. */
  highest: QuickBuildAbility[]
  /** Onde pôr o segundo maior. */
  second: QuickBuildAbility[]
  /** O que o texto diz além das opções: o patrulheiro que luta com duas armas. */
  note?: string
  /** O antecedente sugerido. */
  background: string
  /** Os truques sugeridos. */
  cantrips: string[]
  /** As magias de 1º nível sugeridas; no mago, as que vão ao grimório. */
  spells: string[]
}
