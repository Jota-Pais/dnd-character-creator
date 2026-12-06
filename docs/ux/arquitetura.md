# Arquitetura de informação (redesenho, Fase B, passo B1)

> 2026-11-26, sobre as decisões do dono em `pesquisa.md` (seção 4). É o mapa do app: os lugares, o que mora em cada um, como se anda entre eles e que tipo de recipiente cada coisa usa. Os fluxos passo a passo estão em `fluxos.md`. Tudo aqui é desenho de tela: as regras e os dados não mudam.
>
> Revista no mesmo dia com as decisões das rodadas 1 e 2 do teste do dono (`teste-dono.md`):
> - a Ajuda opcional, que ajuda a escolher pelo que já foi escolhido;
> - o foco no escolhido;
> - o fixo e a escolha com aparências diferentes;
> - a primeira tela só com o nome e o nível, pedida no fim dos testes;
> - Regras como aba.

## 1. O mapa

```
Entrar ─────────────────────────────────────────────── (sem conta)
   │
Personagens (o início) ── menu da conta · avisos · "Novo personagem"
   │
   ├── Novo personagem (folha) ── D&D 5e · Ordem Paranormal
   │         │
   │         └── Criador (uma etapa por tela) ── lista de etapas (folha) · "Falta nesta etapa" (folha)
   │                   │
   │                   └── Ficha pronta (o selo) ── Jogar · Imprimir · Ajustar
   │
   ├── Jogo (D&D) ── Ações · Testes · Magia · Estado · Regras ── ⋯ (Notas) · folhas
   │
   └── Impressão (prévia) ── Imprimir / Salvar PDF
```

## 2. Os lugares

### Entrar (sem conta)
- **"Entrar | Criar conta"** numa escolha de dois lados.
- **Campos com rótulo** e um botão só.
- **Sem rede:** um aviso discreto diz que a primeira entrada precisa de internet e que as fichas do aparelho continuam guardadas.

### Personagens (o início)

**Barra do topo**
- O símbolo do Grimório e o título "Personagens".
- **O avatar da conta abre o menu da conta:**
  - o e-mail;
  - a sincronização ("Em dia", "Sem rede: 3 alterações guardadas", "Sessão expirada: Entrar de novo");
  - Importar, Exportar todas e Sair.

**Avisos.** Uma pilha compacta embaixo da barra: versão nova, cópia de conflito, lembrete da cópia de segurança, instalar, APK velho. Só os que pedem ação, um por linha.

**Lista de fichas**
- Agrupada por sistema, com um cabeçalho pequeno e o emblema, só quando houver mais de um sistema.
- **Cada ficha mostra:**
  - o avatar (inicial e emblema do sistema) e o nome;
  - uma linha de resumo ("Humano · Guerreiro · nível 1" ou "Combatente · NEX 5%");
  - o estado ("Pronta" ou "Falta escolher 2 coisas").
- **Uma ação principal por ficha:**
  - "Jogar", na ficha do D&D pronta;
  - "Continuar", na ficha com pendência, e no Ordem enquanto ele não tiver modo de jogo.
- **O resto no "⋯":** Editar ficha, Imprimir/PDF, Duplicar, Exportar e Excluir, este com confirmação de verbo.

**Busca, ordem e agrupamento.** Atrás de "Filtrar", que só aparece a partir de 6 fichas.

**"Novo personagem".** O botão principal da tela, fixo embaixo no celular.

**Início vazio.** Uma frase e o botão "Criar meu primeiro personagem".

### Novo personagem (folha)
- **Os dois sistemas em cartões:** emblema, nome e uma linha ("D&D 5e: fantasia medieval, regras do Livro do Jogador 2014").
- **O toque cria o rascunho** e abre o criador na primeira etapa.

### Criador (uma etapa por tela, os dois sistemas no mesmo molde)

**Topo no celular**
- ← volta pelo caminho desta visita.
- O título da etapa ("Antecedente") e "4 de 8", com uma barra fina de progresso.
- **Tocar no título abre a lista de etapas (folha):** cada etapa com o estado (feita, "faltam 2", atual). A etapa que não se aplica não aparece.
- **"Ajuda"**, desligada por padrão. A preferência fica no aparelho.

