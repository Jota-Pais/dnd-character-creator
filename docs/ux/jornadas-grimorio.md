# Jornadas medidas no Grimório (C8)

> Medido em 2026-12-11 no branch `grimorio` (a partir do commit 834a3d3f), com os roteiros de `scripts/ux/` refeitos para as telas novas. A linha de base é a de `jornadas.md`, medida em 2026-11-26 no app de antes do redesenho. A Fase D mede de novo antes da publicação.

## Como medimos

- **Os roteiros** e os comandos são os da linha de base (`jornadas.md`, "Como medimos"): o Edge pelo `playwright-core`, no celular de 390 × 844, contra o site e a API locais.
- **As medidas também são as da linha de base:**
  - toques, com o campo digitado valendo 1;
  - campos digitados;
  - rolagens até o próximo controle;
  - telas, que são as etapas que aparecem.

  É o piso: o caminho mais curto de quem já sabe o que quer. Entram também as **escolhas**, os toques que decidem algo da ficha.
- **A rolagem é conferida no ponto.** Ela conta quando o controle não está inteiro à vista antes do toque: fora da tela, sob o topo ou o rodapé presos, ou fora da parte à vista de uma folha. A conferência é pelo `elementFromPoint` nas bordas dele. Na linha de base, a conta era a caixa do controle contra a altura da tela menos o rodapé. O sentido é o mesmo, e o relato de cada rolagem diz o motivo.
- **Nenhum roteiro mexe no app.**

## Antes × agora

### Criar o guerreiro humano de nível 1 (o iniciante)

O iniciante segue a Construção Rápida do livro (PHB p. 84: Força, depois Constituição; antecedente Soldado).

| Medida | Antes | Agora, Ajuda desligada | Agora, com a Ajuda |
|---|---|---|---|
| Toques | 47 | **30** | **30** |
| Campos digitados | 1 | 1 | 1 |
| Rolagens | 18 | **6** | **6** |
| Telas | 13 | **8** | **8** |
| Voltas a etapa anterior | 2 | **0** | **0** |
| Decisões | cerca de 24 (estimativa) | 19 toques de escolha | 18 toques de escolha |

- **Sumiram as duas telas sem nada a fazer.** Aprimoramentos e Magias não aparecem para o guerreiro de nível 1.
- **Sumiram as duas voltas:**
  - o Antecedente vem antes das Perícias, e o Atletismo do Soldado nem é oferecido na lista da classe;
  - o idioma do humano está na etapa Perícias e idiomas, à vista.
- **Os atributos custam 5 toques, contra 12 de `select`.** Cada toque dá o maior valor que sobrou, e o último atributo recebe o último valor sozinho.
- **A arma marcial abre uma lista com as de uma mão primeiro.**
- **Com a Ajuda,** a sugestão do livro paga o toque nela: "Pôr 15 em Força e 14 em Constituição" é 1 toque no lugar de 2. As rolagens mudam de lugar:
  - o Guerreiro fica à vista;
  - o Humano, a Percepção e a Cota de Malha saem dela.

### A ficha do jogador experiente

Bardo 4 (Colégio do Conhecimento) / Ladino 1, Humano Variante, Charlatão: o relato F34.

| Medida | Antes | Agora |
|---|---|---|
| Como foi medida | contagem pelo motor, sem roteiro | pela tela, do zero |
| Toques | — | **63** |
| Campos digitados | — | 1 |
| Rolagens | — | **19** |
| Telas | — | **9** |
| Decisões depois do básico | cerca de 37 | **35** |
| Decisões no total | uns 50 | **47** toques de escolha, mais o nome |

- **As decisões são as mesmas.** Quem as pede é a regra, e o redesenho não tira nenhuma.
- **Por etapa, depois do básico:**
  - bônus da raça 2, talento 1, incremento 2;
  - perícias, ferramentas e idiomas 16;
  - magias 10;
  - equipamento 4, com a ferramenta de trapaça do Charlatão.
- **O básico custa 12 escolhas:**
  - o nível (4 toques no "+");
  - Bardo, Colégio do Conhecimento e Ladino;
  - Humano e Variante;
  - Charlatão;
  - 5 toques nos atributos.

  O método já vem marcado (arranjo padrão), e o Ladino entra com 1 nível, tirado do Bardo.
- **O que mais pesa é a rolagem:**
  - 7 nas 10 magias: a lista do bardo é longa, com o "Ler" de cada uma, mesmo escolhendo de cima para baixo;
  - 4 nos Atributos, onde moram também o bônus do Humano Variante, o talento e o incremento.

### Criar um agente do Ordem Paranormal (Combatente Militar, NEX 5%)

A jornada leva arma, munição e proteção: Pistola, Balas Curtas e Proteção Leve.

| Medida | Antes | Agora |
|---|---|---|
| Etapas | 10 (nas fotos) | **7** no NEX 5% (Trilha, Poderes e Rituais não aparecem) |
| Perícias abertas antes da Classe | uma tela inteira de "Falta um passo antes" | **um aviso dentro da etapa**: "Falta escolher a origem e a classe", com o "Escolher a origem" |
| Toques | sem roteiro | **27** |
| Campos digitados | — | 1 |
| Rolagens | — | **6** |
| Telas | — | **7** |
| Escolhas | — | 13 |

