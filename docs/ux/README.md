# Redesenho Grimório — pesquisa e desenho de UX

Material da Fase A (pesquisa) e, depois, da Fase B (desenho). O plano e as regras do período estão em "Redesenho em curso" no CLAUDE.md.

## Fase A — Pesquisa

| Passo | Documento | Estado |
|---|---|---|
| A1. Jornadas medidas | `jornadas.md` (roteiros em `scripts/ux/`) | Feito em 2026-11-26 |
| A2. Avaliação heurística | `avaliacao-heuristica.md` | Feito em 2026-11-26 |
| A3. Construção Rápida | `../regras-construcao-rapida.md` | Feito em 2026-11-26 |
| Comparação com outros apps e guias | `referencias.md` | Feito em 2026-11-26 |
| A4. Ouvir a turma | `kit-pesquisa-turma.md` (o roteiro); as anotações voltam do dono | Esperando as conversas |
| A5. Síntese | `pesquisa.md` | Depois da A4 |

**Portão:** o dono aprova a síntese antes da Fase B.

## Como rodar os roteiros

1. Subir a API: `npm run dev:api:local`.
2. Subir o site: `npm run dev -- --port 5199 --strictPort`.
3. Da raiz, rodar um dos roteiros:

   | Roteiro | O que faz | Saída |
   |---|---|---|
   | `node node_modules/tsx/dist/cli.mjs scripts/ux/shots.mts` | Tira as fotos das telas | `.ux/shots/`, fora do git |
   | `node node_modules/tsx/dist/cli.mjs scripts/ux/journey-creator.mts` | Mede a jornada do guerreiro de nível 1 | No terminal |
   | `node node_modules/tsx/dist/cli.mjs scripts/ux/journey-play.mts` | Mede as tarefas de mesa | No terminal |
