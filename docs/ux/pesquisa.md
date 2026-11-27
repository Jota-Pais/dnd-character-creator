# Síntese da pesquisa (redesenho, Fase A, passo A5)

> 2026-11-26. Junta:
> - as jornadas medidas (`jornadas.md`);
> - a avaliação heurística (`avaliacao-heuristica.md`);
> - a Construção Rápida do livro (`../regras-construcao-rapida.md`);
> - a comparação com outros apps e os guias (`referencias.md`);
> - os 34 relatos da turma (`../playtest-feedback.md`).
>
> É o portão da Fase A: o dono aprova ou muda as decisões da seção 4 antes do desenho. Ele é o testador, e a validação do protótipo, na Fase B, também é dele.

## 1. O que trava hoje, em ordem

Ordem por impacto na visão do produto (uma ficha em poucos minutos, com controle total e prazer) e pela frequência com que acontece.

| # | Problema | Impacto | Frequência | Evidência |
|---|---|---|---|---|
| 1 | **Criar leva muito e tem voltas.** O guerreiro de nível 1, pelo caminho mais curto, custa 47 toques, 18 rolagens e 13 telas, com 2 voltas forçadas e 2 telas sem nada a fazer | Alto | Toda ficha | Jornada do guerreiro; heurísticas C5, C6, C13 |
| 2 | **O que falta só aparece no fim.** O "Continuar" deixa passar sem avisar, e a escolha pode estar num painel fechado | Alto | Toda escolha fora da primeira tela | Jornada (o idioma do humano); C3, C4; o relato F30 ("CTA dizendo o que falta") |
| 3 | **Decidir sem saber o que a opção faz ou libera depois** | Alto | Os catálogos longos | Relatos F1, F8, F11; C10 (23 armas sem guia, inclusive de duas mãos com escudo) |
| 4 | **No jogo, o celular sobra pouca tela para o conteúdo.** ~600 dos 844 px são vitais, painel de PV e abas; a barra de abas some ao rolar | Alto | Toda sessão | Jornada da mesa (1 a 2 rolagens por tarefa); J1, J2 |
| 5 | **A aparência muda por tela e por opção.** <ul><li>O botão principal muda de cor por opção (contraste reprovado em 6 classes).</li><li>Emoji no lugar de ícone.</li><li>Cinzel pequena.</li><li>Duas identidades, uma por sistema.</li></ul> | Médio-alto ("tá muito feio") | Em toda tela | C7, C8, J3, G6, O1 |
| 6 | **A galeria é carregada:** 7 controles antes da primeira ficha, e ações em glifos de 35 px | Médio | Toda abertura | G1 a G5 |
| 7 | **Revisão longa e números que estouram a 390 px** | Médio | Toda ficha | C12, C15 |
| 8 | **O jargão não se explica na hora** | Médio | Iniciantes | C14 |
| 9 | **O código da tela não tem padrão.** Só 6 componentes compartilhados e o estilo copiado à mão: cada mudança custa caro e gera inconsistência | Alto para evoluir | Toda mudança de tela | Plano, Parte 1.1 |

## 2. As hipóteses e o que a pesquisa diz delas

