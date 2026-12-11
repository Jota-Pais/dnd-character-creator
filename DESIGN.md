---
version: alpha
name: Grimório
description: >
  O padrão do redesenho Grimório (desde 2026-11-26). Um tema só, escuro: a paleta Grafite,
  um cinza quase neutro em que só o dourado tem cor. Títulos em Cormorant Garamond e o resto
  em Inter. A referência é o protótipo v5 (scripts/ux/prototipo/), aprovado pelo dono.

colors:
  sunken: "#0B0C0F"
  canvas: "#111315"
  surface: "#191B1D"
  raised: "#212326"
  line: "#333437"
  line-strong: "#707175"
  ink: "#EAEBED"
  ink-muted: "#B4B6B9"
  ink-faint: "#97989B"
  accent: "#E4AF4D"
  accent-hover: "#F3C065"
  on-accent: "#111315"
  danger: "#ED7665"
  success: "#7CC58C"
  warning: "#E79551"
  info: "#86B7E1"
  inverse-accent: "#7B5100"
  ordem: "#CA564D"
  paper: "#FFFFFF"
  print-ink: "#1C1D1F"
  print-muted: "#4A4C50"
  print-faint: "#66686C"
  print-line: "#B7B9BC"
  primary: "{colors.accent}"
  neutral: "{colors.canvas}"
  on-surface: "{colors.ink}"

typography:
  display:
    fontFamily: Cormorant Garamond
    fontSize: 30px
    fontWeight: 600
    lineHeight: 1
  title:
    fontFamily: Cormorant Garamond
    fontSize: 26px
    fontWeight: 600
    lineHeight: 1.2
  title-bar:
    fontFamily: Cormorant Garamond
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.2
  heading:
    fontFamily: Cormorant Garamond
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.2
  stat:
    fontFamily: Cormorant Garamond
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.1
  body:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  lead:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.25
  small:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  meta:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.4
  eyebrow:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: 0.08em
  tab:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.25

rounded:
  chip: 6px
  control: 10px
  card: 14px
  sheet: 18px
  full: 9999px

spacing:
  xs: 4px
  sm: 8px
  md: 12px
  card: 14px
  page: 16px
  section: 18px
  xl: 24px
  xxl: 32px

components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    height: 44px
    padding: 16px
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
    textColor: "{colors.on-accent}"
  button-secondary:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    height: 44px
    padding: 16px
  button-danger:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.danger}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    height: 44px
    padding: 16px
  icon-button:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.control}"
    size: 44px
  option:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.card}"
    padding: 14px
  pick:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.small}"
    rounded: "{rounded.control}"
    height: 44px
    padding: 12px
  field:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    height: 48px
    padding: 14px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: 14px
  stat:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.stat}"
    rounded: "{rounded.control}"
    padding: 8px
  badge:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.tab}"
    rounded: "{rounded.chip}"
    padding: 8px
  badge-suggested:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.tab}"
    rounded: "{rounded.chip}"
    padding: 8px
  badge-info:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.info}"
    typography: "{typography.tab}"
    rounded: "{rounded.chip}"
    padding: 8px
  counter:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.warning}"
    typography: "{typography.meta}"
  counter-done:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.success}"
    typography: "{typography.meta}"
  divider:
    backgroundColor: "{colors.line}"
    height: 1px
  ornament:
    backgroundColor: "{colors.line-strong}"
    height: 1px
    width: 160px
  emblem-dnd:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.accent}"
    rounded: "{rounded.full}"
    size: 36px
  emblem-ordem:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ordem}"
    rounded: "{rounded.full}"
    size: 36px
  sheet:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: 16px
  menu:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: 6px
  dialog:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: 18px
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.canvas}"
    typography: "{typography.small}"
    rounded: "{rounded.control}"
    padding: 14px
  tab:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-faint}"
    typography: "{typography.tab}"
    height: 56px
  tab-selected:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.accent}"
  meter:
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.full}"
    height: 8px
---

# DESIGN.md — Grimório

> **Estado.** Este é o padrão da construção do redesenho (Fase C, no branch `grimorio`). A `main` segue com o padrão anterior até a publicação, que é feita de uma vez (Fase D). O padrão anterior é o "grimório de pergaminho", com Cinzel, Lora e ouro sobre marrom, e fica no histórico do git.
>
> - As decisões estão no CLAUDE.md, em "Redesenho em curso: Grimório".
> - A pesquisa e o desenho estão em `docs/ux/`.
> - **O protótipo v5** (`scripts/ux/prototipo/template.html`) é a referência visual. Na dúvida, vale o que ele faz.
>
> O front matter segue o formato do `@google/design.md`. O `npx @google/design.md lint DESIGN.md` passa sem erro e com um aviso, o do contraste do emblema do Ordem (3,7:1). O lint mede todo par como texto, mas o emblema é gráfico, e para gráfico o mínimo é 3:1 (WCAG 1.4.11).

## Overview

O Grimório cria fichas de RPG de mesa e é a ficha durante o jogo. Os sistemas são o D&D 5e e o Ordem Paranormal. O visual é o "Grimório refinado, mais minimalista" que o dono pediu:
- um tema só, escuro;
- um destaque só, o dourado;
- serifa só no título;
- nada animando parado.

### Princípios

1. **Pouco por tela.** Cada tela tem:
   - uma ação principal;
   - até três tamanhos de texto além do título;
   - um destaque.

   O resto vai para uma folha ou para um "ver mais".
2. **Tela limpa, ajuda opcional.** A "Ajuda" começa desligada, e sem ela não há selo, sugestão nem destaque. Ligada, ela ajuda a escolher a partir do que já foi escolhido, sempre com uma conta feita com os números do livro e com a página.
3. **Escolheu, vê só o escolhido.** Depois da escolha, o catálogo dá lugar à opção escolhida, com "Trocar".
4. **O fixo é texto; a escolha tem marcador e contador.**
   - O que a pessoa já tem é texto simples, com rótulo e valor.
   - O que é para escolher tem marcador: círculo quando é uma opção, quadrado quando são várias.
   - O título do grupo tem o contador ("escolha 2", "feito").
5. **Nunca bloquear sem dizer por quê.** O motivo fica escrito na tela, nunca só num `title` ou ao passar o mouse. Resolver leva um toque: o "Continuar" abre "Falta nesta etapa".
6. **Efeito raro e forte.** Só se mexe o que explica uma mudança (ver Motion). O único momento alto é o selo da ficha pronta.
7. **Um app, dois sistemas.** O sistema muda só o emblema: o d20 dourado do D&D e o sigilo carmim do Ordem. As telas, os componentes e as cores são os mesmos.

## Colors

O tema é um só, escuro. A base é uma escada de claridade em OKLCH, com matiz 265 e croma 0,006, o que a deixa quase neutra. O destaque é o dourado, oklch(0,785 0,13 80). A escolha entre as seis paletas candidatas está em `docs/ux/README.md`, no passo B5.

**Uma camada só, de função.** Com um tema só, uma escala crua (cinza-100 a 900) só serviria para alimentar os tokens. Por isso os componentes usam só os nomes abaixo. No app, cada token é `--color-<token>` no `@theme` do `apps/web/src/app/index.css`, e as classes saem dele (`bg-surface`, `text-ink-muted`, `border-line-strong`).

| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `sunken` | #0B0C0F | fundo de campo | — |
| `canvas` | #111315 | fundo da tela, das barras fixas e das abas | — |
| `surface` | #191B1D | cartão, opção, bloco de número | — |
| `raised` | #212326 | folha, menu, diálogo; o trilho da barra de PV | — |
| `line` | #333437 | divisória, borda de cartão e de opção | — |
| `line-strong` | #707175 | borda de controle (botão, campo, marcador vazio, chave) e o filete do ornamento | 3,2 a 4,0:1 |
| `ink` | #EAEBED | texto | 13,2 a 16,4:1 |
| `ink-muted` | #B4B6B9 | texto secundário: a linha da opção, a descrição, o `lead` | 7,8 a 9,6:1 |
| `ink-faint` | #97989B | metadado, rótulo de dado, aba não selecionada, ícone em repouso | 5,5 a 6,8:1 |
| `accent` | #E4AF4D | ação principal, seleção, foco, aba aberta, a Ajuda | 7,9 a 9,8:1 |
| `accent-hover` | #F3C065 | o botão principal sob o ponteiro | 9,4 a 11,7:1 |
| `on-accent` | #111315 | texto e visto sobre o dourado | 9,3:1 (11,1:1 no hover) |
| `danger` | #ED7665 | dano, erro, excluir, PV baixo | 5,5 a 6,9:1 |
| `success` | #7CC58C | cura, feito, contador completo, PV alto | 7,7 a 9,5:1 |
| `warning` | #E79551 | pendência, contador incompleto, PV médio | 6,6 a 8,2:1 |
| `info` | #86B7E1 | dica, magia | 7,4 a 9,2:1 |
| `inverse-accent` | #7B5100 | o "Desfazer" no aviso, que tem fundo claro | 5,8:1 sobre `ink` |
| `ordem` | #CA564D | o emblema do Ordem | 3,7 a 4,6:1 |

**Como ler o contraste.** A faixa vai do token sobre `raised` (o pior caso) ao token sobre `sunken` (o melhor). O mínimo exigido (WCAG 2.2, critérios 1.4.3 e 1.4.11) é:
- 4,5:1 para texto;
- 3:1 para borda de controle, barra de PV e emblema.

**Derivados.** Saem por `color-mix` e não têm valor próprio:
- `accent-soft`, `warning-soft` e `success-soft` são a cor de estado a 12% sobre transparente. Servem de fundo para a faixa da Ajuda, o aviso de pendência e o selo "feito".
- `scrim` é o `sunken` a 72%, a cortina atrás da folha e do diálogo.

**Regras**
- **Texto só em `ink`, `ink-muted` ou `ink-faint`.** A exceção é a cor de estado quando o texto é o próprio estado ("Falta: escolher 1 perícia", "feito"). Nunca branco puro nem preto puro.
- **O dourado é função, não enfeite.** Ele marca:
  - a ação principal;
  - a seleção e o foco;
  - a aba aberta;
  - a Ajuda ligada;
  - o emblema do D&D e o selo.

  Cada tela tem um destaque só.
- **O botão principal tem a mesma cor em toda tela e etapa.** Nada de cor por classe, raça ou sistema.
- **A cor nunca vem sozinha.** Todo estado vem com texto ou ícone: o contador diz "escolha 2", e a barra de PV tem o número.
- **`ordem` nunca é texto,** porque dá só 3,7:1 sobre `raised`. É só o emblema.
- **Fora do `@theme`, nada de hex, `rgb()` ou cor do Tailwind.** Dois testes cobram isso:
  - o teste de cores do tema (`themeColors.test.ts`) confere que toda classe de cor existe;
  - o teste de contraste confere cada par desta tabela.
