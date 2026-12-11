# Redesenho Grimório — pesquisa e desenho de UX

Material da Fase A (pesquisa) e, depois, da Fase B (desenho). O plano e as regras do período estão em "Redesenho em curso" no CLAUDE.md.

## Fase A — Pesquisa

| Passo | Documento | Estado |
|---|---|---|
| A1. Jornadas medidas | `jornadas.md` (roteiros em `scripts/ux/`) | Feito em 2026-11-26 |
| A2. Avaliação heurística | `avaliacao-heuristica.md` | Feito em 2026-11-26 |
| A3. Construção Rápida | `../regras-construcao-rapida.md` | Feito em 2026-11-26 |
| Comparação com outros apps e guias | `referencias.md` | Feito em 2026-11-26 |
| A4. Os relatos da turma | `../playtest-feedback.md` (34 relatos de uso). Sem questionário nem sessão: o testador é o dono | Lido em 2026-11-26 |
| A5. Síntese | `pesquisa.md` | Aprovada em 2026-11-26, com as decisões do dono (seção 4) |

**Portão:** passou em 2026-11-26. A Fase B começa.

## Fase B — Desenho

| Passo | Documento | Estado |
|---|---|---|
| B1. Arquitetura de informação | `arquitetura.md` | Feito em 2026-11-26 |
| B2. Fluxos | `fluxos.md` | Feito em 2026-11-26 |
| B3. Esboços | Dentro do protótipo | Feito em 2026-11-26 |
| B4. Protótipo testado pelo dono | Protótipo navegável (fonte em `scripts/ux/prototipo/`; publicado no claude.ai, sempre no mesmo link, que o dono tem), com o roteiro de tarefas e o contador de toques. As rodadas, os resultados e as decisões: `teste-dono.md` | Encerrado em 2026-11-26. Foram duas rodadas, e o dono parou os testes ao pedir a primeira tela só com nome e nível. A versão 5 é a final |
| B5. Visual Grimório | Telas em alta fidelidade | Cores decididas. Em 2026-11-27, o dono aprovou a estrutura da versão 5 e recusou as cores de base, o marrom quente. Em 2026-12-03, entre seis paletas escuras no protótipo, ele escolheu a **Grafite**: cinza quase neutro em que só o dourado tem cor (tabela abaixo). A paleta está no `:root` do `template.html`, e o `cores.mts` confere o contraste de cada par a cada montagem |
| B6. O padrão escrito | `DESIGN.md` reescrito no branch `grimorio`, com os tokens, a tipografia, os componentes, os padrões de tela, a linguagem e as regras de código. A `main` mantém o padrão de hoje até a publicação | Feito em 2026-12-03 |

**Portão:** o dono aprova o protótipo testado e as telas finais. Só então começa o código. Passou em 2026-12-03: depois de escolher as cores, o dono mandou seguir para a construção.

## Fase C — Construção (branch `grimorio`)

O trabalho fica numa worktree própria, em `.claude/worktrees/grimorio`, e a `main` continua recebendo regra, API e correção. O branch recebe a `main` no começo de cada etapa e é publicado de uma vez, no fim (Fase D).

**Portões a cada commit:** testes, lint, typecheck e build verdes.

