# Jornadas medidas (redesenho, Fase A, passo A1)

> Medido em 2026-11-26 no app de hoje, antes do redesenho. É a linha de base: as mesmas jornadas são medidas de novo na publicação (Fase D) e precisam melhorar. Plano em "Redesenho em curso" no CLAUDE.md. A medida no Grimório, na C8, está em `jornadas-grimorio.md`.

## Como medimos

- **Os roteiros** estão em `scripts/ux/`: `journey-creator.mts`, `journey-play.mts` e `shots.mts`, para as fotos. Rodam com o Playwright no Edge, no celular de 390 × 844, contra o site e a API locais:
  - `npm run dev:api:local`
  - `npm run dev -- --port 5199 --strictPort`
  - `node node_modules/tsx/dist/cli.mjs scripts/ux/<roteiro>.mts`
- **O que se conta:**
  - **toques:** um campo digitado vale 1, e o `select` nativo vale 2 (abrir e escolher);
  - **campos digitados;**
  - **rolagens:** o próximo controle estava fora da tela, ou atrás do rodapé fixo do criador;
  - **telas:** cada etapa que aparece, contando as repetidas.
- **É o piso, não a média.** O roteiro segue o caminho mais curto que a tela permite, como quem já sabe o que quer. Gente de verdade lê, explora e erra, então o número real é maior. Tempo e hesitação aparecem no teste do dono sobre o protótipo (Fase B) e nos relatos da turma (`docs/playtest-feedback.md`).

## Criar um guerreiro humano de nível 1 (o iniciante)

Um iniciante que segue a Construção Rápida do guerreiro (PHB p. 84: Força, depois Constituição; antecedente Soldado; `docs/regras-construcao-rapida.md`).

**Total: 47 toques, 18 rolagens e 13 telas, com 1 campo digitado. Cerca de 24 decisões.**

| Tela | Toques | O que aconteceu |
|---|---|---|
| Galeria | 2 | "Novo personagem", "D&D 5e" |
| 1. Nome | 2 | O nome; o "Iniciar a Aventura" fica abaixo da dobra (rolagem) |
| 2. Raça | 2 | "Humano", "Continuar". O idioma extra do humano fica mais abaixo, no painel de detalhes, e **passa despercebido** |
| 3. Classe | 5 | "Guerreiro" (7º cartão, rolagem), 2 perícias (Atletismo, Percepção), estilo Defesa, "Continuar" |
| 4. Atributos | 14 | "Array Padrão", 6 `select` sem rótulo (12 toques), "Continuar" |
| 5. Aprimoramentos | 1 | Nada a fazer no guerreiro de nível 1: só "Continuar" |
| 6. Magias | 1 | "Bárbaro/Guerreiro não usa magia no nível 1": só "Continuar" |
| 7. Antecedente | 4 | "Soldado", a ferramenta e o item (dois "Baralho de Cartas" seguidos, um de cada). O Soldado **repete o Atletismo** da classe, e o app manda trocar: "Trocar em Classe →" |
| 3. Classe (volta) | 3 | Desmarca "⚠ Atletismo", marca Sobrevivência, volta ao Antecedente pelo indicador (o indicador saiu de vista: rolagem) |
| 7. Antecedente | 1 | "Continuar" |
| 8. Equipamento | 7 | "Equipamento Padrão", 4 opções e **1 arma entre 23 armas marciais**, "Continuar" |
| 9. Revisão | 1 | "Concluir" bloqueado: "Falta 1 etapa para fechar a ficha — Humano: escolha mais 1 idioma". Toque em "Preencher →" |
| 2. Raça (volta) | 3 | O painel de detalhes **volta fechado** no celular: "Detalhes ▼", o idioma, a Revisão pelo indicador |
| 9. Revisão | 1 | "Concluir" |

**O que a jornada mostra**

1. **Duas telas sem nada a fazer.** Aprimoramentos e Magias aparecem para quem não tem escolha nelas: 2 toques e 2 das 13 telas.
2. **A ordem das etapas provoca retrabalho.**
   - A classe vem antes do antecedente, então o antecedente que o próprio livro sugere repete a perícia escolhida.
   - O app avisa e dá o atalho, mas a volta custa 4 toques e 2 telas.
   - Não houve aviso de que o antecedente ainda podia dar perícias.
3. **A pendência só aparece no fim.**
   - O "Continuar" deixa passar o idioma em aberto, que só reaparece na Revisão, 7 telas depois.
   - A escolha mora num painel recolhível, que no celular volta fechado.
   - A volta custa 5 toques e 2 telas.
4. **Atributos em 6 `select` sem rótulo.** São 12 toques, e o nome de cada um para o leitor de tela é a lista de valores. A sugestão do livro (Força, depois Constituição) não aparece.
5. **Escolha demais sem guia.** A opção "arma marcial + escudo" abre 23 armas sem recomendação, e entre elas vêm as de duas mãos, que não se usam com escudo.
6. **18 rolagens até o próximo controle.** O botão de avançar da primeira tela fica abaixo da dobra, e o indicador de etapas sai de vista ao rolar.