Na folha de itens, depois da Pistola, no fim da lista, o filtro de tipo fica lá em cima: trocar para "Munições" pede rolar de volta.

### Na mesa (celular, a partir da tela do jogo)

| Tarefa | Antes: toques / campos / rolagens | Agora: toques / campos / rolagens | Nos melhores apps |
|---|---|---|---|
| Abrir o jogo a partir da galeria | 1 / 0 / 1 | 1 / 0 / **0** | — |
| Tomar 7 de dano | 3 / 1 / 0 | 3 / 1 / 0 | 2 + o número |
| Curar 3 | 3 / 1 / 0 | 3 / 1 / 0 | 2 + o número |
| Ver o que rolar num ataque | 1 (ler) / 2 (de onde vem); 0; 1 | **0** (o +5 na linha) / 1 (a folha com "1d20 + 5") / 2 (de onde vem); 0; **0** | 0 / 1 |
| Entrar em fúria (aba Ações) | 1 / 0 / 1 | 1 / 0 / 1 | — |
| Pôr a condição Caído | 2 / 0 / 2 | 2 / 0 / **0** (+1 para fechar a folha, fora da conta) | 2 |
| Descanso curto | 2 / 0 / 2 (com a aba Estado aberta) | **3** / 0 / **1** (do topo, de qualquer aba) | — |
| Conjurar Mísseis Mágicos | 3 / 0 / 1 | 3 / 0 / 1 | 2 (Conjurar + nível) |

- **As rolagens caem de 8 para 3 nas oito tarefas.** O dano, a cura, a condição e o descanso moram no topo, que fica preso, e as abas estão embaixo. O jogo abre na aba Ações, com o +5 do ataque à vista.
- **O que ainda rola:**
  - o "Usar: Entrar em fúria", no grupo Ação bônus, abaixo da dobra;
  - o "Conjurar: Mísseis Mágicos", abaixo da dobra na aba Magia;
  - o "Descanso", que no caso medido saiu da tela de lado (ver abaixo).
- **O descanso custa 1 toque a mais:** "Descanso", "Descanso curto", "Concluir descanso curto". Em troca, sai do topo, sem rolagem, de qualquer aba.
- **A condição custa 1 toque a mais para seguir jogando.** A folha "Condições" fica aberta depois do Caído, e fechá-la é mais 1 toque. Antes, o interruptor ficava na própria aba Estado.

## O que a medição achou

Nenhuma jornada parou: as quatro do criador e as oito tarefas da mesa foram até o fim. O "Continuar" não abriu a folha "Falta nesta etapa" em nenhuma etapa. As fotos, nos três tamanhos, não tiveram erro de página nem do console.

**Os chips do topo do jogo saem da tela.** Com a ficha em fúria e Caída, a faixa de chips do topo passa da largura da tela, a 390 e a 360 px:
- **Com o topo inteiro,** o "Descanso" começa logo depois da borda.
- **Com o topo encolhido,** em que a CA entra na faixa, o "+ condição" fica cortado e o "Descanso" sai inteiro da tela.

Para descansar ou pôr outra condição, é preciso deslizar a faixa de lado. Foi a única rolagem da tarefa "Descanso curto".

A causa é que cada condição e cada efeito ligado ganham um chip e empurram os dois atalhos fixos para fora. A faixa desliza de propósito (DESIGN.md, Jogo): ela rola de lado, sem barra de rolagem, e o chip cortado na borda é a única pista de que há mais. O protótipo testado pelo dono quebrava a faixa em duas linhas. A decisão é do dono: `../pendencias-do-dono.md`.

## Os roteiros

- `scripts/ux/journey-creator.mts`: as jornadas do criador, pela tela. `UX_JOURNEY` escolhe entre `guerreiro`, `guerreiro-ajuda`, `experiente` e `ordem`; sem ela, roda todas.
- `scripts/ux/journey-play.mts`: as tarefas da mesa.
- `scripts/ux/shots.mts`: as fotos, em `.ux/shots/`, fora do git. Por padrão saem nos três tamanhos; `UX_DEVICES` escolhe os tamanhos, e `UX_SHOTS`, a pasta.
- `scripts/ux/measure.mts`: o que os três têm em comum, que é o navegador, a conta nova e a contagem.
- Com `UX_DUMP=1`, o roteiro que parar mostra a árvore de acessibilidade da tela.

As fotos saem a 390 × 844 (`cel-`), 360 × 640 (`cel-pequeno-`) e 1280 × 800 (`pc-`):

| Números | O que mostram |
|---|---|
| 01 a 03 | Entrar, a galeria (e inteira) e o "Novo personagem" |
| 10 | A lista de etapas, no celular |
| 11 a 19 | As 9 etapas do Krusk Arcano (bárbaro 2 / mago 1, completo) |
| 20 | A Ficha pronta |
| 21 a 25 | As abas do jogo (Ações, Testes, Magia, Estado, Regras), cada uma também inteira |
| 27 | A folha de dano |
| 28 | As notas da sessão |
| 31 a 37 | As 7 etapas do Ordem com a Agente Lia só com o nome. A 35 são as Perícias antes da Classe |