| Etapa | Entrega | Pronta quando |
|---|---|---|
| C1. Fundação | <ul><li>Os tokens Grafite no `@theme`, ao lado dos antigos.</li><li>A raiz de 16 px.</li><li>A Inter e a Cormorant Garamond servidas pelo site.</li><li>`lucide-react` e os ícones nossos (`core/ui/icons`: a marca, o d20, o sigilo e o selo).</li><li>`core/brand.ts`.</li><li>O catálogo (`/?catalogo`, só em desenvolvimento).</li><li>Os testes de contraste e de emoji, e o `axe-core`.</li><li>As travas, por pasta (`apps/web/ui-locks.json`): no ESLint e no `uiLocks.test.ts`. Por ora só `core/ui`.</li></ul> | Portões verdes. Feita em 2026-12-03 |
| C2. Componentes | <ul><li>Os de `core/ui` (`DESIGN.md`, Components), cada um com teste e no catálogo.</li><li>A folha do jogo (`PlayDialog`) vira a `Sheet`, com navegação interna e uma pilha só com o voltar do Android.</li></ul> | O dono revisa o catálogo. Feita em 2026-12-03: o dono aprovou o catálogo |
| C3. Casca e galeria | <ul><li>A marca Grimório: o nome em todo lugar e os ícones.</li><li>O `appearance` no `IRpgSystem`: o emblema e a linha de cada sistema.</li><li>A base do `body`.</li><li>A tela de entrar.</li><li>Personagens: a lista com o "⋯" de cada ficha, o filtro a partir de 6 fichas, a folha "Novo personagem", o menu da conta e os avisos.</li></ul> | Travas em `features/` e `app/`. Feita em 2026-12-03 |
| C4. Criador do D&D | <ul><li>O criador e o jogo do D&D sob demanda, com o JS da abertura no limite de 2 MB: feito em 2026-12-04 (`docs/app-instalavel.md`, seção 5).</li><li>A casca do criador, feita em 2026-12-04: o topo com "N de M" e a lista de etapas, a Ajuda lembrada no aparelho, "Falta nesta etapa", "Voltar à Revisão" e o voltar.</li><li>As 9 etapas na ordem nova, cada uma com a Ajuda, o foco no escolhido e "Falta nesta etapa", a Revisão e a ficha pronta: feitas em 2026-12-05.</li><li>A troca, feita em 2026-12-06: o criador novo é o do app, e o antigo saiu. A ficha importada abre na primeira etapa com pendência, na ordem nova, e a galeria conta as etapas do criador.</li><li>O fechamento, em 2026-12-06: a trava também na apresentação do D&D, o rodapé alinhado à página no computador, as fotos finais (390, 360 e 1280 px) e o CLAUDE.md. O JS da abertura ficou em 1,54 MB.</li></ul> | Travas em `systems/dnd5e/creator` e `systems/dnd5e/presentation`. Feita em 2026-12-06 |
| C5. Criador do Ordem | <ul><li>A ordem das etapas, decidida pelo dono em 2026-12-06: Nome e NEX, Atributos, Origem, Classe, Perícias, Trilha e poderes, Poderes paranormais, Rituais, Equipamento e patente e Revisão. Toda escolha de perícia fica em Perícias, os aumentos de atributo do NEX em Atributos, e a personalização na etapa de cada uma (o ritual predileto em Rituais, o ritual da arma Ritualística e a perícia da Lâmina Maldita no cartão da arma).</li><li>O modelo das etapas no motor (`creatorSteps.ts`, o que falta em cada uma), o criador antigo à parte (`legacyCreator/`) e o store no padrão do D&D (gravação automática, "Voltar à Revisão" e Ficha pronta): feitos em 2026-12-06.</li><li>A casca, a Ficha pronta e a etapa Nome e NEX, sobre a peça comum aos dois sistemas, em `/?criador-novo` (só em desenvolvimento) até a troca: feitas em 2026-12-06. As peças do criador que servem às duas fichas subiram ao núcleo.</li><li>As outras etapas, feitas em 2026-12-06 e 2026-12-07 por cinco agentes em paralelo: Atributos, Origem, Classe, Perícias, Trilha e poderes, Poderes paranormais, Rituais, Equipamento e patente e a Revisão. Depois veio a consolidação: as peças repetidas subiram ao núcleo (`core/ui`) ou a `ordem/creator/steps/common/`.</li><li>Uma lista aberta por vez, em 2026-12-07. Nas etapas com um catálogo por espaço (Rituais, Trilha e poderes, Poderes paranormais), só o primeiro espaço que falta abre a lista, e o seguinte abre quando ele se completa (`queued`, no `CollapsibleChoice`). A 390 px, o Graduado do NEX 55% com onze espaços vazios caiu de 47.559 px de página para 5.466 px.</li><li>A regra que a construção achou e não corrigiu, porque regra entra pela `main` com o dono: a sexta rodada de `../ordem-auditoria-regras.md`.</li><li>A troca, feita em 2026-12-07 com o ok do dono às fotos: o criador novo é o do app, e o antigo saiu, com a casca antiga do núcleo (`core/ui/wizard`) e a flag. A ficha importada abre na primeira etapa com pendência, e a galeria conta as etapas do criador, como no D&D.</li><li>O fechamento, em 2026-12-07: as fotos finais (390, 360 e 1280 px, sem estouro nem erro de página), o DESIGN.md (as peças do criador comuns aos dois sistemas e o padrão das etapas do Ordem) e o CLAUDE.md. O JS da abertura ficou em 1,55 MB; o pedaço do Ordem, que desce sob demanda, foi de 148 kB (o criador antigo) a 173 kB (o novo).</li></ul> | Travas em `systems/ordem/creator` e `systems/ordem/presentation`. Feita em 2026-12-07 |
| C6. Jogo do D&D | <ul><li>As abas embaixo.</li><li>O topo que encolhe.</li><li>Os favoritos.</li><li>Regras com busca.</li><li>A folha com navegação interna.</li></ul> | Travas em `systems/dnd5e/play`. Feita em 2026-12-09 |
| C7. Fichas impressas | <ul><li>O `PrintLayout`, as peças da ficha impressa no núcleo (`core/ui/print`) e os tokens de impressão, nos dois sistemas: feitos em 2026-12-09.</li><li>O ajuste do dono, em 2026-12-10: sai a seção "Personagem (preencha a lápis)"; as magias e os rituais viram verbetes, como no livro; o texto longo vai em duas colunas; e as tabelas ganham cabeçalho e linhas alternadas.</li></ul> | PDF conferido. Feita em 2026-12-11, com o ok do dono à versão refeita |
| C8. Limpeza | <ul><li>Saíram a paleta antiga, a Cinzel, a Lora, o `.theme-ordem`, a marca d'água e as sobras do modelo do Vite. O "Carregando…" e o título dentro do texto de regra passaram à Inter. O CSS caiu de 73,2 kB para 62,6 kB, e o que o app guarda para abrir sem internet, de 2.908 KiB (34 arquivos, 14 fontes) para 2.642 KiB (23 arquivos, 4 fontes).</li><li>As travas do padrão valem para o site todo, sem a lista de pastas de fora.</li><li>Saiu o código sem uso: o `pendingReasons.ts` do criador antigo, cujas conferências passaram ao `creatorSteps.test.ts`, e as funções dos motores dos dois sistemas que nada chamava. O resultado dos dados do jogo passou ao `DiceResult` do núcleo.</li><li>As peças da ficha impressa que tinham ficado locais subiram ao núcleo: a tabela com a nota de cada item e as linhas em branco, o título do bloco, a legenda e o aviso. A primeira folha reservada do Ordem passou ao `firstPage` do `PrintLayout`. Duas correções na ficha impressa: a última linha em branco das tabelas voltou a ter o filete, e a ficha do Ordem começa no topo da folha, como a do D&D.</li><li>Os roteiros de `scripts/ux/` refeitos para o app novo, com as medidas de agora em `jornadas-grimorio.md`. O guerreiro de nível 1 caiu de 47 toques, 18 rolagens e 13 telas para 30, 6 e 8. As oito tarefas da mesa caíram de 8 rolagens para 3.</li><li>O CLAUDE.md, o DESIGN.md, o README e os documentos de `docs/` descrevem o app novo.</li></ul> | Nenhuma exceção sobrando. Feita em 2026-12-11 |