**No computador**
- A lista de etapas fica na lateral, sempre à vista, com o mesmo estado.
- Nos catálogos, o detalhe da opção fica à direita da lista.

**Corpo de cada etapa**
- Uma linha do que ela dá ("Seu antecedente dá 2 perícias e uma característica").
- O conteúdo: um catálogo, uma distribuição de números ou escolhas agrupadas por fonte.
- **O catálogo vira foco depois da escolha.** A lista aparece até a escolha. Depois, a etapa mostra só a opção escolhida:
  - o nome e "Trocar", que volta à lista;
  - o que ela dá ("Você ganha");
  - o que vem nos próximos níveis;
  - as escolhas que ela abre na própria etapa (o estilo de luta, a sub-raça).

**O fixo e a escolha têm aparências diferentes**
- O que a pessoa já tem é texto simples, numa lista de rótulo e valor ("Você ganha", "Você já tem"), sem caixa nem marcador.
- O que é para escolher tem marcador (círculo para uma opção, quadrado para várias) e, no título do grupo, o contador ("escolha 2", "feito").

**Ajuda (opcional).** Desligada, a etapa não tem selo nem sugestão. Uma linha na etapa Classe diz onde a Ajuda está.

Ligada, ela ajuda a escolher pelo que já foi escolhido (rodada 2), em destaque forte. Cada destaque vem com a conta que o justifica, sempre com números do livro:
- um aviso dourado no topo da etapa, que diz o critério;
- **na classe,** o selo "Boa para começar" (é do app, não do livro), e essas classes vêm primeiro;
- **na raça e na sub-raça,** o que cada uma soma nos atributos que a Construção Rápida da classe põe em primeiro e em segundo. As que mais somam no primeiro vêm primeiro, com "Combina com Guerreiro";
- **no antecedente e nos atributos,** a sugestão da Construção Rápida, com a página. Ela também dá, em algumas classes, as magias iniciais (`docs/regras-construcao-rapida.md`);
- **no bônus de atributo à escolha da raça,** os atributos que o livro põe em primeiro e em segundo para a classe;
- **nas perícias,** o bônus de cada uma no teste, com as de bônus mais alto em destaque;
- **nos idiomas,** quem fala cada um (PHB p. 125);
- **no equipamento,** a CA e o ataque de cada opção com os atributos da pessoa, sem destaque, porque o livro não sugere equipamento;
- uma frase que explica o termo da etapa (o modificador, a perícia).

Onde o livro não sugere (o estilo de luta, o equipamento), a Ajuda diz isso.

**Rodapé fixo**
- "Voltar" (fantasma) e "Continuar" (ouro, a mesma cor em toda etapa). Na Revisão, a última etapa, o botão de ouro é "Concluir ficha".
- Acima deles, a primeira pendência por extenso ("Falta: escolher 1 idioma").
- **"Continuar" com pendência abre a folha "Falta nesta etapa":** a lista do que falta, com "Resolver agora" (vai ao item) e "Deixar para depois" (avança).

### Ficha pronta
- O selo carimbado: o único momento animado da criação, curto e que dá para pular.
- O nome e o resumo, e três ações: **Jogar** (D&D), **Imprimir** e **Ajustar**, que volta à Revisão.

### Jogo (D&D)

**Topo**
- ← Personagens, o nome, desfazer e o "⋯" (Notas da sessão e as configurações).
- **Os números:** o PV com a barra, CA, deslocamento, iniciativa, percepção passiva, inspiração e descanso, mais os chips de efeito, condição e concentração.
- **Ao rolar, o topo encolhe para uma linha:** o PV com a barra, a CA e os chips. Um toque o abre de novo.

**PV no topo**
- "−" e "+" ao lado da barra abrem a entrada já no modo certo: número e Aplicar, os mesmos 3 toques de hoje.
- **O painel completo vira uma folha:** temporários, ajuste do máximo e tipos de dano com as defesas.
- **O painel sai do meio da página,** e isso devolve ~220 px ao conteúdo.