| Hipótese | A favor | Contra ou risco | Recomendação |
|---|---|---|---|
| **C1. Criação Rápida** (a classe e a raça; o resto pela Construção Rápida do livro, com "Trocar" em tudo) | <ul><li>O livro tem a sugestão das 12 classes (p. 11).</li><li>Hoje o guerreiro custa 47 toques.</li><li>O Quickbuilder do D&D Beyond custa ~10 cliques.</li></ul> | <ul><li>O D&D Beyond diz que o rápido dele é pouco usado.</li><li>O livro não cobre perícias, equipamento, raça e subclasse do 1º nível, que o Rápido teria de perguntar.</li></ul> | **Sim, no nível 1.** O livro só sugere para o 1º nível. Onde ele não sugere, o Rápido faz uma pergunta curta. Acima do 1º, Passo a passo |
| **C2. Nova ordem das etapas, com perícias e idiomas numa etapa só, depois de raça, classe e antecedente** | <ul><li>A volta forçada da jornada vem da ordem.</li><li>O motor já exclui por fonte o que outra fonte dá (o mesmo que o Ordem faz numa etapa de Perícias).</li><li>Com tudo escolhido antes, a perícia repetida deixa de existir no caminho comum.</li></ul> | <ul><li>Muda um fluxo que a turma conhece.</li><li>Os testes da etapa Classe mudam junto.</li></ul> | **Sim.** Classe → Raça → Antecedente → Atributos (e Aprimoramentos, se houver) → Perícias, ferramentas e idiomas → Magias (se houver) → Equipamento → Revisão. O nome vai ao fim, com os toques finais, como no Quickbuilder |
| **C3. Etapas que se adaptam e se contam ("2/3")** | <ul><li>2 telas vazias na jornada.</li><li>Roll20 e Wanderer's Guide.</li></ul> | — | **Sim** |
| **C4. Decisão informada:** <ul><li>o papel no grupo;</li><li>a complexidade;</li><li>os números;</li><li>o que vem nos próximos níveis;</li><li>só o elegível, com destaques primeiro.</li></ul> | <ul><li>Relatos F1, F8 e F11.</li><li>As 23 armas.</li><li>Os outros apps e os guias de catálogo.</li></ul> | As etiquetas de complexidade precisam de critério, não de opinião | **Sim.** A complexidade sai de um critério escrito, conferido na Fase B |
| **C5. "Continuar" que avisa na hora o que falta** | <ul><li>O idioma escondido da jornada.</li><li>C3 e C4.</li><li>GOV.UK e Baymard.</li><li>O pedido do F30.</li></ul> | A navegação livre (F19) precisa continuar | **Sim, com saída:** no toque, o resumo do que falta, com o foco nele, mais "Resolver agora" e "Deixar para depois". A lista de etapas continua livre |
| **C6. Ficha pronta** (o selo, e "Jogar", "Imprimir" e "Ajustar") | <ul><li>O D&D Beyond ("Sheet Ready").</li><li>O pico emocional que os guias recomendam ter um só.</li></ul> | — | **Sim.** É o único momento alto da criação |
| **C7. Toques finais opcionais:** <ul><li>personalidade, ideal, vínculo e defeito, das tabelas do antecedente;</li><li>a bugiganga sorteada;</li><li>"por que ele está nesta aventura?".</li></ul> | <ul><li>O C.R.I.S.</li><li>As queixas do D&D Beyond 2024 sobre perder a parte de interpretação.</li><li>`trinkets.json` está pronto e ninguém usa.</li></ul> | São campos novos no draft: o schema da sincronização sobe | **Sim, opcional**, no fim, junto com o nome |
| **C8. Níveis acima do 1º em seções com contador** | Wanderer's Guide, Pathbuilder | — | **Sim**, detalhado na Fase B |
| **C9. Jargão explicado ao lado** | C14 e os guias | — | **Sim**, com o `glossary.ts` ampliado |
| **C10. "Surpreenda-me"** | <ul><li>O D&D Beyond.</li><li>O livro do Ordem (a origem por 2d20).</li></ul> | — | **Sim, simples**, dentro do Rápido |
| **J1. Abas embaixo no celular, de 4 a 5** | <ul><li>1 a 2 rolagens por tarefa.</li><li>C.R.I.S. e o guia do Android.</li></ul> | Os guias dizem "abas" para seções dentro de um contexto, e a barra de baixo para destinos de topo | **Sim, para testar no protótipo** (embaixo × em cima fixa) |
| **J2. Cabeçalho que encolhe** | ~600 de 844 px ocupados | — | **Sim** |
| **J3. Favoritos no topo de Ações** | D&D Beyond 2024 | É um campo novo no estado de jogo, e uma funcionalidade a mais | **Depois do redesenho**, se você quiser |
| **J4. Todo número na linha, com marca no que um efeito ligado mudou** | <ul><li>A fórmula já está na linha.</li><li>A Roll20 marca o número mudado.</li></ul> | — | **Sim** |
| **J5. Agir de dentro da folha, sem folha sobre folha** | NN/g, Apple HIG | Hoje há folhas empilhadas | **Sim** |
| **J6. Busca na ficha; Regras vira busca** | Um relato do EN World: a regra achada em 40 s em vez de 8 min | — | **Sim** |
| **J7. PV sempre alcançável, inclusive a 0 PV** | O erro do Demiplane | — | **Sim** (requisito) |
| **G1. Galeria enxuta:** uma ação principal por ficha, o resto no "⋯", filtros só a partir de 6 fichas | G1 a G5 | — | **Sim** |
| **G2. "Novo personagem":** o sistema, depois a entrada (Rápido ou Passo a passo) | Os outros apps | — | **Sim** |

