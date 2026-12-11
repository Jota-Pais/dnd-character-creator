# Pendências do dono

O que espera uma decisão sua, num lugar só. O trabalho segue sem esperar as respostas, que você dá
em lote, quando tiver tempo.

Cada item traz a minha recomendação. Para seguir a recomendação, basta responder "ok"; escreva
alguma coisa só onde discordar. O que for respondido sai daqui e vai para onde mora: o CLAUDE.md, o
DESIGN.md ou os dados, cada um no seu commit.

A mesma lista está numa página onde você responde com um toque e vê as imagens a aprovar. É o
arquivo `grimorio-c6-notas\pagina-pendencias\index.html`, na pasta do projeto em
`C:\Users\jotap\.claude\projects\`, que abre direto no navegador. O botão "Copiar respostas" leva as
respostas para o Claude Code. Pendência nova entra nos dois lugares.

Atualizado em 2026-12-10.

## A ficha impressa (C7)

1. **Conferir os PDFs.** É o portão para a C8: nada cortado no pé das folhas e nenhuma folha a mais.
   Os PDFs estão em
   `C:\Users\jotap\.claude\projects\C--Users-jotap-Projetos-pessoais-dnd-character-creator\grimorio-c6-notas\`,
   nas pastas `impressao-depois` e `impressao-antes`. As folhas, antes → depois: Krusk 3 → 2, Krusk
   Arcano 5 → 5, Agente Ocultista 4 → 4 e Agente Combatente 2 → 2.
2. **As descrições das magias em folha nova.** Na ficha do D&D, elas começam sempre numa folha nova,
   como na ficha de antes (`break-before-page` em `SpellDescriptionsSection.tsx`). No Krusk Arcano,
   isso deixa a folha 3 com poucas linhas. *Recomendo: manter, porque quem não quer as descrições na
   mesa imprime só as primeiras folhas.*

## 1. Telas do Grimório: o jogo do D&D (C6)

1. **Ordem dos blocos da receita de uma jogada.** Hoje é assim: O que rolar → Vantagem e
   desvantagem → Neste turno → De onde vem → dados do app → "Acertou? Role o dano". *Recomendo:
   manter.*
2. **O dano aparece duas vezes.** Ele está no "O que rolar" e de novo no botão do fim, porque a
   rolagem leva a folha até o fim. *Recomendo: manter.*
3. **A folha depois do "Atacar".** Ela fica aberta, para você rolar e abrir o dano; no protótipo, ela
   fechava. *Recomendo: aberta.*
4. **Fonte dos números da receita.** Hoje é a Inter. Usar a fonte dos títulos (a Cormorant) pede
   uma peça nova no núcleo. *Recomendo: Inter.*
5. **Títulos de seção e de subseção.** Hoje têm o mesmo visual (o `Section` de nível 2 e o de nível
   3). *Recomendo: a subseção um pouco menor, para a hierarquia aparecer.*

## 2. Regras do D&D (entram pela `main`)

1. **Velocidade** (pág. 289, linhas 28214-28217). A ação a mais da magia é "Ataque (um ataque com
   arma, apenas)", mas os dados (o `extraTurnAction` em `active-effects.json`) não guardam esse
   limite. Hoje o app diz só que ela "pode ser outra ação Atacar". *Recomendo: pôr o limite nos
   dados.*
2. **O pacote do equipamento inicial em cinco classes**: Bárbaro p. 48, Bruxo p. 58, Clérigo p. 64,
   Druida p. 73 e Paladino p. 110. Os dados seguem o inglês e o pt-BR diz outro pacote. Isso não
   está na lista "pt-BR × inglês" do CLAUDE.md nem no `bookText.test.ts`. *Recomendo: seguir o
   inglês e registrar o caso na lista, com o teste.* Uma correção do que eu tinha dito: o "pacote
   de aventureiro" existe, sim, na lista de equipamento.
3. **O martelo de guerra e a cota de malha do clérigo** (p. 64). O livro os oferece "se for
   proficiente". *Recomendo: oferecer só a quem tem a proficiência.*
4. **Quantas magias preparadas a ficha cobra.** O motor cobra pelo menos 1; o livro diz um número
   certo, o modificador + o nível (mínimo 1). *Recomendo: cobrar o número do livro.*
5. **A Construção Rápida do mago** (p. 95). O pt-BR omite as mãos mágicas entre os truques
   sugeridos. *Recomendo: seguir o inglês e registrar o caso na lista "pt-BR × inglês".*
6. **Correções pequenas, sem regra a decidir** (só precisam do seu ok para entrar na `main`):
   - o `addPurchasedItem` do criador altera o item que já está no carrinho em vez de criar outro;
   - o alcance da arma sai com ponto ("1.5/4.5 m") no `formatWeaponProperty`;
   - o truque da raça e o da subclasse aceitam qualquer valor, e o da subclasse fica fora do
     `getSpellSources` (o aviso de magia repetida não o vê);
   - o `getOwnedFeats` conta, na ficha importada, o talento de um espaço que o nível ainda não
     alcançou;
   - no texto do Sono, "Essa magia põem" (o certo é "põe"); e a página da proficiência repetida é a
     127, não a 125;
   - o criador antigo da `main` apaga a Especialização sem avisar;
   - **o texto da Ressurreição** (p. 278-279) está cortado em "…reduzidas em 1, até" e emenda uma
     frase em inglês que não é do livro, no `spells.json` e em `docs/magias/regras-magias.md`. Falta
     o último parágrafo, e o erro aparece na aba Regras do jogo e na ficha impressa. A correção vem do
     extrato do livro;
   - nove magias têm um parágrafo marcado como título ("##"), que sai em versalete: Chicote de
     Espinhos (p. 226), Curar Ferimentos (p. 236), Detectar Pensamentos (p. 239), Espirro Ácido
     (p. 245), Golpe Constritor (p. 249), Luz do Dia (p. 255), Mover Terra (p. 260), Similaridade
     (p. 282) e Tsunami (p. 288);
   - no bloco da classe da ficha, o nível sai com o sinal de grau ("Bárbaro 2°"), e no cabeçalho com
     o ordinal ("2º").

## 3. Regras do Ordem (entram pela `main`)

1. **M34 a M41**, em `docs/ordem-auditoria-regras.md` (sexta rodada, "Para o dono decidir").
   Responder "ok" aceita todas as recomendações. Da M34 à M36, a recomendação é a leitura que a
   auditoria já traz. As outras:
   - **M37** (Lâmina Maldita com o Amaldiçoar Arma de outro elemento). *Recomendo: ganha o desconto,
     porque conhecer em qualquer elemento já é "já o conhece".* O livro não trata do caso.
   - **M38** (as perícias da Expansão de Conhecimento). *Recomendo: vão para a etapa Perícias.* É de
     tela e entra no branch.
   - **M39** (a Proteção Elemental e o Medo). *Recomendo: o Medo fica de fora.* O livro não traz
     dano de Medo, então a resistência não faria nada.
   - **M40** (a explicação do atributo 0). *Recomendo: fica na Ajuda.*
   - **M41**, a de mais peso, em duas partes:
     - **O NEX 5%.** Pelo livro (p. 23), o agente de NEX 5% tem os valores iniciais da classe: o
       ocultista com Vigor 1 tem 13 PV, pelos dois caminhos (o normal e a regra opcional do NEX 0%).
       Com o F29, ele ganha um degrau a mais de PV, PE e SAN e chega a 16. *Recomendo: seguir o
       livro.*
     - **O NEX 0%.** *Recomendo: a regra opcional do livro, com a classe Mundano (p. 171-172), num
       passo próprio na `main`; até lá, fica como está.* Se o F29 ficar, o NEX 0% fica como está.
2. **M1 a M33**, na mesma rodada ("Problemas encontrados"): são correções para a `main` e só esperam
   o seu ok.
3. **A Âncora Temporal** (p. 124): no `rituals.json`, a descrição termina com "DESCRIÇÃO DOS
   RITUAIS", o título de seção do livro colado no texto. Aparece na ficha impressa. É correção, sem
   regra a decidir.

## 4. Para ver quando puder

- **As fotos da C3** (a casca, a marca, a tela de entrar e Personagens), que você ainda não viu:
  `C:\Users\jotap\.claude\projects\C--Users-jotap-Projetos-pessoais-dnd-character-creator\grimorio-c6-notas\fotos-c3`.
