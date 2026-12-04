/**
 * O selo "Boa para começar" da Ajuda do criador (`docs/ux/arquitetura.md`): com a Ajuda ligada, estas
 * classes vêm primeiro na lista, com o selo. É escolha do app, não do livro: o PHB não diz quais são
 * as mais simples. Por isso mora no site, fora do motor, que só tem regra.
 */
export const BEGINNER_CLASSES: ReadonlySet<string> = new Set(['barbarian', 'fighter', 'rogue', 'paladin'])

/**
 * As raças com o selo, para quem chega à etapa Raça sem a classe ("Deixar para depois" na Classe).
 * Com a classe escolhida, a Ajuda destaca outra coisa: o que cada raça soma nos atributos que a
 * Construção Rápida da classe sugere.
 */
export const BEGINNER_RACES: ReadonlySet<string> = new Set(['dwarf', 'halfling', 'human', 'half-orc'])