**Abas**
- Embaixo no celular, ao alcance do polegar: **Ações · Testes · Magia · Estado · Regras** (Magia só para quem conjura). O dono deixou embaixo nas duas rodadas do protótipo.
- No computador, abas na lateral e conteúdo em colunas.

**O que cada aba tem**

| Aba | Conteúdo |
|---|---|
| **Ações** (a aberta por padrão, por ser a mais usada no combate) | Os favoritos no topo, o turno (ação, bônus, movimento, reação, Novo turno) e as ações por momento, com os ataques dentro de Atacar |
| **Testes** | Atributos, resistências e perícias |
| **Magia** | Espaços e grimório |
| **Estado** | Efeitos ativos, condições, exaustão, concentração, descansos, equipamento vestido, bolsa e recursos |
| **Regras** | A busca no topo, e as regras agrupadas (ações em combate, condições, as da sua ficha, descanso) |

**Notas da sessão** (a nota livre e o histórico de rolagens) ficam no "⋯" do topo, numa folha.

**Regras é uma aba com busca.** Na rodada 1, a lupa no topo passou despercebida. A busca procura regras, magias, ações, itens e características em toda a ficha, e abre a folha do resultado.

**A condição mostra o que muda na jogada.** O Caído põe "desvantagem" na linha de cada ataque, e a folha do ataque diz como rolar ("Role 2d20 e use o menor"). A folha também tem "Atacar", que marca a ação do turno. Os dados continuam na mesa: o app diz o que rolar.

**Favoritos.** A ★ na linha de qualquer ação, ataque, magia ou teste a fixa no topo de Ações. Fica no estado de jogo, por ficha, e sincroniza.

### Impressão
- A prévia da ficha imprimível, com "Imprimir / Salvar PDF".
- **Aberta por dois caminhos:** o "⋯" da ficha ou o "Imprimir" da ficha pronta.

## 3. As etapas de cada criador

### D&D 5e (decisão do dono)

| # | Etapa | O que mora nela |
|---|---|---|
| 1 | Nome e nível | Só o nome e o nível (decisão do dono, no fim dos testes). O nome pode ficar para depois, e a Revisão o cobra antes de concluir |
| 2 | Classe | <ul><li>A classe, no nível escolhido na primeira tela.</li><li>"Adicionar classe" (multiclasse), com a divisão de níveis.</li><li>A subclasse, quando o nível a alcança.</li><li>As escolhas de classe por nível, em seções recolhíveis com contador: estilo de luta, opções de progressão, invocações.</li></ul> |
| 3 | Raça | A raça e a sub-raça (e o ancestral do draconato). Só isso: as escolhas que a raça abre vão às etapas donas delas |
| 4 | Antecedente | O antecedente, a característica dele e a especialidade opcional (1d8) |
| 5 | Atributos | <ul><li>O método e a distribuição. Com a Ajuda ligada, a sugestão da Construção Rápida: só o maior e o segundo valor, que é o que o livro diz.</li><li>O bônus racial à escolha: meio-elfo, humano variante.</li><li>Os incrementos de nível e os talentos, incluindo o do humano variante, numa seção "Aprimoramentos" que só aparece quando há.</li></ul> |
| 6 | Perícias, ferramentas e idiomas | **Tudo o que dá perícia, ferramenta ou idioma, junto e agrupado por fonte:** <ul><li>a classe e cada classe da multiclasse;</li><li>a raça;</li><li>o antecedente;</li><li>a subclasse;</li><li>o talento.</li></ul>As já dadas aparecem como fixas, e a especialização também mora aqui. Como todas as fontes já foram escolhidas, a perícia repetida não acontece no caminho comum |
| 7 | Magias | Só quem conjura: truques e magias por classe, mais o truque da raça e o da subclasse. Com a Ajuda ligada, as magias que a Construção Rápida sugere |
| 8 | Equipamento | <ul><li>O método: padrão ou riqueza.</li><li>No padrão, as opções da classe com o que cada uma dá (dano, CA, propriedades), sem recomendação, porque o livro não recomenda.</li><li>A arma "à escolha": com escudo, as de uma mão vêm primeiro, e as de duas mãos ficam com a nota de que não se ataca com elas usando o escudo.</li><li>Os itens à escolha do antecedente (os Dados de Osso ou o Baralho do Soldado).</li></ul> |
| 9 | Revisão | <ul><li>"Conferir respostas": uma seção por etapa, com "Alterar".</li><li>As pendências no topo, com "Resolver".</li><li>Os números em grade, sem estourar.</li><li>As seções longas fechadas.</li><li>"Concluir ficha" leva à ficha pronta.</li></ul> |

