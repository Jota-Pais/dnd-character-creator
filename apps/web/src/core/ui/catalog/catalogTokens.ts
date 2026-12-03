/**
 * Os tokens que o catálogo mostra (DESIGN.md: Colors, Typography, Shapes e Elevation), com o uso de
 * cada um. As classes vão por extenso, porque o Tailwind só gera a classe que acha escrita no
 * código. Os valores não moram aqui: a página os lê do tema, no navegador.
 */

/** As superfícies em que o texto e o gráfico são medidos. */
const SURFACES = ['canvas', 'surface', 'raised'] as const
const TEXT = { over: SURFACES, min: 4.5 }
const GRAPHIC = { over: SURFACES, min: 3 }

export interface CatalogColor {
  token: string
  /** A classe da amostra, por extenso. */
  swatch: string
  use: string
  /** Os fundos em que a cor é medida e o mínimo: 4,5:1 no texto; 3:1 em borda, barra e emblema. */
  measure?: { over: readonly string[]; min: number }
}

export const COLOR_GROUPS: readonly { title: string; colors: readonly CatalogColor[] }[] = [
  {
    title: 'Superfícies e linhas',
    colors: [
      { token: 'sunken', swatch: 'bg-sunken', use: 'fundo de campo' },
      { token: 'canvas', swatch: 'bg-canvas', use: 'fundo da tela, das barras fixas e das abas' },
      { token: 'surface', swatch: 'bg-surface', use: 'cartão, opção, bloco de número' },
      { token: 'raised', swatch: 'bg-raised', use: 'folha, menu, diálogo; o trilho da barra de PV' },
      { token: 'line', swatch: 'bg-line', use: 'divisória, borda de cartão e de opção' },
      { token: 'line-strong', swatch: 'bg-line-strong', use: 'borda de controle e o filete do ornamento', measure: GRAPHIC },
    ],
  },
  {
    title: 'Texto',
    colors: [
      { token: 'ink', swatch: 'bg-ink', use: 'texto', measure: TEXT },
      { token: 'ink-muted', swatch: 'bg-ink-muted', use: 'texto secundário: a linha da opção, a descrição', measure: TEXT },
      { token: 'ink-faint', swatch: 'bg-ink-faint', use: 'metadado, rótulo de dado, aba não selecionada', measure: TEXT },
    ],
  },
  {
    title: 'Destaque e estados',
    colors: [
      { token: 'accent', swatch: 'bg-accent', use: 'ação principal, seleção, foco, aba aberta, a Ajuda', measure: TEXT },
      { token: 'accent-hover', swatch: 'bg-accent-hover', use: 'o botão principal sob o ponteiro' },
      { token: 'on-accent', swatch: 'bg-on-accent', use: 'texto e visto sobre o dourado', measure: { over: ['accent', 'accent-hover'], min: 4.5 } },
      { token: 'danger', swatch: 'bg-danger', use: 'dano, erro, excluir, PV baixo', measure: TEXT },
      { token: 'success', swatch: 'bg-success', use: 'cura, feito, contador completo, PV alto', measure: TEXT },
      { token: 'warning', swatch: 'bg-warning', use: 'pendência, contador incompleto, PV médio', measure: TEXT },
      { token: 'info', swatch: 'bg-info', use: 'dica, magia', measure: TEXT },
      { token: 'inverse-accent', swatch: 'bg-inverse-accent', use: 'o "Desfazer" no aviso, que tem fundo claro', measure: { over: ['ink'], min: 4.5 } },
      { token: 'ordem', swatch: 'bg-ordem', use: 'o emblema do Ordem; nunca texto', measure: GRAPHIC },
    ],
  },
  {
    title: 'Derivados',
    colors: [
      { token: 'accent-soft', swatch: 'bg-accent-soft', use: 'o dourado a 12%: a faixa da Ajuda' },
      { token: 'warning-soft', swatch: 'bg-warning-soft', use: 'o laranja a 12%: o aviso de pendência' },
      { token: 'success-soft', swatch: 'bg-success-soft', use: 'o verde a 12%: o selo "feito"' },
      { token: 'scrim', swatch: 'bg-scrim', use: 'o sunken a 72%: a cortina atrás da folha e do diálogo' },
    ],
  },
]

