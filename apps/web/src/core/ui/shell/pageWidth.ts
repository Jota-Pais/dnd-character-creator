/**
 * A largura da página no computador (DESIGN.md, Layout). `column`: a coluna de até 40rem da galeria e
 * das etapas. `wide`: a do que se divide em colunas (o jogo, o criador com a lista de etapas ao lado),
 * ponto de partida que a C6 confere. No celular, as duas ocupam a tela.
 */
export type PageSize = 'column' | 'wide'

/** A largura da `Page`, com a margem de 16 px de cada lado dentro dela. */
export const PAGE_WIDTH: Record<PageSize, string> = {
  column: 'md:max-w-160',
  wide: 'md:max-w-3xl lg:max-w-5xl',
}

/**
 * A largura do conteúdo da barra de baixo que acompanha a página no computador (o "Novo personagem"
 * da galeria, o rodapé do criador): a da página menos a margem de 16 px de cada lado, que a barra
 * também tem. O fundo e o filete da barra vão de ponta a ponta; os botões ficam alinhados ao conteúdo.
 */
export const BAR_CONTENT_WIDTH: Record<PageSize, string> = {
  column: 'md:max-w-152',
  wide: 'md:max-w-184 lg:max-w-248',
}

/**
 * A moldura da página larga com as abas na lateral (o jogo no computador): a coluna das abas (5,5rem,
 * o `Tabs` em `side`) mais a página `wide`, centradas juntas. O topo usa a mesma largura (`frame` da
 * `TopBar`), para a barra e os vitais ficarem alinhados com a coluna e a página embaixo.
 */
export const SIDE_TABS_FRAME = 'md:max-w-214 lg:max-w-278'
