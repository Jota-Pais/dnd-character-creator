import type { OrdemElement } from '@rpg/rules/systems/ordem/types/ritual'

/**
 * Uma linha do texto inteiro: o rótulo em negrito ("Pré-requisito:", "NEX 40% · Técnica Secreta."),
 * o elemento, com o ícone e o nome (`ElementLabel`), e o texto.
 */
export interface ReadingLine {
  label?: string
  element?: OrdemElement
  text?: string
}

/**
 * O texto inteiro de uma opção (o poder de classe, o poder paranormal, a trilha), para a folha do
 * "Ler": a lista corta o texto, e a folha o mostra sem sair da etapa.
 */
export interface ReadingView {
  title: string
  lines: ReadingLine[]
}
