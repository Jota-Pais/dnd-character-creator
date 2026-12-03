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
| B6. O padrão escrito | DESIGN.md reescrito | Depois do B5 |

**Portão:** o dono aprova o protótipo testado e as telas finais. Só então começa o código.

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
   | `node node_modules/tsx/dist/cli.mjs scripts/ux/shots.mts` | Tira as fotos das telas | `.ux/shots/`, fora do git |
   | `node node_modules/tsx/dist/cli.mjs scripts/ux/journey-creator.mts` | Mede a jornada do guerreiro de nível 1 | No terminal |
   | `node node_modules/tsx/dist/cli.mjs scripts/ux/journey-play.mts` | Mede as tarefas de mesa | No terminal |

**O protótipo** não precisa de servidor. `node node_modules/tsx/dist/cli.mjs scripts/ux/prototipo/montar.mts` gera `.ux/prototipo-grimorio.html`, uma página só, com os dados do app embutidos. Ela é publicada para o dono testar.