- **A ficha impressa** tem cores próprias (C7): a tinta sobre o papel branco, que sai bem também numa impressora preto e branco. São o `paper` (#FFFFFF), a `print-ink` (#1C1D1F), a `print-muted` (#4A4C50), a `print-faint` (#66686C) e a `print-line` (#B7B9BC, o filete fino). As três tintas de texto passam de 4,5:1 sobre o papel, e o teste de contraste cobra. As letras da folha são as `sheet-*` (`sheet-name`, `sheet-stat`, `sheet-body`, `sheet-small`, `sheet-heading`, `sheet-entry` e `sheet-label`), menores que as da tela, como numa ficha de papel; o nome delas não começa com `print-`, porque o teste de cor tomaria o tamanho por cor. A hierarquia da folha (ajuste da C7, a pedido do dono: "tudo o mesmo tipo de texto cansa os olhos") vem do livro: o título da seção na Cormorant, em versalete e negrito (`sheet-heading`, 16 px), com o filete; o título do verbete, a magia ou o ritual, na Cormorant (`sheet-entry`, 17 px); a linha do tipo em itálico; os rótulos em negrito; e o texto no corpo (`sheet-body`, 12 px). A zebra das tabelas é a `print-line` a 20%, e a folha imprime o fundo mesmo com os gráficos de fundo desligados (`print-color-adjust: exact`).

## Typography

São duas famílias, servidas pelo próprio site (fontsource, woff2, só o latim). O service worker as guarda para o app abrir sem rede. O protótipo usa o Google Fonts só por ser uma página solta.
- **Cormorant Garamond 600:** títulos e números grandes. É a voz do livro.
- **Inter, de 400 a 600:** todo o resto (texto, botão, campo, aba, rótulo).

| Papel | Fonte | Tamanho / entrelinha | Peso e cor | Onde |
|---|---|---|---|---|
| `display` | Cormorant | 30 / 1 | 600 | o PV no topo do jogo; o nome na ficha pronta |
| `title` | Cormorant | 26 / 1,2 | 600 | o título da página ou da etapa ("Escolha a classe", "Guerreiro") |
| `title-bar` | Cormorant | 22 / 1,2 | 600 | a barra do topo ("Personagens"; no jogo, o nome do personagem) |
| `heading` | Cormorant | 20 / 1,2 | 600 | folha, diálogo, a etapa no cabeçalho do criador |
| `stat` | Cormorant | 22 / 1,1 | 600 | o valor do bloco de número (CA, PV máximo, deslocamento); o PV no topo encolhido do jogo |
| `body` | Inter | 16 / 1,5 | 400; 600 no nome da opção e no título do grupo | texto corrido, campo |
| `lead` | Inter | 15 / 1,5 | 400, `ink-muted` | a linha sob o título da página |
| `button` | Inter | 15 / 1,25 | 500; 600 no principal | botões |
| `small` | Inter | 14 / 1,5 | 400, `ink-muted` | a linha da opção, nota, aviso, "Falta: …" |
| `meta` | Inter | 13 / 1,4 | 400, `ink-faint`; 600 no contador | "4 de 9", a sublinha da jogada |
| `section` | Inter | 13 / 1,4, maiúsculas, espaçamento de 0,08em | 600, `ink-faint` | o título de seção do jogo (`Section`: "CONDIÇÕES", "MAGO") |
| `eyebrow` | Inter | 12 / 1,4, maiúsculas, espaçamento de 0,08em | 600, `ink-faint` | o rótulo acima do título ("FICHA PRONTA"), o bloco da etapa do criador (`StepSection`) e a subseção do jogo, um `Section` dentro de outro ("TRUQUES" dentro do Mago) |
| `tab` | Inter | 12 / 1,25 | 500 | o rótulo da aba e do bloco de número, o selo |

No app, cada papel é `--text-<papel>` no `@theme`, com a entrelinha em `--text-<papel>--line-height`. As famílias são `--font-title` e `--font-sans`.

**Regras**
- **A raiz volta a 16 px** (`html { font-size: 100% }`) e os tamanhos ficam em rem. Assim, quem aumenta a fonte no aparelho aumenta tudo.
- **Serifa só em título e número grande,** nunca em botão, aba, rótulo ou texto corrido. Fora de `core/ui`, a serifa só entra por componente: o lint proíbe a classe `font-title`.
- **Nenhum peso fino.** A Inter vai de 400 para cima, e a Cormorant é sempre 600.
- **Número que muda ou que se compara** usa algarismos tabulares e alinhados (`tabular-nums lining-nums`). Vale para PV, CA, modificador, contador e fórmula.
- **Campo com 16 px no mínimo.** Abaixo disso, o iPhone dá zoom ao focar.
- **Texto de regra** tem até ~70 caracteres por linha e `hyphens: auto`, sobre o `lang="pt-BR"` da página.
- **No máximo três tamanhos de texto por tela,** além do título.

## Layout

**Celular primeiro, numa coluna.** O protótipo desenha a 390 × 844 e confere a 360 × 640.

**Espaçamento**
- A margem da página é de 16 px.
- Entre os blocos da página ficam 18 px; entre os itens de uma lista, 8 px.
- Dentro de cartão e de opção, de 12 a 14 px.
- A grade é a de 4 px do Tailwind, com os meios-passos (6, 10, 14 e 18) nos espaços internos.

**Barras fixas**
- No topo fica a barra da tela, com 56 px no mínimo. No criador, ela é o cabeçalho com a etapa, o progresso, a Ajuda e o fechar.
- Embaixo fica o rodapé do criador ("Falta: …", Voltar e Continuar) ou as abas do jogo, com 56 px.
- No computador, a barra do topo vai de ponta a ponta; no jogo, o conteúdo dela (a barra e os vitais) fica na largura das abas e da página juntas (`frame` da `TopBar`), com o fundo e o filete de ponta a ponta. A de baixo, com o fundo e o filete de ponta a ponta, alinha os botões à largura da página: o "Novo personagem" na coluna, o rodapé do criador na larga (`BAR_CONTENT_WIDTH`, em `core/ui/shell/pageWidth.ts`).
- Tudo soma a área segura (`env(safe-area-inset-*)`).

**O foco nunca fica atrás de uma barra fixa.** O `scroll-padding` da página é a altura das barras mais 8 px de folga. Quem mede é a casca (`AppShell`), com a mesma conta que o jogo usa nos vitais (`useStickyBar`).

**No computador** (a partir do `md`, 768 px; ponto de partida, conferido na construção)
- **Coluna:** a mesma, centrada, com até 40rem (640 px) na galeria e nas etapas.
- **Criador:** a lista de etapas fica na lateral, sempre à vista, e o catálogo mostra o detalhe à direita.
- **Jogo:** as abas vão para a lateral, numa coluna de 5,5rem presa logo abaixo do topo e antes da página na ordem do Tab. A coluna e a página ficam centradas juntas (`SIDE_TABS_FRAME`, em `pageWidth.ts`: 53,5rem no `md`, 69,5rem no `lg`), na largura do topo, e o conteúdo das abas se divide em colunas. A barra existe uma vez só (os ids das abas são únicos): a tela a muda de lugar pelo `useMediaQuery` (`core/utils`), na largura do `md`.

A fonte é a seção 2 de `docs/ux/arquitetura.md`. O layout de computador entra só com `md:` e `lg:`, e abaixo do `md` nada muda.

**A folha** sobe de baixo no celular e ocupa até 86% da altura. No computador, ela fica centrada, com até 32rem (512 px).

## Elevation

- **Quanto mais alta a superfície, mais clara ela é:**
  1. `sunken` (campo);
  2. `canvas` (tela);
  3. `surface` (cartão);
  4. `raised` (folha, menu, diálogo).

  A separação vem da claridade e da borda de 1 px, não da sombra.
- **Sombra só no que flutua,** em três níveis. No app, eles ficam no `@theme` como `--shadow-sheet`, `--shadow-pop` e `--shadow-dialog`.

  | Nível | O que flutua | Sombra |
  |---|---|---|
  | `sheet` | a folha | `0 -12px 40px`, preto a 50% |
  | `pop` | o menu e o aviso | `0 12px 32px`, preto a 50% |
  | `dialog` | o diálogo | `0 16px 48px`, preto a 60% |
- **A cortina** (`scrim`) cobre a tela atrás da folha e do diálogo. O menu não tem cortina.
- **Camadas (z):**

  | z | Camada |
  |---|---|
  | 0 | o conteúdo |
  | 20 | as barras fixas: topo, rodapé e vitais |
  | 25 | as abas |
  | 30 | o aviso |
  | 40 | a folha, o diálogo e a cortina |
  | 50 | o menu |
  | 60 | a capa da barra de status, no app de ponta a ponta |

## Shapes

**Raio por papel**

| Raio | Onde |
|---|---|
| 6 px (`chip`) | o selo e o chip de valor |
| 10 px (`control`) | o botão, o campo e o bloco de número. O item de menu tem 8 px, concêntrico com o menu |
| 14 px (`card`) | o cartão, a opção, o menu, o diálogo e a faixa de aviso |
| 18 px (`sheet`) | o topo da folha |

**Formas redondas**
- **Pílula** (`full`): só o botão da Ajuda, os chips do topo do jogo, a barra de PV e a chave.
- **Círculo:** só o avatar e o marcador de opção única.

**Marcador**
- Círculo de 20 px para uma opção (rádio).
- Quadrado de raio 5 px para várias (caixa).
- No `Pick`, o marcador tem 18 px.

**Borda**
- 1 px em tudo: `line` no que só separa, `line-strong` no que se toca.
- 2 px só no marcador e na opção sugerida pela Ajuda.

**Ornamento.** Um filete de `line-strong` com o losango ◆ no meio. No máximo um por tela, na ficha pronta.

## Motion

Só o que explica uma mudança se mexe, uma vez. Nada fica animando parado.

| Momento | Duração | Curva | O quê |
|---|---|---|---|
| O marcador acende | 320 ms | ease-out | um anel dourado sai do marcador e some |
| A folha sobe | 240 ms | `cubic-bezier(.05, .7, .1, 1)` (a entrada enfática do Material 3) | sobe 24 px, a partir de 40% de opacidade |
| A chave liga | 200 ms | ease-out | a bolinha corre 18 px |
| A barra de progresso e a de PV | 300 ms | ease-out | crescem |
| O selo da ficha pronta | 700 ms | `cubic-bezier(.2, 0, 0, 1)` | carimba: escala 1,6 → 0,94 → 1, com giro de −12° → 2° → 0 |
| Dano, cura e os 20 e 1 naturais | as do jogo de hoje | — | o número pisca e o dado entra (`hp-flash`, `roll-in`, `nat20`, `nat1`). Revistas na C6 |

**Regras**
- **Tempos:** o retorno pequeno leva ~100 ms; a folha e a etapa, de 200 a 300 ms. Nada passa de 400 ms, fora o selo. A saída é mais curta que a entrada, e nada é linear.
- **Só `transform` e `opacity`.** A barra cresce por `scaleX`, a partir da esquerda. O anel do marcador é um pseudo-elemento que cresce e some.
- **Tudo dentro de `prefers-reduced-motion: no-preference`** (no Tailwind, `motion-safe:`). Com movimento reduzido, fica só o estado final.
- **Nada em laço.** Nada fica animando parado. A marca d'água que girava saiu na limpeza (C8).

## Iconography

- **Lucide** (`lucide-react`), importado ícone a ícone (`import { X } from 'lucide-react'`):
  - traço de 1,5 a 1,8;
  - tamanhos de 18, 20 e 22 px;
  - a cor herdada do texto (`currentColor`).
- **Os ícones nossos,** no mesmo traço, ficam em `core/ui/icons`:
  - a marca do Grimório (um livro com o losango na capa);
  - o d20, emblema do D&D;
  - o sigilo, emblema do Ordem;
  - o selo da ficha pronta.
- **Ícone nunca sozinho.**
  - O botão só de ícone tem `aria-label` com o verbo ("Voltar", "Mais ações: Borin").
  - O ícone decorativo tem `aria-hidden`.
- **Nenhum emoji na interface.** Um teste procura.

## Components

Os componentes ficam em `apps/web/src/core/ui`, numa pasta por grupo desta seção (`actions/`, `fields/`, `choice/`, `content/`, `layers/`, `navigation/`, `creator/` e `shell/`), um arquivo por componente. Cada um tem:
- teste de comportamento;
- teste de acessibilidade (`axe-core`);
- uma página no catálogo (`/?catalogo`, só em desenvolvimento), com todos os estados.

O estado sai em ARIA (`aria-checked`, `aria-pressed`, `aria-selected`, `aria-disabled`) ou em `data-*` (`data-tone`, `data-band`), e o estilo lê dali. Nada de classe montada por estado. A coluna "Protótipo" aponta a classe do `template.html`.

### Ações

| Componente | Protótipo | Regra |
|---|---|---|
| `Button`: principal, secundário, fantasma, perigo; em bloco | `.btn` | <ul><li>44 px;</li><li>verbo no rótulo;</li><li>um principal por tela;</li><li>`aria-disabled` com o motivo à vista, nunca `disabled` sem explicação.</li></ul> |
| `IconButton` | `.icon-btn` | 44 × 44, com `aria-label` obrigatório |
| `LinkButton` | `.link` | Ação de texto em dourado ("Trocar de classe", "Alterar"), com 44 px de alvo |
| `ToggleButton` | `.help-btn` | `aria-pressed`. A Ajuda é uma pílula que fica dourada quando ligada |
| `CardButton` | `.opt` sem marcador | O cartão que age no toque, sem marcar nada: a folha "Novo personagem", com o emblema, o nome (o nome do botão) e a linha (a descrição), e a "Adicionar classe" da multiclasse |
| `Chip` | `.chip` | <ul><li>A pílula de 44 px do topo do jogo, com o tom em `data-tone`: neutro, `accent` (o efeito ligado), `warning` (a condição, a exaustão), `info` (a concentração) e `muted` (a suspensa, o efeito sem os benefícios).</li><li>Tocável, é um botão. O que liga e desliga (a inspiração) leva `aria-pressed`, com o nome fixo.</li><li>Com `icon`, um ícone de 16 px antes do texto: o "+" do "+ condição".</li><li>Com `action`, um segundo botão na mesma pílula: o "encerrar" da concentração.</li></ul> |
| `FavoriteToggle` | `.star` | A estrela dos favoritos: 44 × 44, `aria-pressed` e o nome fixo ("Favorito: Furtividade"). Dourada e cheia quando marcada. O toque não leva o foco a lugar nenhum |
| `SlotToggle` | `.turn button` | <ul><li>A casa do turno: o botão de 52 px que marca e desmarca, com `aria-pressed`. Usada, fica riscada, no fundo `raised` e em `ink-faint`; o rótulo não muda.</li><li>O rótulo curto à vista ("Bônus", que cabe quatro por linha a 360 px) e o nome por extenso no `aria-label`, começando pelo que se vê ("Ação bônus: livre", "Movimento: 9 m, com Disparada"). A linha de baixo diz o que resta ("9 m", "+1").</li><li>O toque não leva o foco a lugar nenhum.</li></ul> |

### Campos

| Componente | Protótipo | Regra |
|---|---|---|
| `Field`, com `TextField`, `NumberField`, `SearchField` e `TextAreaField` | `input`, `textarea.field`, `.field-label` | <ul><li>Rótulo à vista.</li><li>A dica e o erro vão por `aria-describedby`, numa região montada vazia.</li><li>48 px de altura e 16 px de texto.</li><li>O `NumberField` aceita "−7" e "+5" (`normalizeMinus`).</li></ul> |
| `NumberStepperField` | — | <ul><li>O número que se digita ou se acerta de um em um: o "−", a caixa e o "+" (a quantidade e o modificador do rolador livre).</li><li>Quem usa lê o número do texto e passa o que vale agora; no limite, o botão se apaga e fica com o foco.</li><li>O número que o "−" e o "+" deixam é dito numa região viva; o digitado, não.</li></ul> |
| `Switch` | `.switch` | `role="switch"`, com 46 × 28 dentro de uma linha de 48 px |
| `FilePicker` | — | O `<input type="file">` escondido, aberto por um botão ou um item de menu ("Importar ficha") pelo `pickFile`, que no APK marca a ida ao seletor do Android |
| `SegmentedControl` | — | Uma escolha de dois ou três lados: "Entrar \| Criar conta"; Dano, Cura e PV temporários, na folha de PV; e Normal, Vantagem e Desvantagem, a circunstância da mesa na receita |

### Escolha

| Componente | Protótipo | Regra |
|---|---|---|
| `Option` | `.opt` | A linha inteira é o controle: `role="radio"` ou `role="checkbox"`, com `aria-checked`. Mostra o marcador, o nome e uma linha. O que fica ao lado (`end`, o "Ler" de cada magia, que abre o texto numa folha) vem fora do botão: não entra no nome nem marca nada |
| `Pick` | `.pick` | A escolha curta (perícia, idioma, ferramenta): o mesmo marcador, numa pílula de 44 px |
| `ChoiceGroup` | `.group`, `.group-head`, `.counter` | <ul><li>O título do grupo e o contador: "escolha 2" em `warning`, "feito" em `success` e, com escolha a mais (a ficha antiga), "desmarque 1" em `warning`. Cheia com uma marcada que não vale (`needsChange`: o estilo repetido), "trocar".</li><li>As setas movem a escolha no grupo de rádio, como na WAI-ARIA. Onde marcar muda a tela (o catálogo que vira o escolhido, a seção que fecha ao se completar), elas só levam o foco (`activation="manual"`), e quem marca é o toque, o Enter ou o Espaço (WCAG 3.2.2).</li><li>A opção bloqueada diz o motivo à vista. Nas pílulas, o motivo repetido vem numa linha só, embaixo do grupo.</li><li>Cheia a escolha de caixa, `limitReason` bloqueia as livres com um motivo só, embaixo do título ("Já são 2: desmarque uma para trocar.").</li><li>Quando a etapa ou a seção já diz o que se escolhe, o grupo fica sem título à vista e leva o nome em `label`. Sem título, o contador não aparece (quem está em cima já diz o estado) e serve só ao `limitReason`.</li><li>A faixa da Ajuda ligada da escolha (`help`, um `Callout`) fica entre o título e as opções, como no protótipo.</li><li>A lista longa (as magias de todas as classes nos Segredos Mágicos) leva a busca em `toolbar`, logo antes das opções: as marcadas ficam no topo, e as achadas vêm depois, até um limite, com quantas faltam por extenso e a contagem numa região viva. Marcar não reordena a lista, para o foco não pular: as do topo só se refazem quando a busca muda. No criador do D&D, quem monta isso é o `SearchPicker`, com os textos da busca de cada lista (as magias, os talentos).</li></ul> |
| `ChoiceFocus` | `.focus-head` | O escolhido com "Trocar". "Trocar" volta à lista, com o foco no escolhido. O título vem no nível da tela (`headingLevel`, até o h5) e, dentro de uma seção (o talento de um incremento), no tamanho `heading` (`size`) |
| `useCatalogFocus` | — | O vaivém da lista e do escolhido (`ChoiceFocus`), nas etapas de catálogo dos dois sistemas e nas escolhas dentro delas (o talento de um incremento, o poder de um espaço). Ao abrir, a etapa não toma o foco; depois de um toque que troca a tela, o que entra no lugar o leva |
| `CollapsibleChoice` | — | <ul><li>A escolha numa seção que abre e fecha: as escolhas por nível do criador ("3º nível · Arquétipo Marcial"). O botão é o título, com o estado do contador e, embaixo, o escolhido.</li><li>A que falta começa aberta, e a feita, fechada. A que espera a vez (`queued`: outra escolha da etapa vem antes, nas etapas com um catálogo por espaço, como os rituais e os poderes do Ordem) começa fechada, com o estado no botão, e se abre quando chega a vez, se ainda faltar. O toque no botão a abre antes da vez, e passar a esperar não fecha a seção, que pode estar em uso.</li><li>Completar a escolha, ou trocar a marcada de uma já feita, fecha a seção e leva o foco ao botão dela; a que deixa de estar feita se abre. O foco também vai ao botão quando se perdeu: a troca confirmada num diálogo fecha a seção junto com ele, e o foco não volta à opção escondida.</li><li>Cheia com o que trocar (a opção sem o pré-requisito), o estado diz "trocar", e ela não fecha.</li><li>O grupo dentro dela vai sem título (`label`) e com `activation="manual"`. Com mais de um grupo (o talento de um incremento, com o +1 e as escolhas dele), cada um tem título, no h5.</li><li>Com mais de um grupo dentro, `pendingInside` deixa o conteúdo marcar o item exato que falta; fechada, a seção marca o botão.</li></ul> |
| `Stepper` | o nível | "−", o número e "+", com `aria-label` em cada botão. No limite, o botão se apaga, e o motivo fica à vista ao lado ("Até 4 níveis: o Bardo fica com pelo menos 1.") |
| `ToggleRow` | `.abil-name` | A linha que liga e desliga: a distribuição dos atributos por toque. A linha inteira é o botão, com 48 px, `aria-pressed`, o nome à esquerda e, à direita, o convite ("tocar") ou o valor. O nome não muda com o estado; o valor e o texto de fora (o final, na coluna ao lado) vão na descrição, e o que o toque fez quem diz é a região viva de quem usa |

### Conteúdo

| Componente | Protótipo | Regra |
|---|---|---|
| `Card` | `.card` | Fundo `surface`, borda `line`, 14 px de espaço interno |
| `Section` | `.group`, o `eyebrow` | O bloco de uma aba: o título em `section` (um cabeçalho de verdade, `h2` nas abas do jogo), o controle da seção ao lado ("Novo turno") e o conteúdo embaixo. Com `id` (o destino de um chip) ou `headingRef` (o controle da seção que some), o título recebe o foco pelo código, fora do Tab e com o anel do tema. Dentro de outro `Section`, o bloco é uma subseção, com o título um passo menor, no `eyebrow` (decisão do dono de 2026-12-10, para a hierarquia aparecer). A folha recomeça a contagem, porque os blocos dela são as seções da folha. No criador, os blocos não se aninham, e o `StepSection` fica no `eyebrow` |
| `GainList` | `.gain` | "Você ganha": rótulo e valor num `<dl>`, sem caixa nem marcador |
| `FeatureList` | `.feats` | As características; as dos próximos níveis vêm em `ink-muted` |
| `Callout` | `.callout`, `.help-banner` | A faixa de estado, com o título em negrito: a pendência em `warning`, a Ajuda em `accent` |
| `Note` | `.note` | A observação, com um filete à esquerda |
| `Badge` | `.badge`, `.tag-sug` | 12 px, com o tom por `data-tone`: neutro, `success` ou `warning`. O "Boa para começar" é dourado |
| `Stat` e `StatGrid` | `.stat`, `.stats` | Quatro por linha no celular, com o número em `stat` e o rótulo em `tab`. `sub` é a linha de baixo ("era 16"). Com `onOpen` (o topo do jogo), o bloco inteiro é um botão, com o nome em `openLabel` |
| `Meter` | `.meter` | `role="meter"` com o valor, o mínimo e o máximo. A cor vem de `data-band` (`ok`, `mid`, `low`) |
| `VitalMeter` | `.hp` | O PV do topo do jogo: o número em `display` (em `stat` com `compact`), o máximo, a `Meter` e as ações ("−" e "+"). O dano e a cura piscam o número (`flash`: `data-flash` `danger` ou `success`), com o pulso só em `motion-safe:`. Embaixo, as linhas de estado ("PV baixo", "Morrendo") |
| `UsesTrack` | — | As bolinhas de uso (espaços de magia, recursos). Cada uma é um botão de 44 px: a cheia gasta uma, e a vazia recupera uma, o toque que corrige. O saldo vai no nome do grupo e é anunciado quando muda |
| `BreakdownList` | — | O "de onde vem" de um número, parcela a parcela |
| `DiceResult` | — | <ul><li>O resultado dos dados do app (as receitas e o rolador livre do jogo), numa região viva que existe antes da primeira rolagem, com um nó novo a cada rolagem, para ser anunciado de novo.</li><li>O total na Cormorant, e os dados com os algarismos alinhados e o "−" de verdade no modificador negativo.</li><li>O 20 e o 1 naturais só no visual, e a animação só com `motion-safe:`. O "Copiar resultado" só aparece com a área de transferência.</li><li>O que é da jogada vem de quem a mostra: o "Crítico: " e a frase do 1 natural nas props, e o "Passou" dentro.</li></ul> |
| `Ornament` | `.ornament` | No máximo um por tela |
| `EmptyState` | `.empty` | Uma frase e a ação ("Criar meu primeiro personagem") |
| `Avatar` e `SystemEmblem` | `.avatar` | O emblema do sistema, na cor dele, com 36 px |
| `RollLine` | `.line` | A jogada na linha, com 52 px: o nome, a fórmula com algarismos tabulares e a sublinha. Tocar na linha abre a receita; o nome do botão é o nome com a fórmula, e a sublinha o descreve. `strong` põe o nome em negrito (a linha de ataque, a da aba Regras), e o que fica ao lado, fora do botão (`end`), é a estrela |
| `Term` | — | O jargão com a explicação ao lado, tirada do `glossary.ts`. Nunca só ao passar o mouse |

### Camadas

| Componente | Protótipo | Regra |
|---|---|---|
| `Sheet` | `.sheet` | <ul><li>Uma folha por vez: o passo seguinte abre dentro da mesma folha, nunca numa folha por cima, de dois jeitos. Quem é dono da tarefa troca o título e o conteúdo e passa `onBack` (a escolha do descanso; a lista e o detalhe do "Recebeu uma magia?", com o título e o `onBack` vindos de um gancho, e o foco de volta ao item de onde se veio num efeito de layout). Quem está dentro da folha abre um detalhe por cima do que está à vista com `useSheetSteps` (`push`, `pop` e `close`): a receita de uma magia, o "de onde vem" e o dano na receita. Fora de uma folha, `useSheetSteps()` é `null`, e o detalhe abre na folha da tela.</li><li>O passo de cima dá o título e o "←", com o nome que diz para onde volta (`backLabel`: "Voltar à magia"). O passo novo começa do alto, com o foco no título. Os de baixo ficam montados e escondidos (`hidden`), com o que estava escolhido neles, e o Tab não entra neles.</li><li>O "←" e o voltar do Android voltam um passo, com o foco em quem abriu o passo e a rolagem onde estava; o Esc e o "Fechar" fecham a folha inteira. No primeiro passo, o "←" some e o foco vai ao título.</li><li>O foco entra no "Fechar", fica preso e volta a quem abriu; se quem abriu sumiu, vai à `onFocusAway`. A folha que existe para digitar um número (a do PV) põe o foco no campo (`initialFocus`), e o teclado do celular abre no mesmo toque.</li><li>"Fechar" fica à vista: o cabeçalho para, e o conteúdo rola embaixo dele.</li></ul> |
| `Menu` | `.menu` | Só ações secundárias. A perigosa vem em `danger`, no fim. O da conta abre pelo avatar (`icon`), com o e-mail e a sincronização no topo (`header`) |
| `Dialog` | `.dialog` | Só para o que não se desfaz, com verbos ("Excluir personagem" / "Manter") |
| `NoticeStack` | `.toast` | <ul><li>Mostra o resultado da ação, com "Desfazer" e "Fechar". Fica até ser fechado ou trocado pela ação seguinte: não some sozinho.</li><li>`role="status"` montado desde o início.</li><li>Nunca rouba o foco nem é o único caminho para uma ação.</li><li>Fica acima da barra de baixo da casca (`--shell-bottom`): no jogo, acima das abas.</li><li>A escolha que um aviso pede agora (`NoticeActions`) fica presa ao pé da lista quando ela rola. O botão que some com a própria ação passa o foco ao "Desfazer" ou ao "Fechar" do aviso que ficou.</li></ul> |
| `LiveRegion` e `ChangeAnnouncer` | — | O `ChangeAnnouncer`, que subiu do jogo, diz o que muda só no número, nunca ao montar. A `LiveRegion` é a região montada vazia, para o texto que chega depois. Com `status`, ela é o status da tela (`role="status"`), um por tela: o resultado de uma ação que fica à vista no lugar dela, como a cópia restaurada na galeria |

### Navegação

| Componente | Protótipo | Regra |
|---|---|---|
| `TopBar` | `.topbar` | <ul><li>Fixa: a marca ou "←", o título (o h1 da tela, que corta com reticências) e as ações de ícone.</li><li>O que vem embaixo da barra (`below`: os vitais do jogo) fica na mesma faixa presa.</li><li>`frame`: a largura do conteúdo no computador, a mesma da página embaixo (o jogo usa `SIDE_TABS_FRAME`); o fundo e o filete continuam de ponta a ponta.</li><li>Soma a área segura de cima e dos lados.</li></ul> |
| `Tabs` e `TabPanel` | `.tabs` | <ul><li>Embaixo no celular, na lateral no computador (`placement`: `bottom`, `top` ou `side`); a tela escolhe o lugar. Na lateral, a coluna de 5,5rem soma a área segura da esquerda (o celular deitado).</li><li>Tabindex móvel, as setas do sentido da barra (dando a volta), Home/End e deslizar o dedo (`tabNav.ts`, `tabSwipe.ts`), este sem dar a volta.</li><li>A aba aberta tem o dourado e um filete: a cor sozinha não basta.</li></ul> |
| `Disclosure`, `HelpButton` e `useDisclosure` | — | <ul><li>Usa `aria-expanded`. É o "ver mais" (`Disclosure`, com o texto logo embaixo e o rótulo que não muda) e o "?" (`HelpButton`).</li><li>Quando o botão e o texto ficam longe, o `useDisclosure` liga os dois. O texto fechado fica na página, escondido.</li></ul> |

### Criador

| Componente | Protótipo | Regra |
|---|---|---|
| `CreatorShell` | — | <ul><li>A casca do criador, a mesma nos dois sistemas: o topo (`WizardHeader`), a etapa aberta, com a lista ao lado no computador (`ListDetail`), e o rodapé (`WizardFooter`). Cada sistema dá a vista (`getCreatorView` sobre o modelo dele), o store e as telas: a etapa e a Ficha pronta.</li><li>O "←" do topo, o Esc e o voltar do Android refazem o caminho desta visita (`useStepPath`), e da primeira etapa que se abriu vão aos personagens. O "Voltar" do rodapé vai à etapa anterior do fluxo, ou à Revisão, para quem veio do "Alterar".</li><li>O "Concluir ficha" grava a ficha e mostra a Ficha pronta no lugar do criador; o "Ajustar" volta à Revisão.</li></ul> |
| `WizardHeader` | `.wiz-head`, `.step-title`, `.progress` | <ul><li>O título da etapa abre a lista de etapas e mostra "4 de 9".</li><li>O progresso é real e começa vazio: conta as etapas feitas, sem a Revisão.</li><li>Quando o que foi tocado some com a troca de etapa (o "Alterar" e o "Resolver" da Revisão, o "Ajustar" da Ficha pronta), a tela leva o foco ao título (`focusTitle`), que diz a etapa nova. A etapa que pega o foco ao abrir (o campo do nome) fica com ele.</li></ul> |
| `StepIntro` | `.title`, `.lead` | O título da etapa, que diz o que ela pede ("Escolha a classe"), e a linha embaixo (`lead`). Depois da escolha, quem abre a etapa é o escolhido (`ChoiceFocus`), com o "Trocar" |
| `NameStepFields` | `sNome` | A primeira etapa, a mesma nos dois sistemas: o nome e o número do sistema (o nível do D&D, o NEX do Ordem, num `Stepper`), e nada mais. O nome chega com o foco, e o Enter nele é o "Continuar". Sem nome, dá para deixar para depois: a Revisão o cobra |
| `StepSection` | o `eyebrow` | Um bloco da etapa com o rótulo em cima, em maiúsculas pequenas ("Você ganha no 1º nível", "Escolhas por nível"). O rótulo é o título da seção, para o leitor de tela andar por elas |
| `StepList` | a folha "Etapas" | <ul><li>Só as etapas que aparecem, cada uma com o número, o nome e o estado em texto: "atual", "feita", "faltam 2" ou "a fazer". A Revisão vem sem estado.</li><li>Fica numa folha no celular e na lateral no computador.</li></ul> |
| `WizardFooter` | `.wiz-foot` | <ul><li>Mostra a primeira pendência por extenso, no `aria-describedby` do botão de ouro.</li><li>"Continuar" nunca fica morto: com pendência, abre "Falta nesta etapa".</li><li>No computador, o conteúdo fica na largura da página (`size`, a larga por padrão).</li></ul> |
| `PendingList` | a folha "Falta nesta etapa" | <ul><li>O que falta, item a item, com "Resolver agora" e "Deixar para depois". Na última etapa, só "Resolver agora".</li><li>O item que falta leva `data-pending-target`: o campo ou o grupo. O foco vai ao grupo quando ele se faz focável (`tabIndex={-1}`, como no protótipo), senão à primeira opção livre dele (`focusPendingTarget`), mesmo com a busca antes das opções: o campo não resolve nada e, no celular, abriria o teclado.</li></ul> |
| `PendingSummary` | a faixa "Faltam 2 coisas" da Revisão | O que falta na ficha, item a item, com "Resolver", que diz ao leitor de tela o que resolve |
| `ReviewSection` | `.review-sec` | <ul><li>Conferir respostas: o título, o resumo e "Alterar" (para o leitor de tela, "Alterar Classe"), que leva à etapa e depois volta à Revisão.</li><li>O que falta vem à parte (`missing`), numa linha em `warning` embaixo do resumo: só ela é laranja, e o escolhido fica no tom do resumo.</li><li>O resumo é um parágrafo. O que não cabe nele vai em `details`, embaixo: o aviso que não trava (`Note`) e o resto da seção longa, fechado num `Disclosure`.</li></ul> |
| `ReviewAnswers` | `sRevisao` | As respostas da Revisão, nas duas fichas: uma `ReviewSection` por etapa que aparece, montada por `buildReviewSection` |
| `SheetSummary` | o cartão do nome em `sRevisao` | O nome em `heading` (sem nome, "Sem nome ainda" em `ink-muted`), a linha do resumo e os números (`StatGrid`). Sem cartão em volta: a 360 px, os quatro blocos só cabem com a largura da página |
| `ReadyPanel` | `.ready` | <ul><li>O selo, "FICHA PRONTA", o nome em `display`, o ornamento, o resumo e as ações, no meio da tela.</li><li>O selo carimba ao montar só quando a tela pede (`stamp`) e só com movimento. Qualquer toque ou tecla o assenta, e as ações valem durante o carimbo.</li><li>Ao abrir, o foco vai ao nome (`autoFocus`), porque o botão que levou até ali sumiu com a troca de tela.</li></ul> |
| `TableHead` e `FinalCell` | — | A tabela de atributos dos dois criadores: o cabeçalho das colunas, só para a vista (cada célula já se diz ao leitor de tela), e o valor final ("17 (+3)" no D&D, "3" no Ordem), com o "final" para o leitor de tela. O motivo do "−" ou do "+" apagado é a nota à vista ou o que sobra dos pontos (`LimitReason`), ligado ao botão pelo `aria-describedby`. A grade, as linhas e os botões ficam com a etapa de cada sistema |
| `useAskedChange` e `ChangeDialog` | — | A troca que apaga escolhas pergunta antes, uma por vez: quem chama decide se há o que perder e, havendo, pergunta (`describeChoiceChange`: "Trocar X por Y?", com o que se perde por extenso, "Trocar por Y" e "Manter X"). Só o "sim" troca; o "Manter", o Esc, a cortina e o voltar do Android fecham sem trocar. Confirmada a troca que leva quem abriu o diálogo, o foco vai ao `focusAway` dela |

### Casca e impressão

| Componente | Protótipo | Regra |
|---|---|---|
| `AppShell` | `#scroller` | <ul><li>A tela: a barra do topo (`header`) e a de baixo (`footer`), presas, com o conteúdo no `main`.</li><li>Mede as barras (`useStickyBar`, em `shell/stickyBars.ts`) e dá à página o `scroll-padding` da altura delas, com 8 px de folga, e as variáveis `--shell-top` e `--shell-bottom`. Assim o foco nunca para atrás de uma barra.</li><li>Anota o controle tocado (`trackPressedControls`), para as camadas devolverem o foco a ele no Safari.</li></ul> |
| `Page` | `.page` | <ul><li>A margem de 16 px, que soma a área segura dos lados e de baixo, e 18 px entre os blocos.</li><li>No computador, centrada: a coluna (`column`), com até 40rem, ou a larga (`wide`), com até 48rem no `md` e 64rem no `lg`, para o que se divide em colunas. A larga foi conferida na C6, no jogo, ao lado das abas na lateral: sem estouro na horizontal a 1280 px (fotos de 2026-12-09).</li><li>`besideTabs`: ao lado das abas na lateral, a margem da esquerda fica nos 16 px (a área segura é da coluna das abas, que encosta na borda), e a página encolhe na linha sem estourar.</li></ul> |
| `ListDetail` | — | <ul><li>No computador, a lista com 18rem à esquerda e o detalhe à direita.</li><li>No celular, só uma das duas (`mobile`): a lista nos catálogos, onde a escolha vira foco; a etapa no criador, com a lista de etapas na folha do título.</li><li>No computador, a parte que o celular não mostra fica presa à vista, logo abaixo da barra do topo (`--shell-top`).</li></ul> |
| `PrintLayout` | — | <ul><li>A folha A4 (794 px a 96 dpi) de papel branco, com a tinta e as fontes do app; na tela, a prévia sobre o fundo escuro, com sombra. Na impressão, só a folha sai, e a margem é a do `@page`.</li><li>As peças (`core/ui/print`): o `PrintHeader` (o nome na Cormorant, as linhas de baixo e o emblema do sistema na tinta da página), a `PrintSection` (o título na Cormorant, em versalete, com o filete; a curta não se parte entre folhas, a de texto corrido, `flow`, continua na seguinte, e o título nunca fica sozinho no pé da folha; com `columns`, o texto longo corre em duas colunas, na medida que se lê), o `PrintGrid`, o `PrintRuleEntry` (o verbete como no livro, para a magia e o ritual: o nome como título, a linha em itálico, os fatos com o rótulo em negrito, lado a lado enquanto cabem, e o texto em parágrafos; o cabeçalho não se parte nem fica sozinho no pé da folha ou da coluna), o `PrintRuleParagraph` (o parágrafo que abre com o rótulo em negrito: "Em níveis superiores.", "Discente (+3 PE):", "Chamejar:"), o `PrintFeature` (a característica, o traço, o talento, a habilidade e o poder: o nome em negrito, a origem e o nível em itálico ao lado, o texto embaixo), o `PrintEntry` (o verbete corrido, para as notas curtas e o "rótulo: valor": "Ritual Potente: some +2…"), o `PrintSubheading` (o título de um bloco dentro da seção), o `PrintLabel` (a legenda), o `PrintAlert` (o aviso com filete, que não se parte entre folhas), o `PrintNote`, o `PrintStat` (o nome em cima, o número grande, a letra miúda e, com `fill`, a linha "Atuais"), o `PrintField` e o `PrintBlank` (as linhas para o lápis; `cell`, só a linha, dentro de uma tabela), o `PrintTrack` (as bolinhas para marcar), o `PrintRow` (a marca desenhada, vazia, cheia ou dupla, com o nome que o sistema dá) e o `PrintTable` (o cabeçalho na tinta, sobre o filete forte, a zebra clara, os números alinhados e as células pela linha de base; cada item com a nota dele embaixo, sem se partir entre folhas; `minRows`, as linhas em branco para anotar, cada uma com o filete embaixo, que é a linha do lápis; `minWidth`, a largura mínima da coluna; `dense`, a entrelinha justa).</li><li>Com `firstPage`, a primeira folha fica reservada, com o cabeçalho dentro (a Ficha de Agente do Ordem), e nada vai acima dela: as fichas dos dois sistemas começam no mesmo ponto da folha.</li><li>Os dois sistemas usam as mesmas peças; o que muda é o emblema. O D&D tem a ficha própria, com a parte técnica que se usa na mesa (a de interpretação, a Tendência e os Traços de Personalidade, saiu no ajuste da C7); o Ordem, o arranjo da Ficha de Agente oficial em duas páginas, com o cabeçalho dentro da primeira folha (`firstPage`).</li></ul> |
| `PrintScreen` | — | A tela de impressão: o topo com o "←" ("Voltar à ficha") e o "Imprimir / Salvar PDF", que só entra com a ficha na tela, a folha sobre o fundo escuro e a dica. No celular, a folha rola de lado. |

## Do's and Don'ts

**Faça**
- Monte a tela com os componentes de `core/ui`. Se faltar um, ele nasce lá, com teste e com a página no catálogo.
- Escreva à vista o motivo de todo bloqueio e leve a pessoa ao que resolve, com um toque.
- Ponha a conta e a página do livro em toda sugestão da Ajuda.
- Mostre o número na linha ("1d20 + 5 · 1d8 + 3 cortante") e o "de onde vem" a um toque.
- Teste o estado e o papel (`getByRole`, `aria-*`, `data-*`), nunca a classe.

**Evite**
- **Na tela:** hex, `style`, cor do Tailwind ou emoji.
- **Na tipografia e no destaque:** serifa em botão, aba ou rótulo, e mais de um botão dourado por tela.
- **No bloqueio:**
  - motivo só no `title`;
  - botão `disabled` sem dizer por quê;
  - controle que some quando o estado muda. O PV a 0 continua alcançável.
- **Nas camadas:** folha sobre folha, diálogo para o que se desfaz e aviso como único caminho de uma ação.
- **Na Ajuda:** selo, sugestão ou destaque com ela desligada.
- **No movimento:** animação em laço ou fora do `motion-safe`.

## Padrões de tela

O mapa das telas, os recipientes e a pilha do voltar estão em `docs/ux/arquitetura.md`, e os caminhos completos, em `docs/ux/fluxos.md`. Aqui fica a forma de cada tela, como o protótipo a desenhou.

### Personagens (o início)

- **A barra** tem a marca, "Personagens" e o avatar da conta. O avatar abre o menu da conta:
  - no topo, o e-mail e a sincronização em palavras;
  - "Sincronizar agora", ou "Entrar de novo" com a sessão expirada;
  - "Importar ficha" e, com ficha, "Exportar todas";
  - "Sair", por último, que pergunta antes.
- **Cada ficha é um cartão** com:
  - o avatar, com o emblema do sistema;
  - o nome e uma linha de resumo;
  - o estado, em `warning`, se faltar algo;
  - uma ação principal, com borda: "Jogar" na ficha pronta do D&D, "Continuar" nas outras;
  - o "⋯": "Editar ficha", "Imprimir / PDF", "Duplicar", "Exportar" e "Excluir", por último.
- **"Novo personagem"** fica fixo embaixo, no dourado, e abre a folha com os sistemas. É o único dourado da tela. Sem ficha, a lista vazia tem uma frase e o "Criar meu primeiro personagem", que faz as vezes dele.
- **Com fichas dos dois sistemas**, cada sistema ganha um cabeçalho pequeno, com o emblema.
- **A partir de 6 fichas**, o "Filtrar" abre a busca pelo nome, o agrupar e o ordenar. Fechar o filtro o limpa.
- **Os avisos** (a versão nova, a sessão expirada, a cópia de segurança) ficam acima da lista. O resultado do que não muda de tela (a cópia restaurada, a ficha duplicada ou excluída) vai ao status da tela.

### Etapa do criador

1. **O cabeçalho:**
   - "←";
   - o título da etapa com "4 de 9", que abre a lista de etapas ao toque;
   - "Ajuda" e "✕", que volta aos personagens;
   - embaixo, a barra de progresso de 3 px.
2. **O corpo:**
   - o título (`title`) e o `lead`;
   - com a Ajuda desligada, uma linha, só na etapa Classe, diz onde a Ajuda está;
   - com a Ajuda ligada, uma faixa dourada mostra o critério.
3. **O catálogo,** com `Option` num grupo de rádio, aparece até a escolha. Depois dela, a etapa mostra só o escolhido:
   - o nome, com "Trocar";
   - "Você ganha" (`GainList`);
   - as características;
   - os grupos de escolha que a opção abre (`ChoiceGroup`, com contador).
   - Na etapa Classe, do 2º nível em diante, a seção "Multiclasse", antes das escolhas: a divisão dos níveis em uma frase, um cartão por classe adicionada (os níveis nela no `Stepper`, o pré-requisito, o que ela dá ao entrar e o "Remover") e o "Adicionar classe", que abre a folha com as outras classes. Cada classe tem as escolhas dela, com o nome no título ("Escolhas de Bardo por nível").
   - Na etapa Raça, embaixo do "Você ganha", a sub-raça, ou a "Variação" do humano, que vem com o Padrão marcado. Uma nota diz em que etapa ficam as escolhas que a raça abre: o bônus à escolha e o talento em Atributos; a perícia, a ferramenta e o idioma em Perícias e idiomas; o truque em Magias. Trocar de raça ou de sub-raça apaga essas escolhas, e a troca pergunta antes, com o que se perde. Com a Ajuda e a classe, cada raça e cada sub-raça diz o que soma nos atributos que a Construção Rápida da classe põe em primeiro e em segundo, com a página, e as que mais somam no primeiro ficam em destaque.
   - Na etapa Antecedente, cada antecedente da lista diz as perícias que dá. Escolhido, o "Você ganha" traz as perícias, as ferramentas (as fixas e as à escolha) e os idiomas, com a característica e, quando o livro a dá, a variante, só como texto: o app não a aplica. Uma nota diz que a ferramenta e o idioma à escolha ficam em Perícias e idiomas, e o item à escolha em Equipamento. Trocar de antecedente apaga essas escolhas, e a troca pergunta antes, com o que se perde. A perícia ou a ferramenta fixa que a raça ou a classe também dá vira uma nota com a troca opcional do livro (p. 127), feita em Perícias e idiomas. Com a Ajuda e a classe, o antecedente que a Construção Rápida dela sugere vem primeiro, com "Sugestão do livro" e a página; sem a classe, a faixa pede a classe antes.
   - Na Raça e no Antecedente, a escolha de outra etapa que a opção passou a repetir vira o aviso "Escolha repetida.", com a frase e o "Trocar em Perícias e idiomas". Quem trava é a etapa dona da escolha; o aviso não trava nada.
   - A etapa Atributos não tem catálogo. O método vem em pílulas, com o arranjo padrão já marcado e o que o marcado é embaixo, com a página (o "Livre", de 3 a 18, diz que é fora do livro), e a tabela muda com ele:
     - no arranjo e na rolagem, os valores do conjunto, com os usados riscados, e uma linha por atributo (`ToggleRow`): cada toque dá o maior valor que sobrou, e o toque de novo o devolve; sobrando um atributo e um valor, o último entra sozinho. O "Recomeçar a distribuição" se apaga quando não há o que recomeçar;
     - na rolagem, antes, só o "Rolar os seis valores", com os dados do app; depois, o mesmo botão vira "Rolar de novo", no lugar;
     - na compra e no livre, o `Stepper` de cada atributo, com o custo do valor e o que sobra dos 27 pontos; o "+" só vai até onde os pontos pagam.
     - O final de cada atributo, com o modificador entre parênteses ("17 (+3)", como o livro escreve), fica na coluna ao lado, e uma nota diz de onde ele vem: o bônus da raça e os aprimoramentos. Embaixo, o bônus à escolha da raça (o meio-elfo, o humano variante), em pílulas.
     - Trocar de método com algo feito e rolar de novo perguntam antes, com o que se perde.
     - Por último, a seção Aprimoramentos, só quando há o que escolher: o talento do humano variante (p. 31) e cada Incremento no Valor de Habilidade alcançado, de cada classe, cada um numa seção que abre e fecha (`CollapsibleChoice`), com o nível em cima ("4º nível de Guerreiro", na multiclasse).
       - O incremento começa pelo que ele dá, em pílulas: "+2 em um", "+1 em dois" ou "Talento" (p. 167). O atributo que passaria de 20 fica apagado, com o motivo. Trocar de modo guarda o escolhido, e voltar a ele o devolve.
       - O talento vem da lista, com a busca. Escolhido, mostra só ele: o texto inteiro, o "Trocar de talento", o +1 (em texto quando é de um atributo só) e as escolhas que ele abre aqui (as armas do Mestre de Armas, as manobras do Adepto Marcial e o tipo de dano do Adepto Elemental). As de outra etapa ficam numa nota.
       - O talento que outro espaço já tem fica apagado na lista, com onde ele está. O repetido (a ficha antiga) pede a troca, com o motivo e o "Escolher outro talento".
     - Com a Ajuda e a classe, a faixa diz onde a Construção Rápida põe os dois maiores valores, com a página; no arranjo e na rolagem, um botão por combinação do livro, com a condição dele embaixo, põe os dois sem apagar o resto. No bônus da raça, os atributos da Construção Rápida ficam em destaque.
   - A etapa Perícias e idiomas também não tem catálogo: junta o que a classe, a raça, o antecedente e os talentos dão, e cada escolha continua gravada na fonte dela. Sem a classe ou o antecedente, ela só diz o que falta, com o botão até lá.
     - Em cima, o "Você já tem", em texto: o fixo de cada tipo, com quem dá.
     - Embaixo, cada escolha numa seção que abre e fecha (`CollapsibleChoice`), com o dono no título ("Perícias da classe (Guerreiro)"), na ordem da ficha: as classes (as perícias, a ferramenta, as da subclasse e a Especialização), a raça e o talento dela, o antecedente e os talentos dos incrementos.
     - As opções vêm em pílulas: as perícias pelo nome, as ferramentas por tipo e os idiomas padrões antes dos exóticos. O que outra fonte já dá não aparece, e uma nota diz quem dá. A marcada que não vale (a repetida, a fora da lista, a Especialização sem a proficiência) fica marcada, com o motivo, e a seção diz "trocar".
     - A de 1 troca a marcada pela tocada; a de N, e a de 1 com marcadas a mais, para no limite, com o motivo.
     - A perícia ou a ferramenta fixa repetida abre a substituta do antecedente (p. 127): aberta, opcional e sem contador.
     - Com a Ajuda e os atributos, o bônus de cada perícia fica ao lado do nome (o dobrado, na Especialização), com as de bônus mais alto em destaque; nos idiomas, quem os fala.
   - A etapa Magias também não tem catálogo: cada fonte numa seção, na ordem da ficha (cada classe que conjura, com o truque da subclasse dentro dela, a raça e cada talento que ensina magias), e cada escolha continua gravada na fonte dela. Sem a classe, ela diz o que falta, com o botão até lá, e as outras fontes continuam à mão.
     - Em cima, os "Espaços de magia": os do pool, por nível, e os de Pacto, com o descanso que os devolve.
     - Em cada seção, em texto, o que vem pronto: o atributo de conjuração, o truque que a característica dá (as mãos mágicas do Trapaceiro Arcano), os Segredos Mágicos, que se trocam na etapa Classe, e as magias inatas da raça já liberadas no nível, uma por linha, com a origem e o jeito de usar ("Taumaturgia (Tiefling): truque, à vontade"). Embaixo, cada escolha numa seção que abre e fecha (`CollapsibleChoice`): os truques, as magias ("Magias conhecidas", ou o "Grimório" do mago), o truque da raça e o da subclasse e, no talento, a classe das magias, os truques e a magia. As preparadas ficam numa seção aberta, com o estado ao lado do título: a primeira já basta à ficha, e as outras cabem até o máximo.
     - A lista traz as magias de todos os níveis que a classe aprende, por nível e, em cada um, pelo nome, com a busca a partir de 13 opções. Cada opção diz o nível, a escola, a concentração e o ritual e, embaixo, a primeira frase do livro. Ao lado, fora do botão que marca, o "Ler" (`IconButton`, no `end` da `Option`) abre o texto inteiro numa folha, sem sair da etapa e sem marcar nada.
     - A de 1 troca a marcada pela tocada; a de N para no limite, com o motivo. A magia de outra escola que o Cavaleiro e o Trapaceiro Arcanos já não podem ter fica apagada, com o motivo. A marcada que não vale (fora da lista, de outra escola a mais) fica marcada, com o motivo, e a seção diz "trocar".
     - Trocar a classe do Iniciado em Magia com magias escolhidas pergunta antes, com o que se perde. A magia repetida entre fontes vira o aviso "Magia repetida." na primeira seção que a tem, e "Também em …" na opção: avisa sem travar.
     - Com a Ajuda, a faixa diz o que é o truque e o que o espaço paga (p. 203), e cada lista diz o que a Construção Rápida da classe sugere, com a página: as sugeridas vêm primeiro, com "Sugestão do livro". Onde o livro não sugere, a lista diz isso.
   - A etapa Equipamento também não tem catálogo. O método vem em pílulas, com o equipamento inicial já marcado e o que o marcado é embaixo, com a página (p. 145); o toque no marcado o grava. Trocar de método não apaga nada: as escolhas da classe e as compras esperam a volta. Sem a classe, ela diz o que falta, com o botão até lá, e deixa escolher só o item do antecedente.
     - Em cima, o "Você já tem", em texto: o fixo da classe (só no equipamento inicial), o do antecedente e o dinheiro dele.
     - No equipamento inicial, cada escolha da classe numa seção que abre e fecha (`CollapsibleChoice`), "Escolha 1 de 4", com as opções em `Option` e, embaixo de cada uma, o que cada item dela é: o dano e as propriedades da arma, a CA da armadura, o conteúdo do pacote e o "sem proficiência". Na opção de um item só, a linha não repete o nome.
     - A opção que pede escolha (a arma "à escolha", as duas armas, o instrumento, o símbolo sagrado) abre o grupo dela embaixo das opções, com o título e, na de N, o contador. Com escudo na ficha (o da opção, o fixo da classe ou o de outra escolha), as armas de uma mão vêm primeiro, e as de duas mãos ficam no fim, com o aviso "Não dá para atacar com ela usando o escudo." e uma nota antes da lista que diz por quê (p. 149).
     - O item à escolha do antecedente vem por último, em pílulas, nos dois métodos, com o antecedente no título; a ferramenta sem proficiência diz isso ao lado do nome, com a nota da p. 156.
     - Na compra com ouro, o "Ouro inicial": a soma dos dados que a pessoa rolou, num campo, ou o "Rolar 5d4 pelo app", que diz as faces numa região viva. A soma fora do intervalo diz o intervalo e não apaga o ouro; apagar a soma apaga o ouro. Depois, a loja ("Compras"): o que sobra do ouro, o tipo de item em pílulas, a busca e uma linha por item, com o preço em moedas, o que ele é e o `Stepper`, cujo "+" só vai até onde o ouro que sobra paga. Os comprados ficam no topo, e as compras que passam do ouro avisam.
     - Com a Ajuda e os atributos, cada opção diz em dourado, sem destaque, a CA (em toda opção da escolha que mexe nela, contando o que já foi escolhido nas outras) e o ataque de cada arma, com a conta da ficha; a faixa diz que o livro não sugere equipamento.
4. **O rodapé** tem "Falta: …" em `warning` e, numa linha, "Voltar" (fantasma) e "Continuar" (dourado).
   - Na Revisão, o botão dourado é "Concluir ficha".
   - Para quem veio da Revisão, é "Voltar à Revisão".
5. **"Continuar" com pendência** abre a folha "Falta nesta etapa", com:
   - a lista do que falta;
   - "Resolver agora", que leva ao item com o foco nele;
   - "Deixar para depois".

**No Ordem,** as etapas seguem o mesmo padrão, na ordem que o dono decidiu em 2026-12-06: Nome e NEX, Atributos, Origem, Classe, Perícias, Trilha e poderes, Poderes paranormais, Rituais, Equipamento e patente e Revisão.
- Toda escolha de perícia fica em Perícias, e os aumentos de atributo do NEX, em Atributos.
- A personalização fica na etapa de cada uma: o ritual predileto em Rituais; o ritual da arma Ritualística e a perícia da Lâmina Maldita no cartão da arma, em Equipamento.
- Nas etapas com um catálogo por espaço (Trilha e poderes, Poderes paranormais e Rituais), só o primeiro espaço que falta abre a lista, e o seguinte abre quando ele se completa (`queued`, no `CollapsibleChoice`).
- O elemento do Outro Lado aparece com o ícone e o nome, sem cor própria: o destaque do app é só o dourado.

### Revisão

É "conferir respostas", de cima para baixo:
1. **O título** "Confira as respostas", com o `lead` que diz o que o "Alterar" faz.
2. **O que falta** (`PendingSummary`), cada item com "Resolver", que vai à etapa. O que falta na própria Revisão (o pré-requisito de multiclasse, p. 163) vem primeiro e se resolve na Classe. O "Resolver agora" da folha "Falta nesta etapa" leva ao "Resolver" dele.
3. **Com a Ajuda,** a faixa abre as contas: a CA com de onde vem cada parte e, do 2º nível em diante, a regra dos pontos de vida (p. 15).
4. **O resumo** (`SheetSummary`): o nome, a linha da galeria e os números em grade (no D&D, PV, CA, Iniciativa e Desloc.; no Ordem, PV, PE, Sanidade e Defesa).
   - Cada número espera só o que ele usa. Até lá, fica "—" ("sem valor ainda" para o leitor de tela), e uma nota embaixo diz por quê.
   - Do 2º nível em diante, os pontos de vida acima do 1º: "Média" ou "Rolar", em pílulas, e o "Rolar os dados de vida", que vira "Rolar de novo". Rolar de novo e voltar à média apagam as rolagens, e por isso perguntam antes. O PV novo vai à região viva.
   - O app rola só os níveis da classe inicial. Na multiclasse, uma nota diz que os das outras classes ficam na média.
5. **Uma seção por etapa que aparece** (`ReviewSection`), com o escolhido em texto, o que falta em `warning` e o "Alterar".
   - A seção longa (mais de 3 linhas ou de 160 letras) mostra uma linha curta ("Mago: 3 truques e 6 magias") e guarda o resto no "ver mais", fechado.
   - O aviso que não trava (a magia repetida, a armadura ou a ferramenta sem proficiência) fica na seção da etapa dona, com as palavras do motor.

O "Alterar" e o "Resolver" levam à etapa, com o foco no título do topo, e o rodapé dela diz "Voltar à Revisão". O nome é cobrado aqui. O "Concluir ficha" grava a ficha e leva à Ficha pronta; com algo faltando, fica na Revisão e diz quanto falta.

### Ficha pronta

Vem do "Concluir ficha", no lugar do criador e sem as barras dele. A ficha já está salva. De cima para baixo:
1. o selo carimbado, só na conclusão;
2. "FICHA PRONTA" (`eyebrow`);
3. o nome (`display`), que recebe o foco;
4. o ornamento e o resumo;
5. as ações:
   - "Jogar", em dourado, só na ficha que já joga (a mesma regra do "Jogar" da galeria);
   - "Imprimir" e "Ajustar", lado a lado. A impressão volta para cá, sem carimbar de novo, e o "Ajustar" volta à Revisão, com o foco no título do topo;
   - "Voltar aos personagens".

   O Ordem ainda não tem o modo de jogo: lá, o botão de ouro é o "Imprimir", e o "Ajustar" vem embaixo dele.

O voltar (o Esc e o do Android) vai aos personagens.

### Jogo

- **O topo** tem:
  - "←", o nome (`title-bar`), "Desfazer" e "⋯" (as notas da sessão e as configurações do jogo, cada uma numa folha);
  - os vitais: o PV em `display`, a barra, "−" e "+" (`VitalMeter`);
  - os blocos de número: CA, deslocamento, iniciativa e Percepção passiva. A CA e a Percepção abrem o "de onde vem", e a iniciativa, a receita. A CA e o deslocamento mostram embaixo o "era N" da ficha quando o jogo os muda;
  - os chips, numa faixa que rola de lado:
    - a inspiração, que liga e desliga;
    - a concentração, os efeitos ligados, a exaustão e as condições, que levam à seção deles na aba Estado, com o foco no título; a da concentração tem ao lado o "encerrar";
    - o "+ condição", que abre as condições numa folha;
    - o Descanso, com os Dados de Vida, que abre a folha dos descansos.

    Os dois que abrem folha valem em qualquer aba, sem sair dela, e o foco volta ao chip ao fechar.

  Rolada a página além dos números, ele encolhe: os números somem, a CA vai para o começo dos chips e o PV diminui. Volta perto do começo da página, e não encolhe com o foco num dos números.
- **A folha de PV** abre pelo "−" ou pelo "+", já no Dano ou na Cura, com o foco no campo. Ela tem:
  - o campo e, ao lado, o "Aplicar", que fecha a folha e devolve o foco ao botão. Ele fica ao lado porque o teclado numérico do iPhone não tem Enter;
  - o "O que aplicar" (Dano, Cura, PV temporários), que troca o lado;
  - no Dano, o tipo do dano em pílulas, só para quem tem defesa por tipo, com o "Adicionar outra parcela";
  - as caixas de "Sobre este dano" (a resistência, o crítico a 0 PV, o nocaute), cada uma com a explicação embaixo;
  - nos PV temporários que não se somam, a pergunta de com quais ficar, com a sugestão (o maior) em dourado;
  - à parte, o "PV máximo", com o "Ajustar".

  O texto que não é número deixa o campo inválido, com o motivo no erro dele.
- **A 0 PV,** os testes contra a morte abrem o conteúdo, num cartão por estado:
  - morrendo: a regra, as marcas, o d20 com o "Registrar" ao lado e o "Estabilizar";
  - estável: o que esperar (1 PV depois de 1d4 horas) e o "Passou o tempo: recuperei 1 PV";
  - morto: o "Fui revivido".

  As marcas de sucesso e de fracasso só mostram: não se tocam. O "−" e o "+" continuam no topo, e uma nota no cartão diz o que eles fazem ali. Morto, eles saem: só o "Fui revivido" vale.
- **As abas,** embaixo no celular e na lateral no computador, cada uma com ícone e rótulo: Ações, Testes, Magia (só para quem conjura), Estado e Regras. O jogo abre em Ações, e reabrir volta à última aba aberta no aparelho.
- **Cada aba, de cima para baixo.** Os blocos são `Section`, com o título em `eyebrow`; a faixa de aviso e a busca vêm sem título.
  - **Ações:**
    1. o aviso do Caído, quando há;
    2. os Favoritos e o turno, lado a lado do `md` para cima;
    3. os grupos Ação, Ação bônus, Reação e Outras, cada um com o título que diz se a casa do turno já foi usada. Em Ação, o Atacar traz as linhas de ataque e, dentro dele, o agarrão e o encontrão. As magias de ação bônus e de reação entram nos grupos delas. Do `md` para cima, Ação fica numa coluna e os outros três na outra.
  - **Testes:**
    1. os Lembretes, quando há: as linhas condicionais das condições, num `Callout`, porque valem só quando a situação acontece e o app não muda os números por elas;
    2. os seis atributos numa grade, três por linha no celular e os seis numa linha do `md` para cima, que abrem o teste de atributo;
    3. os testes de resistência e as perícias, em linhas, com o selo da proficiência quando há ("proficiente", "especialização" ou "meia proficiência");
    4. "O que não se rola": a Percepção passiva e a CD de magia, que abrem o "de onde vem".

    Do `md` para cima, os Lembretes e os atributos ocupam a largura toda; embaixo, as perícias ficam numa coluna e o resto na outra.
  - **Magia:**
    1. a faixa "Em vigor agora", quando algo impede conjurar agora;
    2. os espaços de magia e os de Pacto, em bolinhas (`UsesTrack`): o "Conjurar" gasta, e o toque corrige;
    3. uma seção por conjuração, com a CD e o ataque de magia em linhas e as magias por nível. Cada magia é um cartão, com o "Conjurar", a estrela, a pista e o que rolar.

    Do `md` para cima, duas colunas: os espaços em 2/5 e as conjurações em 3/5.
  - **Estado:** Efeitos ativos (um cartão por efeito e o "Recebeu uma magia?"), Condições, Exaustão, Concentração, Defesas (só quem tem), Descansos (o "Descansar", que abre a folha), Equipamento vestido (só quem carrega armadura ou escudo), Bolsa e Recursos (só quem tem).
    - As condições ficam num cartão de linhas, cada uma com a chave (`Switch`) e o "?" da regra (`HelpButton`), uma regra aberta por vez. Do `md` para cima, em duas colunas.
    - A exaustão vem em pílulas de rádio, quatro por linha no celular e as sete numa linha do `md` para cima.
  - **Regras:**
    1. a busca;
    2. os grupos por tipo: os da ficha (Magias, Características de classe, Traços raciais, Talentos e os Itens da bolsa) e os de todo personagem (Ações em combate, Condições e Descanso).

    Cada linha é uma `RollLine` que abre a folha da regra: o tipo em `eyebrow`, os fatos (a escolha feita, o gatilho) e o texto; na magia, também o que rolar. A estrela fica só na magia do grimório e na ação que a ficha tem. A busca acha enquanto se digita, sem acento nem maiúscula, e diz numa região viva quantas linhas achou; sem nada, a aba mostra "Nada encontrado.". Trocar de aba limpa a busca. Do `md` para cima, as linhas de cada grupo se dividem em colunas (três no `lg`).
- **Cada jogada é uma linha** (`RollLine`) com a estrela dos favoritos, de 44 px, dourada quando marcada. A condição que muda a jogada aparece na linha dela: o selo do modo ao lado do número e, na sublinha, quem o deu ("Desvantagem: Caído"). Na linha que abrevia (o "Ataque" e o "+3" de uma magia), o leitor de tela ouve o nome inteiro ("Raio de Fogo — ataque").
- **Os Favoritos,** no topo da aba Ações, são as linhas fixadas com a estrela em qualquer aba, na ordem em que foram fixadas. Cada uma é igual à de onde veio: a linha de ataque, a da jogada, a ação com o "Usar", a magia com o "Conjurar". O que não vale agora fica escondido, sem sair da lista, e volta quando valer. Sem favorito, uma frase diz como fixar. Fixar não entra no desfazer.
- **O turno** tem quatro casas que se riscam ao usar (`SlotToggle`: Ação, Bônus, Movimento, Reação) e "Novo turno". A casa do movimento diz o que resta do deslocamento, e a da ação, a ação a mais ("+1").
- **Na receita,** o modo vem por extenso, com quem o deu e como rolar, e a desvantagem num `Callout` de aviso. A circunstância da mesa e a Inspiração ficam nela, e o "Atacar", no ataque com arma e no golpe desarmado, marca a ação no turno. Decidido pelo dono em 2026-12-10:
  - os blocos vão nesta ordem: O que rolar, Vantagem e desvantagem, Neste turno, De onde vem, os dados do app e "Acertou? Role o dano";
  - o dano aparece no "O que rolar" e de novo no botão do fim, que fica à vista quando a rolagem leva a folha até o fim;
  - a folha continua aberta depois do "Atacar", para rolar e abrir o dano;
  - os números da fórmula ficam na Inter, com algarismos tabulares; a serifa fica nos títulos.
- **Uma folha por vez.** O detalhe aberto de dentro de uma folha é um passo dela (`useSheetSteps`):
  - a receita de uma magia, na folha de conjurar e na da aba Regras ("Voltar à magia");
  - o "De onde vem o +N" ("Voltar ao que rolar") e o dano do ataque ("Voltar ao ataque"), na receita.

  O descanso (a escolha, depois o curto ou o longo) e o "Recebeu uma magia?" (a lista, depois o detalhe) também andam em passos. O "←" e o voltar do Android voltam um passo; o Esc e o "Fechar" fecham a folha.
- **Regras é uma aba,** com a busca no topo. As Notas vão para o "⋯": a anotação livre e, com os dados do app, o rolador livre e as rolagens recentes, com o "Nova sessão".

## Linguagem

- **Português do Brasil, segunda pessoa ("você") e frases curtas.** A interface fala com quem joga, não sobre o sistema.
- **Botão é verbo,** o mais específico possível: "Continuar", "Concluir ficha", "Trocar de classe", "Resolver agora", "Deixar para depois", "Excluir personagem" / "Manter". Nada de "OK" onde cabe o verbo.
- **A pendência diz o que fazer:** "Falta: escolher 1 perícia". O contador diz quanto falta ("escolha 2") ou "feito".
- **O número tem origem:** "+5 (Força +3, proficiência +2)". A Ajuda cita a página ("PHB p. 84").
- **O jargão vem explicado ao lado,** na primeira vez em que aparece na etapa ("CA: quão difícil é te acertar"), pelo glossário (`glossary.ts`).
- **Sem manipulação:** nada de culpa, pressa ou insistência depois de um "não".
- **O nome do app** é "Grimório", e ele mora só no `core/brand.ts`.

## Acessibilidade (o piso)

As conquistas do jogo, registradas no CLAUDE.md em "Acessibilidade mínima", viram o piso de todo componente.

- **Alvo de toque:** 44 px; 48 px no campo e na linha de atributo; 52 px na linha da jogada e na casa do turno.
- **Contraste:** 4,5:1 no texto; 3:1 na borda de controle, na barra e no emblema. Um teste confere.
- **Foco à vista:** anel de 2 px em dourado, a 2 px do elemento (`*:focus-visible`). Nunca `outline-none`, nem no título que recebe o foco.
- **O foco não se perde:**
  - entra na folha e volta a quem a abriu;
  - no passo de dentro da folha, o "←" o devolve a quem abriu o passo;
  - se quem abriu sumiu, vai ao vizinho mais próximo ou ao título da seção (`tabIndex={-1}`);
  - nunca vai a um campo de texto, porque isso abriria o teclado;
  - nunca fica atrás de uma barra fixa.
- **Desabilitado com motivo:** `aria-disabled`, com o motivo à vista. O formulário cujo botão de envio fica apagado leva `noValidate`.
- **Os papéis certos:**
  - a opção é `radio` ou `checkbox`, com `aria-checked`;
  - a aba é `tab`;
  - a chave é `switch`;
  - a barra de PV é `meter`.
- **O nome do controle é o mesmo no navegador e no teste.**
  - O trecho só para o leitor de tela (`sr-only`) começa por palavra, com o espaço fora dele: `Alterar <span className="sr-only">Classe</span>`.
  - O nome com pontuação no meio vai por extenso no `aria-label`, começando pelo texto à vista: "2. Classe, faltam 2", "Resolver: Classe, …". O trecho escondido é posicionado, e o navegador o separa com espaços ("2. Classe , faltam 2"); o jsdom dos testes não lê o CSS e não vê isso.
- **Região viva:**
  - é montada vazia, antes do texto;
  - o texto que já existe ao abrir vai no `aria-describedby`, e não numa região viva.
- **Teclado:**
  - setas no grupo de rádio, nas abas e na exaustão;
  - o Esc fecha a camada de cima: a folha inteira, com os passos dela. O voltar do Android também fecha, mas, numa folha com passos, volta um passo antes.
- **Movimento reduzido** respeitado (ver Motion).
- **Como conferir:**
  - o `axe-core` roda nos testes de componente e pega cerca de metade dos problemas;
  - o teclado e o leitor de tela são conferidos à mão nos fluxos principais.

## Regras de código da tela

O lint e os testes cobram estas regras.

1. **Onde mora cada coisa:**
   - o visual genérico, em `core/ui`;
   - o componente de um sistema, em `systems/<sistema>/ui`;
   - a apresentação (ícone e texto por raça, classe, escola e elemento), em `systems/<sistema>/presentation`, fora do motor;
   - cada tela, numa pasta própria, com:
     - `<Tela>.tsx`, que compõe;
     - `use<Tela>View.ts`, que diz o que ela mostra, sem JSX e com teste;
     - as partes.
2. **Proibido fora de `core/ui`:**
   - controle cru (`<button>`, `<input>`, `<select>`, `<textarea>`);
   - `style`;
   - emoji;
   - cor fora dos tokens;
   - a classe `font-title`.

   A ficha impressa segue as mesmas regras, com as cores `paper`/`print-*` e as letras `sheet-*`.
3. **`max-lines` de 300** nos `.tsx`.
4. **A trava vale para o site todo**, sem exceção, desde a limpeza (C8). Durante a construção, ela valia por pasta, à medida que cada uma migrava.
   - O ESLint cobra o controle cru, o `style` e o tamanho no bloco da camada de cada pasta do `eslint.config.js`. Um bloco à parte substituiria as regras de import da camada, porque no flat config a regra de um bloco substitui a do outro. A sonda do motor (`boundary.test.ts`) confere as duas coisas em cada camada.
   - O `app/__tests__/uiLocks.test.ts` cobra, em todo o `apps/web/src`, o emoji, a cor fora dos tokens (classe, hex, `rgb()` ou token antigo por `var()`), as fontes de antes e o trecho `sr-only` que começa com pontuação. As famílias de cor de antes (`gold` e `parchment`) contam como conhecidas, para a classe que sobrar ser recusada: ela não gera CSS nem dá erro.
5. **O teste olha o estado, não o estilo:** o papel, o nome acessível, os `aria-*` e os `data-*`.

## A base

- **O `body` é o do Grimório:** o `canvas`, o `ink` e a Inter. O título herda a Inter; a Cormorant só entra pelo `font-title`, nos componentes de `core/ui`. Os tokens e as fontes de antes (a Cinzel e a Lora) saíram na limpeza (C8).
- **A área segura é da casca.** Com a casca na tela (`data-app-shell`), quem soma a área segura são as barras e a `Page`. O `body` só soma na tela sem a casca, a da impressão.
- **As etapas da construção** estão em `docs/ux/README.md` (Fase C).