export interface CatalogTypeRole {
  role: string
  /** A fonte, o tamanho, a entrelinha e o peso, como na tabela do DESIGN.md. */
  spec: string
  className: string
  sample: string
  use: string
}

export const TYPE_ROLES: readonly CatalogTypeRole[] = [
  { role: 'display', spec: 'Cormorant 30 / 1 · 600', className: 'font-title text-display font-semibold tabular-nums lining-nums', sample: '27 / 34', use: 'o PV no topo do jogo; o nome na ficha pronta' },
  { role: 'title', spec: 'Cormorant 26 / 1,2 · 600', className: 'font-title text-title font-semibold', sample: 'Escolha a classe', use: 'o título da página ou da etapa' },
  { role: 'title-bar', spec: 'Cormorant 22 / 1,2 · 600', className: 'font-title text-title-bar font-semibold', sample: 'Personagens', use: 'a barra do topo' },
  { role: 'heading', spec: 'Cormorant 20 / 1,2 · 600', className: 'font-title text-heading font-semibold', sample: 'Borin Martelo-de-Pedra', use: 'folha, diálogo, a etapa no cabeçalho do criador' },
  { role: 'stat', spec: 'Cormorant 22 / 1,1 · 600', className: 'font-title text-stat font-semibold tabular-nums lining-nums', sample: '16', use: 'o valor do bloco de número (CA, PV máximo)' },
  { role: 'body', spec: 'Inter 16 / 1,5 · 400', className: 'text-body', sample: 'Você tem proficiência com armaduras leves e médias e com escudos.', use: 'texto corrido, campo' },
  { role: 'lead', spec: 'Inter 15 / 1,5 · 400', className: 'text-lead text-ink-muted', sample: 'A classe diz o que você faz melhor em combate.', use: 'a linha sob o título da página' },
  { role: 'button', spec: 'Inter 15 / 1,25 · 500', className: 'text-button font-medium', sample: 'Continuar', use: 'botões; 600 no principal' },
  { role: 'small', spec: 'Inter 14 / 1,5 · 400', className: 'text-small text-ink-muted', sample: 'Falta: escolher 1 perícia', use: 'a linha da opção, nota, aviso' },
  { role: 'meta', spec: 'Inter 13 / 1,4 · 400', className: 'text-meta text-ink-faint tabular-nums', sample: '4 de 9', use: 'o contador, a sublinha da jogada' },
  { role: 'eyebrow', spec: 'Inter 12 / 1,4 · 600, maiúsculas', className: 'text-eyebrow uppercase text-ink-faint', sample: 'Ficha pronta', use: 'o rótulo acima do título' },
  { role: 'tab', spec: 'Inter 12 / 1,25 · 500', className: 'text-tab font-medium', sample: 'Ações', use: 'o rótulo da aba e do bloco de número' },
]

export const RADII: readonly { token: string; className: string; size: string; use: string }[] = [
  { token: 'chip', className: 'rounded-chip', size: '6 px', use: 'o selo e o chip de valor' },
  { token: 'control', className: 'rounded-control', size: '10 px', use: 'o botão, o campo e o bloco de número' },
  { token: 'card', className: 'rounded-card', size: '14 px', use: 'o cartão, a opção, o menu, o diálogo e o aviso' },
  { token: 'sheet', className: 'rounded-sheet', size: '18 px', use: 'o topo da folha' },
  { token: 'full', className: 'rounded-full', size: 'pílula', use: 'a Ajuda, os chips do jogo, a barra de PV e a chave' },
]

export const SHADOWS: readonly { token: string; className: string; use: string }[] = [
  { token: 'sheet', className: 'shadow-sheet', use: 'a folha' },
  { token: 'pop', className: 'shadow-pop', use: 'o menu e o aviso' },
  { token: 'dialog', className: 'shadow-dialog', use: 'o diálogo' },
]