**Fica fora deste redesenho:**
- personagens prontos ("Pronto"): o Rápido cobre o caso;
- favoritos no jogo (J3);
- o tema claro.

## 3. Metas, medidas pelos roteiros de `scripts/ux/`

| Medida (celular) | Hoje | Meta |
|---|---|---|
| Guerreiro humano de nível 1, Passo a passo | 47 toques, 18 rolagens, 13 telas, 2 voltas, 2 telas vazias | ≤ 32 toques, ≤ 6 rolagens, 0 voltas forçadas, 0 telas vazias |
| Pendência avisada | Só na Revisão | Na etapa, no toque em "Continuar" |
| Botão principal | Muda de cor; reprova o contraste em 6 classes | Uma cor só, ≥ 4,5:1 em todas as etapas |
| Na mesa, com a aba certa aberta | 1 a 2 rolagens por tarefa | 0 rolagens para dano, cura, o que rolar e conjurar |
| Dano ou cura | 3 toques (com o número) | 3 toques (com o número), sem rolagem |
| Conjurar | 3 toques a partir da aba | 2 toques a partir da aba (Conjurar + nível) |
| Alvos de toque | Glifos de 35 px | Todos ≥ 44 px |

## 4. Decisões do dono (2026-11-26) — fecham a Fase A

| Tema | Decisão |
|---|---|
| Criação Rápida (C1) | **Não.** Só o Passo a passo. Sem o Rápido, o "Surpreenda-me" (C10) também sai. A Construção Rápida digitalizada continua útil como recomendação dentro do Passo a passo (C4: "Recomendado para começar", com a fonte do livro) |
| Ordem das etapas do D&D (C2) | **A nova ordem**, na seguinte sequência: <ol><li>Classe</li><li>Raça</li><li>Antecedente</li><li>Atributos (+ Aprimoramentos, se houver)</li><li>Perícias, ferramentas e idiomas</li><li>Magias (só quem conjura)</li><li>Equipamento</li><li>Revisão</li><li>Nome</li></ol>Etapa sem nada a fazer não aparece. Cada etapa mostra o que falta. Como os toques finais ficaram de fora, a última etapa é só o nome. **Revista no fim dos testes (2026-11-26, `teste-dono.md`):** o nome e o nível passaram a ser a primeira tela, e a Revisão fecha a ficha |
| Jogo (J1, J2, J6) | **Reorganizar:** abas embaixo no celular (4 ou 5, testadas contra "em cima fixas" no protótipo), topo que encolhe para uma linha ao rolar, Regras como busca dentro da ficha |
| Extras | **Entram:** favoritos no jogo (J3) e ficha pronta com selo (C6). **Ficam de fora:** os toques finais (C7) e o "Surpreenda-me" (C10) |

**Seguem como recomendado na seção 2**, porque o dono não pediu mudança:
- "Continuar" que avisa na hora o que falta, com "Resolver agora" e "Deixar para depois" (C5);
- etapas que se contam e somem quando vazias (C3);
- decisão informada nos catálogos (C4);
- níveis acima do 1º em seções (C8);
- jargão explicado ao lado (C9);
- número na linha com marca de efeito (J4);
- agir de dentro da folha, sem empilhar (J5);
- PV sempre alcançável (J7);
- galeria enxuta (G1);
- "Novo personagem" escolhendo o sistema (G2).

**As metas da seção 3 valem sem a linha do Rápido.** Os favoritos são um campo novo no estado de jogo, então `PLAY_STATE_SYNC_SCHEMA` sobe.

A Fase B começa pela arquitetura de informação e pelos fluxos, com estas decisões.
