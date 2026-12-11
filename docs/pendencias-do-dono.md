# Pendências do dono

O que espera uma decisão sua, num lugar só. O trabalho segue sem esperar as respostas, que você dá
em lote, quando tiver tempo.

Cada item traz a minha recomendação. Para seguir a recomendação, basta responder "ok"; escreva
alguma coisa só onde discordar. O que for respondido sai daqui e vai para onde mora: o CLAUDE.md, o
DESIGN.md ou os dados, cada um no seu commit.

A mesma lista pode ir para uma página onde você responde com um toque e vê as imagens a aprovar. É o
arquivo `grimorio-c6-notas\pagina-pendencias\index.html`, na pasta do projeto em
`C:\Users\jotap\.claude\projects\`, que abre direto no navegador. O botão "Copiar respostas" leva as
respostas para o Claude Code.

Atualizado em 2026-12-11, depois da C8: a ficha impressa refeita e o plano da C8 saíram da lista, e
entrou um ponto do jogo que a medição das jornadas achou (item 1).

## Em andamento (não precisa responder)

- **A C7 e a C8.** Tomei o seu "ok pode continuar" como o ok à ficha impressa refeita e ao plano da
  C8. A C8 acabou em 2026-12-11, e o que ela fez está em `docs/ux/README.md`, na linha dela. Para
  você, mudam o "Carregando…", na letra nova, e, no jogo, o total dos dados, na letra dos números e
  com o sinal de menos de verdade. Na ficha impressa, a última linha em branco das tabelas voltou a
  aparecer, e a do Ordem começa no topo da folha, como a do D&D. Se a C7 ainda tinha ajuste, é só
  dizer.
- **As regras do D&D** que você aprovou (Velocidade, o pacote em cinco classes, o martelo e a cota
  do clérigo, as preparadas e as correções pequenas) estão na `main` e no Grimório. Elas só chegam à
  turma com a publicação da `main` (item 3).
- **As regras do Ordem** que você aprovou (M1 a M40, a Âncora Temporal e o F29 mantido) estão no
  Grimório, fora a M23, que espera o item 2.2. Chegam à turma com o redesenho, e não com a
  publicação da `main`: só as telas novas dizem o motivo de cada pendência nova. O que mudou está
  em `docs/ordem-auditoria-regras.md`, na seção "Correções da sexta rodada".
- **Já feito no Grimório:** o título da seção um passo maior que o da subseção; as mãos mágicas na
  Ajuda do mago, com o caso na lista pt-BR × inglês; as suas decisões de tela no DESIGN.md; e a
  duração das magias sem "Concentração, Concentração" na tela.

## 1. O jogo

1. **Os chips do topo do jogo saem da tela.** No topo do jogo, a faixa com a Inspiração, os efeitos
   ligados, as condições, o "+ condição" e o "Descanso" fica numa linha só, que rola de lado. Com a
   ficha em fúria e Caída, ela passa da largura da tela, a 390 e a 360 px:
   - com o topo inteiro, o "Descanso" fica logo depois da borda, fora da vista;
   - com o topo encolhido, em que a CA entra na faixa, o "+ condição" fica cortado e o "Descanso" sai
     inteiro da tela.

   Para descansar ou pôr outra condição, é preciso deslizar a faixa de lado, e a única pista de que
   há mais é o botão cortado na borda. O protótipo que você testou quebrava a faixa em duas linhas;
   na construção do jogo (C6), ela ficou numa linha que rola, para o topo não crescer. As fotos estão
   na página, e a medição, em `docs/ux/jornadas-grimorio.md`. As saídas:
   - quebrar em duas linhas, como no protótipo: nada sai da tela, e com muitas condições o topo ganha
     uma linha (uns 50 px);
   - prender o "+ condição" e o "Descanso" no fim, à vista, e só as condições e os efeitos rolam de
     lado, num espaço menor;
   - deixar como está.

   *Recomendo: quebrar em duas linhas. Nada some da tela, e é o que você testou no protótipo. A
   pesquisa marcou o botão que só se descobre por acaso como algo a evitar.*

## 2. Regras do Ordem

1. **O NEX 0% com o Mundano, junto com o F29.** Você manteve o F29 (o NEX 5% com um degrau a mais
   de PV, PE e SAN) e escolheu a regra opcional do livro para o NEX 0% (o Mundano, p. 171-172). As
   duas fecham assim:
   - no NEX 0%, o agente é um Mundano (o ocultista com Vigor 1: 9 PV);
   - no NEX 5%, ele soma o que a regra opcional lista para a classe (no ocultista, +4 PV), o que dá
     os valores iniciais da classe (13), e mais o degrau do F29 (16);
   - do NEX 5% em diante, nada muda em relação a hoje.

   *Recomendo: assim. É a única leitura em que a ficha de NEX 5% fica igual pelos dois caminhos.*
   O Mundano entra num passo próprio, depois das correções do Ordem.

2. **M23, a Ritualística: que ritual cabe na arma.** O livro: "Você pode armazenar na arma um ritual
   que tenha como alvo um ser ou que afete uma área [...] O alvo do ritual, ou o centro da área dele,
   é o ser atingido" (p. 145). Hoje cabe qualquer ritual que a ficha conhece. O campo de alvo não
   decide sozinho (15 rituais têm alvo "você"; outros dizem "veja texto", "varia" ou "1 ser ou
   objeto", ou são uma emanação). A leitura do agente:
   - cabe o ritual com alvo de um ou mais seres e o de área com centro (esfera, nuvem, explosão,
     círculo);
   - não cabe o de alvo "você", objeto ou arma, nem a emanação em volta de quem conjura;
   - os de alvo "veja texto" e "varia" eu confiro um a um no livro.

   O ritual guardado que deixar de caber fica marcado, e a etapa Equipamento pede a troca.

   *Recomendo: a leitura do agente. É o que o livro diz, e o ritual de alvo "você" não teria em
   quem cair quando a arma acerta.*

3. **O ritual de Medo do NEX 99% que a ficha já conhece.** No NEX 99%, a trilha do ocultista ensina
   um ritual de Medo (Canalizar o Medo, Medo Tangível, Conhecendo o Medo, Presença do Medo ou Lâmina
   do Medo). Se a ficha já o aprendeu num espaço de ritual ou no Aprender Ritual, hoje a trilha não o
   ensina de novo, sem desconto e sem aviso, e o espaço gasto nele não rende nada a mais. O livro só
   fala desse caso na Lâmina Maldita (p. 35), e não nas trilhas do NEX 99% (p. 34).

   *Recomendo: avisar, sem travar. A etapa Rituais diz que a trilha já ensina o ritual e sugere
   trocar o do espaço, como o app já faz com a magia repetida no D&D. Travar seria criar uma regra
   que o livro não tem.*

4. **As leituras que a correção adotou** onde o livro deixa margem (detalhes na auditoria, em
   "Leituras desta correção"):
   - **M5 e M37:** o Amaldiçoar Arma conhecido por outra fonte vira o desconto da Lâmina Maldita,
     mesmo aprendido depois do NEX 10%;
   - **M6:** enquanto o Especialista em Elemento não tem elemento, o do Mestre fica livre;
   - **M17:** o Ritual Predileto vazio continua sem cobrança, como no F24;
   - **M19:** a modificação que não vale para o item continua na conta até a troca, que a etapa
     Equipamento pede;
   - **M22:** a Função Adicional não vale no Kit de Perícia;
   - **M25:** o arremesso da arma amaldiçoada continua só com Pontaria, e a arma de fogo continua
     aceitando o ataque por Ocultismo;
   - **M35:** o Intelecto de agora não conta o aumento de item nem de ritual (Sagacidade, p. 147;
     Aprimorar Mente, p. 125).

   *Recomendo: aceitar. Cada uma segue o texto do livro até onde ele vai, e nenhuma cria regra.*

## 3. Publicar a `main`

1. **As regras do D&D para a turma.** Estão na `main`, com teste, e no Grimório. Vão juntas:
   - as magias preparadas pelo número do livro, com a conta;
   - o martelo de guerra e a cota de malha do clérigo só para quem tem a proficiência;
   - a ação a mais da Velocidade com o limite do livro: com Atacar, um ataque com arma, apenas (o
     agarrão e o encontrão não são ataque com arma);
   - o pacote e o equipamento inicial de cinco classes pelo inglês;
   - o truque do Alto Elfo e o do Domínio da Natureza só da lista deles, a especialização que
     deixou de valer marcada, e o talento de um Incremento só no nível que chega nele;
   - correções pequenas: o texto da Ressurreição e do Sono, parágrafos de magia que saíam como
     título, o ordinal com "º" (saía o sinal de grau), o alcance das armas com vírgula e o carrinho
     do método riqueza;
   - uma correção num script de extração do Ordem, sem efeito no app.

   **O que a turma vai notar:** a ficha com uma dessas escolhas fora da regra fica pendente e perde
   o "Jogar" até ser completada. O caso mais comum deve ser o de clérigo, druida ou paladino com
   menos magias preparadas que o livro dá. Ao abrir a ficha, a etapa diz o que falta e a conta. Só
   o site muda: a API e o APK ficam como estão.

   *Recomendo: pode publicar, fora do dia de jogo, para ninguém descobrir a pendência na hora de
   jogar.*
