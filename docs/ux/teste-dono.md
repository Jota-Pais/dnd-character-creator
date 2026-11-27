# Teste do protótipo pelo dono (Fase B, passo B4)

> O dono é o testador (decisão de 2026-11-26). Cada rodada usa o protótipo publicado (fonte em `scripts/ux/prototipo/`), com um roteiro de tarefas ao lado do celular e o contador de toques do próprio protótipo. O resultado volta pelo "Copiar resultados" do roteiro.

## Rodada 1 (2026-11-26, protótipo v2)

| # | Tarefa | Meta | Toques |
|---|---|---|---|
| 1 | Criar um guerreiro de nível 1, de qualquer raça, até a ficha pronta | ≤ 32 (no app de hoje: 47) | 61 |
| 2 | Pela Revisão de uma ficha (⋯ › Editar ficha), trocar o antecedente e voltar | O "Alterar" leva e traz de volta | 11 |
| 3 | No jogo do Borin, tomar 7 de dano | 3 | 4 |
| 4 | Ver o que rolar para atacar com a Espada Longa e de onde vem o +5 | ≤ 3 | 3 |
| 5 | Fixar a Besta Leve nos favoritos | 1 | 1 |
| 6 | Achar a regra de Agarrar | 2 e a digitação | 10 |
| 7 | Marcar a condição Caído e depois tirar | 2 cada | 14 |
| 8 | Trocar as abas para "em cima" e repetir a tarefa 4 | A preferência | 9 |

No fim do teste, as abas estavam embaixo.

**O que o dono anotou:**
- **Tarefa 1:** "quando eu escolho entrar no guerreiro eu quero só ver as infos dele, e o que é texto fixo e o que é de escolher tá meio difícil de discernir". E também: "tira esse esquema de sugestão, to querendo deixar o sistema mais clean visualmente. a sugestão deveria ser algo opcional, pra quem realmente não entende do jogo, e daí quando a pessoa quisesse a sugestão seria mais destacada pra ajudar ela bastante".
- **Tarefa 7:** "mas tem como atacar de fato? eu botei o caído e li com atacar com a besta, imagino que fosse isso".
- **Tarefa 8:** "não entendi".

### O que a rodada mostrou

1. **A etapa de escolha mistura demais.** Com a lista inteira e o detalhe embaixo, o escolhido se perde. O texto fixo e o que é para escolher têm a mesma aparência.
2. **A sugestão pesa na tela de quem já sabe jogar.** Ela deve ser opcional e, quando ligada, forte.
3. **A busca de regras não foi achada.** A lupa no topo do jogo passou despercebida: foram 10 toques numa tarefa de 2.
4. **A condição não chega ao ataque.** O dono marcou Caído e foi ao ataque procurar o efeito. O protótipo não mostrava nada lá, nem tinha como "atacar de fato".
5. **A tarefa das abas estava mal escrita.** Ela volta na rodada 2, com o passo a passo.

### Decisões do dono

- **Tela limpa por padrão, ajuda opcional.** Os selos "Boa para começar" e a sugestão do livro (antecedente e atributos) só aparecem com a **Ajuda** ligada, e aí em destaque forte. Com ela desligada, a etapa de escolha não tem selo nem cartão de sugestão.
- **Escolheu, vê só o escolhido.** Nos catálogos (classe, raça, antecedente), a lista aparece até a escolha. Depois, a etapa mostra só a opção escolhida, com "Trocar".
- **O fixo e a escolha têm aparências diferentes.**
  - O que a pessoa já ganha é texto simples, em "Você ganha" e "Você já tem".
  - O que é para escolher tem marcador e contador ("escolha 2", "feito"). O marcador é um círculo quando se escolhe uma opção e um quadrado quando se escolhem várias.

## Protótipo v3: o que mudou para a rodada 2

| Achado | Mudança |
|---|---|
| 1 | <ul><li>Os catálogos passam de lista a foco: a etapa mostra o escolhido, com "Você ganha" e "Trocar".</li><li>As escolhas da etapa (estilo de luta, sub-raça) vêm com marcador e contador.</li></ul> |
| 2 | **"Ajuda" no topo do criador, desligada por padrão.** <ul><li>Ligada: um aviso dourado, os destaques e a sugestão do livro com a página.</li><li>Desligada: só uma linha na etapa Classe diz onde ela está.</li></ul> |
| 3 | **Regras vira aba,** no lugar de Notas, com a busca no topo e as regras agrupadas. As Notas vão ao "⋯" do topo |
| 4 | <ul><li>A condição marcada aparece nos ataques: "desvantagem" na linha e "Role 2d20 e use o menor" na folha.</li><li>A folha do ataque ganha "Atacar (gasta a ação do turno)", que marca a ação. Uma frase diz que os dados se rolam na mesa.</li></ul> |
| 5 | A tarefa das abas diz o que fazer, passo a passo |

**Também na v3,** conferido com os dados do app:
- **Escolhas da raça:**
  - em Atributos, o bônus à escolha do meio-elfo e do humano variante;
  - em Perícias e idiomas, as perícias, a ferramenta do anão e o idioma.
- **Escolhas do antecedente:** os idiomas e as ferramentas à escolha, e os itens à escolha.