### As cores: a paleta Grafite (B5, 2026-12-03)

Um tema só, escuro, como o dono decidiu. A base vem de uma escada de claridade em OKLCH, com matiz 265 e croma 0,006, o que a deixa quase neutra. O destaque é o dourado, em oklch(0,785 0,13 80). As outras cinco candidatas eram a mesma escada em outro matiz: Noite (azul), Ardósia (cinza-azulado mais claro), Musgo (verde), Ameixa (roxo) e a Âmbar das versões 1 a 5. Elas estão no histórico do git, no commit `1820aa5`.

| Token | Valor | Uso |
|---|---|---|
| `sunken` | #0B0C0F | campo |
| `canvas` | #111315 | fundo |
| `surface` | #191B1D | cartão, painel |
| `raised` | #212326 | folha, menu, aviso |
| `line` | #333437 | divisória |
| `line-strong` | #707175 | borda de controle |
| `ink` | #EAEBED | texto |
| `ink-muted` | #B4B6B9 | texto secundário |
| `ink-faint` | #97989B | metadado |
| `accent` | #E4AF4D | ação principal, seleção, foco |
| `accent-hover` | #F3C065 | o botão principal sob o ponteiro |
| `on-accent` | #111315 | texto sobre o dourado |
| `danger` | #ED7665 | dano, erro |
| `success` | #7CC58C | cura, feito |
| `warning` | #E79551 | pendência |
| `info` | #86B7E1 | dica, magia |
| `inverse-accent` | #7B5100 | o "Desfazer" no aviso claro |
| `ordem` | #CA564D | o emblema do Ordem |

**Derivados.** O fundo de 12% de cada estado (`accent-soft`, `warning-soft`, `success-soft`) e a cortina das camadas (`scrim`) saem por `color-mix`. Assim, seguem a paleta sem valor próprio.

**Contraste.** O menor contraste de texto é 5,46:1, do metadado sobre a camada. O texto sobre o fundo dá 15,6:1, e o botão principal, 9,3:1. As bordas de controle, a barra de PV e os emblemas passam de 3:1. A conferência roda a cada montagem do protótipo (`scripts/ux/prototipo/cores.mts`) e vai para os testes do app na construção (C1).

## Como rodar os roteiros

1. Subir a API: `npm run dev:api:local`.
2. Subir o site: `npm run dev -- --port 5199 --strictPort`.
3. Da raiz, rodar um dos roteiros:

   | Roteiro | O que faz | Saída |
   |---|---|---|
   | `node node_modules/tsx/dist/cli.mjs scripts/ux/shots.mts` | Tira as fotos das telas, nos três tamanhos (`UX_DEVICES` escolhe) | `.ux/shots/`, fora do git |
   | `node node_modules/tsx/dist/cli.mjs scripts/ux/journey-creator.mts` | Mede as jornadas do criador: o guerreiro de nível 1, com e sem a Ajuda, a ficha do jogador experiente e um agente do Ordem (`UX_JOURNEY` escolhe) | No terminal |
   | `node node_modules/tsx/dist/cli.mjs scripts/ux/journey-play.mts` | Mede as tarefas de mesa | No terminal |

   A linha de base, de antes do redesenho, está em `jornadas.md`, e as medidas do Grimório, em `jornadas-grimorio.md`.

**O protótipo** não precisa de servidor. `node node_modules/tsx/dist/cli.mjs scripts/ux/prototipo/montar.mts` gera `.ux/prototipo-grimorio.html`, uma página só, com os dados do app embutidos. Ela é publicada para o dono testar.