Sem as duas voltas e as duas telas vazias, seriam 37 toques. O redesenho mira menos que isso no Passo a passo e bem menos no Rápido (hipótese C1).

## Ficha de jogador experiente: Bardo 4 (Colégio do Conhecimento) / Ladino 1, Humano Variante, Charlatão

É o caso do relato F34 ("bad wolf") com um nível de ladino. Montar uma multiclasse inteira por roteiro custa caro e não acrescenta: o tempo de gente sai das sessões. Aqui, a contagem de decisões pelo motor (`getPendingSteps`, as mesmas pendências da Revisão), depois de escolhidos raça, classes, níveis e antecedente:

| Etapa | Decisões | O que falta |
|---|---|---|
| Raça | 5 | +1 em 2 atributos, 1 perícia, o talento racial, 1 idioma |
| Classe | 14 | <ul><li>Bardo: 3 perícias, 3 instrumentos, 3 perícias do Colégio do Conhecimento, 2 da Aptidão.</li><li>Ladino: 1 perícia, 2 da Especialização.</li></ul> |
| Aprimoramentos | ~2 | O incremento do 4º nível: +2 em atributos ou um talento |
| Magias | 10 | 3 truques e 7 magias |
| Antecedente | 1 | As ferramentas de trapaça do Charlatão |
| Equipamento | ~4 | O método e as opções do bardo |

São **cerca de 37 decisões depois do básico**, e uns 50 no total, com nome, nível, raça, sub-raça, classes, subclasse, divisão de níveis, antecedente, método e os 6 atributos.

## Ordem Paranormal

Não há roteiro. O caso experiente do Ordem (um agente com itens modificados e amaldiçoados, os relatos F12 a F21) entra no teste do dono sobre o protótipo.

Nas fotos aparecem:
- **10 etapas;**
- **uma tela inteira** de "Falta um passo antes" ao abrir Perícias antes da Classe;
- **a identidade própria do Ordem:** vermelho, o símbolo girando no fundo.

## Na mesa (celular, a partir da tela do jogo)

| Tarefa | Toques | Campos | Rolagens | Nos melhores apps | Observação |
|---|---|---|---|---|---|
| Abrir o jogo a partir da galeria | 1 | 0 | 1 | — | O "Jogar" da segunda ficha já fica abaixo da dobra |
| Tomar 7 de dano | 3 | 1 | 0 | 2 + o número | O painel de PV está sempre à vista |
| Curar 3 | 3 | 1 | 0 | 2 + o número | |
| Ver o que rolar num ataque | 1 (ler) / 2 (de onde vem) | 0 | 1 | 0 / 1 | A fórmula está na linha ("1d20 + 5"), mas abaixo dos vitais e do painel de PV |
| Entrar em fúria (na aba Ações) | 1 | 0 | 1 | — | |
| Pôr a condição Caído | 2 | 0 | 2 | 2 | A barra de abas saiu de vista; a seção de condições fica mais abaixo |
| Descanso curto (na aba Estado) | 2 | 0 | 2 | — | Uma vez por sessão |
| Conjurar Mísseis Mágicos | 3 | 0 | 1 | 2 (Conjurar + nível) | Aba Magia, "Conjurar", "Conjurar" na folha |

**O que a mesa mostra**
- **Os toques já estão perto dos melhores apps.** O que pesa é a rolagem.
- **No celular, sobra pouca tela para o conteúdo:** os vitais, o painel de PV e a barra de abas ocupam cerca de 600 dos 844 px, e o conteúdo de cada aba começa abaixo da dobra.
- **A barra de abas não fica fixa.** Ao rolar no meio de uma aba, trocar de aba pede voltar ao topo.

Isso apoia as hipóteses J1 e J2 da Parte 2 do plano: abas embaixo, ao alcance do polegar, e o cabeçalho que encolhe.

## O que leva à síntese (A5)

| Medida de hoje (celular) | Hipótese que ela apoia |
|---|---|
| Criar o guerreiro de nível 1: 47 toques, 18 rolagens, 13 telas, 2 voltas | C1 (Rápido), C2 (ordem das etapas), C3 (etapas que se adaptam), C5 (pendência na hora) |
| A pendência só no fim, numa escolha escondida | C5, e a regra 5 dos guias (o "Continuar" mostra e leva ao que falta) |
| 23 armas sem guia; atributos sem a sugestão do livro | C1 e C4 (recomendado já preenchido, destaques primeiro) |
| Na mesa: tarefas com 1 a 3 toques, mas 1 a 2 rolagens cada | J1 (abas embaixo), J2 (cabeçalho que encolhe) |