O caminho do guerreiro humano soldado, contado no Edge a 390 × 844, deu 31 toques.

## Rodada 2 (protótipo v3)

| # | Tarefa | Meta |
|---|---|---|
| 1 | Criar um guerreiro de nível 1 até a ficha pronta, com a Ajuda desligada | ≤ 32 toques |
| 2 | Começar outro personagem com a Ajuda ligada e ver Classe, Antecedente e Atributos | O destaque ajuda? A tela fica limpa com ela desligada? |
| 3 | No jogo do Borin, achar a regra de Agarrar | ≤ 3 toques |
| 4 | Marcar Caído e abrir o ataque da Espada Longa. Depois, tirar o Caído | Dá para ver o que o Caído muda no ataque? |
| 5 | Comparar as abas em cima e embaixo, rolando a aba Ações até o fim | Qual posição e por quê |

### Resultados (2026-11-26)

| # | Toques | O que o dono anotou |
|---|---|---|
| 1 | 38 | "o nível tem que ser escolhido antes da classe e não depois." |
| 2 | 26 | "na ajuda ele não deveria me dar raça e classe boa pra começar e sim ajudar no que escolher, tipo, a classe ok mostrar as mais fáceis, mas raça ele deveria mostrar as que combinariam com aquela classe, mesma coisa pra sub raça e todas as outras coisas" |
| 3 | 5 | Sem anotação. A contagem provavelmente inclui o caminho até o jogo (sair do criador, "Jogar") |
| 4 | 7 | Sem anotação |
| 5 | 0 | Sem resposta. As abas ficaram embaixo, como na rodada 1 |

No fim do teste, a Ajuda estava ligada.

### Decisões do dono

- **O nível vem antes da classe.** Ele decide o que a classe dá e o que ela pede para escolher.
- **A Ajuda ajuda a escolher pelo que já foi escolhido.** Na classe, mostrar as mais fáceis está certo. Na raça e na sub-raça, a Ajuda mostra as que combinam com a classe, e nas outras etapas o mesmo.

**Como o protótipo leu o "combina"**, a validar na rodada 3. É sempre uma conta com números do livro, nunca opinião:
- **Raça e sub-raça:** o que somam nos atributos que a Construção Rápida põe em primeiro e em segundo para a classe. Para o guerreiro, isso é Força ou Destreza e, depois, Constituição (PHB p. 84). Em destaque, as que mais somam no primeiro.
- **Bônus de atributo à escolha** (meio-elfo, humano variante): em destaque, esses mesmos atributos.
- **Perícias:** o bônus de cada uma no teste (o atributo dela mais a proficiência). Em destaque, as de bônus mais alto.
- **Idiomas:** quem fala cada um, e os exóticos com a permissão do Mestre (PHB p. 125).
- **Equipamento:** a CA e o ataque de cada opção com os atributos da pessoa. O livro não sugere equipamento, então nada fica em destaque.
- **Estilo de luta:** o livro não sugere, e a Ajuda diz isso.

**Abas do jogo: embaixo.** Ficaram assim nas duas rodadas, e era a decisão da pesquisa. A comparação sai do roteiro; o dono pode reabrir a questão.

## Protótipo v4: o que mudou para a rodada 3

| Achado | Mudança |
|---|---|
| Nível depois da classe | O nível abre a etapa Classe, acima da lista e acima da classe escolhida |
| Ajuda genérica | A Ajuda olha o que já foi escolhido, como acima. Em cada raça, uma linha dourada diz o que ela soma ("+2 em Força e +2 em Constituição, como Anão da Montanha") |
| 38 toques na tarefa 1 | <ul><li>O último atributo entra sozinho quando só sobra um valor.</li><li>A etapa Nome chega com o foco no campo: no celular, o teclado já abre.</li></ul> |

Com isso, o caminho do guerreiro humano soldado, contado no Edge a 390 × 844, deu 29 toques.

## Fim dos testes (2026-11-26)

A rodada 3 não aconteceu. Com a v4 publicada, o dono encerrou os testes: "não quero ficar fazendo mais teste. muda a primeira tela pra ser nome e nível só".

**A última mudança, na v5 (a versão final):**
- **A primeira tela do criador é só o nome e o nível.** As etapas passam a ser: Nome e nível, Classe, Raça, Antecedente, Atributos, Perícias e idiomas, Magias (só quem conjura), Equipamento e Revisão.
- **A Revisão fecha com "Concluir ficha".**
- **O nome continua obrigatório para concluir, mas não trava o começo.** "Continuar" sem nome abre "Falta nesta etapa", com "Deixar para depois". A Revisão cobra o nome antes de concluir.
- **A barra de progresso começa vazia.** Antes, as Perícias e o Equipamento contavam como feitos antes de haver classe.
- **O roteiro de teste saiu da página.** O protótipo fica como a referência da construção, no mesmo link.

**Medido no Edge a 390 × 844:** o caminho do guerreiro humano soldado continua em 29 toques.

**Como o "combina" da Ajuda ficou:** como na v4, sem a validação da rodada 3. Ele é sempre uma conta com números do livro, e a construção o mantém assim. O dono corrige no uso, se quiser.
