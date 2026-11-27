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
| B5. Visual Grimório | Telas em alta fidelidade | Em curso. Em 2026-11-27, o dono aprovou a estrutura da versão 5 e recusou as cores de base, o marrom quente. A versão 6 do protótipo tem a barra "Cores para escolher", com seis paletas escuras: a mesma escada de claridade em outro matiz e o contraste de cada par conferido. A escolhida vira os tokens, e a barra sai |
| B6. O padrão escrito | DESIGN.md reescrito | Depois do B5 |

**Portão:** o dono aprova o protótipo testado e as telas finais. Só então começa o código.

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