A regra não muda: o draft continua guardando cada escolha onde guarda hoje (`classChoices.skills`, `raceChoices`, `backgroundChoices`). Muda só a tela onde ela é feita.

### Ordem Paranormal (decidido pelo dono em 2026-12-06)

O mesmo molde: etapa vazia não aparece, as perícias ficam numa etapa só, e a primeira tela é só o nome e o NEX, como o nome e o nível no D&D. Depois dela, o dono ficou com a ordem do criador de hoje, com os atributos primeiro:

1. Nome e NEX
2. Atributos (com os aumentos de atributo do NEX)
3. Origem
4. Classe
5. Perícias (toda escolha de perícia: a da origem Amnésico, as da classe, o Perito, os Graus de Treinamento e as do poder Treinamento em Perícia)
6. Trilha e poderes (quando houver)
7. Poderes paranormais (quando houver)
8. Rituais (quando houver, com o ritual predileto)
9. Equipamento e patente (com o ritual da arma Ritualística e a perícia da Lâmina Maldita, no cartão da arma)
10. Revisão

## 4. Recipientes: o que é tela, folha, diálogo, menu e aviso

| Recipiente | Usado para | Regra |
|---|---|---|
| **Tela** | Entrar, Personagens, cada etapa do criador, Ficha pronta, Jogo, Impressão | Lugar para onde se vai. Tem "←" e entra na pilha do voltar |
| **Folha** (de baixo para cima no celular, centralizada no computador) | <ul><li>Novo personagem.</li><li>A lista de etapas.</li><li>"Falta nesta etapa".</li><li>No jogo: a entrada de PV, receita e "de onde vem", regra, Conjurar, Descanso, resultado da busca, Notas da sessão.</li></ul>O detalhe da opção do catálogo não é folha: é a própria etapa, em foco no escolhido | Ação rápida sobre o que está na tela, com "Fechar" visível. **Nunca uma folha sobre outra:** o próximo passo abre dentro da mesma folha, com "←" interno (receita → de onde vem → regra) |
| **Diálogo** | Excluir ficha; sair com alterações não enviadas; Nova sessão (apagar o histórico) | Só o que não se desfaz, com botões de verbo ("Excluir personagem" / "Manter") |
| **Menu** | O "⋯" da ficha, o "⋯" do jogo, a conta | Só ações secundárias, poucas |
| **Aviso** (pé da tela) | O resultado de uma ação, com "Desfazer"; avisos de regra do jogo | Não rouba o foco e nunca é o único caminho para uma ação |

## 5. A pilha do voltar

É a mesma do app de hoje (`core/navigation/back.ts`, `useStepPath`), agora com as folhas internas. O voltar (botão do Android, "←" e Esc) fecha primeiro a camada de cima, nesta ordem:

1. o menu;
2. o passo interno da folha;
3. a folha;
4. o diálogo;
5. a etapa anterior do caminho desta visita;
6. Personagens;
7. minimizar o app (APK).

O histórico do navegador continua de fora, por decisão já registrada no CLAUDE.md.

## 6. O que fica para os fluxos (B2) e para os esboços (B3)

- Os fluxos completos, com o caminho feliz e os bloqueios: criar, editar, jogar, conta.
- **Os esboços em baixa fidelidade** das telas-chave, e o protótipo navegável que o dono testa (B4):
  - a posição das abas do jogo (ficou embaixo);
  - a folha "Falta nesta etapa";
  - a Revisão como "conferir respostas";
  - a etapa de perícias por fonte;
  - desde a rodada 1, a Ajuda opcional, o foco no escolhido e a aba Regras.
