# Arquitetura de informação (redesenho, Fase B, passo B1)

> 2026-11-26, sobre as decisões do dono em `pesquisa.md` (seção 4). É o mapa do app: os lugares, o que mora em cada um, como se anda entre eles e que tipo de recipiente cada coisa usa. Os fluxos passo a passo estão em `fluxos.md`. Tudo aqui é desenho de tela: as regras e os dados não mudam.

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
   ├── Jogo (D&D) ── Ações · Testes · Magia · Estado · Notas ── busca · folhas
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
- O título da etapa ("Antecedente") e "3 de 8", com uma barra fina de progresso.
- **Tocar no título abre a lista de etapas (folha):** cada etapa com o estado (feita, "falta 2", atual). A etapa que não se aplica não aparece.

**No computador**
- A lista de etapas fica na lateral, sempre à vista, com o mesmo estado.
- Nos catálogos, o detalhe da opção fica à direita da lista.

**Corpo de cada etapa**
- Uma linha do que ela dá ("Seu antecedente dá 2 perícias e uma característica").
- O conteúdo: um catálogo, uma distribuição de números ou escolhas agrupadas por fonte.
- **Nos catálogos, a sugestão do livro com a fonte**, só quando o livro sugere. A Construção Rápida dá o antecedente, o maior e o segundo atributo e, em algumas classes, as magias iniciais da classe escolhida (`docs/regras-construcao-rapida.md`). Sem sugestão do livro, não há "recomendado". A exceção é o selo "Bom para iniciantes" das classes e raças, que já existe e é do app.

**Rodapé fixo**
- "Voltar" (fantasma) e "Continuar" (ouro, a mesma cor em toda etapa).
- Acima deles, a primeira pendência por extenso ("Falta: escolher 1 idioma").
- **"Continuar" com pendência abre a folha "Falta nesta etapa":** a lista do que falta, com "Resolver agora" (vai ao item) e "Deixar para depois" (avança).

### Ficha pronta
- O selo carimbado: o único momento animado da criação, curto e que dá para pular.
- O nome e o resumo, e três ações: **Jogar** (D&D), **Imprimir** e **Ajustar**, que volta à Revisão.

### Jogo (D&D)

**Topo**
- ← Personagens, o nome, a busca (🔍, vira ícone), desfazer e as configurações.
- **Os números:** o PV com a barra, CA, deslocamento, iniciativa, percepção passiva, inspiração e descanso, mais os chips de efeito, condição e concentração.
- **Ao rolar, o topo encolhe para uma linha:** o PV com a barra, a CA e os chips. Um toque o abre de novo.

**PV no topo**
- "−" e "+" ao lado da barra abrem a entrada já no modo certo: número e Aplicar, os mesmos 3 toques de hoje.
- **O painel completo vira uma folha:** temporários, ajuste do máximo e tipos de dano com as defesas.
- **O painel sai do meio da página,** e isso devolve ~220 px ao conteúdo.

**Abas**
- Embaixo no celular, ao alcance do polegar: **Ações · Testes · Magia · Estado · Notas** (Magia só para quem conjura).
- No computador, abas na lateral e conteúdo em colunas.
- **A posição embaixo ou em cima fixa** se decide no protótipo.

**O que cada aba tem**

| Aba | Conteúdo |
|---|---|
| **Ações** (a aberta por padrão, por ser a mais usada no combate) | Os favoritos no topo, o turno (ação, bônus, movimento, reação, Novo turno) e as ações por momento, com os ataques dentro de Atacar |
| **Testes** | Atributos, resistências e perícias |
| **Magia** | Espaços e grimório |
| **Estado** | Efeitos ativos, condições, exaustão, concentração, descansos, equipamento vestido, bolsa e recursos |
| **Notas** | Nota livre e histórico de rolagens |

**Regras viram busca.** A lupa procura regras, magias, ações, itens e características em toda a ficha, e abre a folha do resultado.

**Favoritos.** A ★ na linha de qualquer ação, ataque, magia ou teste a fixa no topo de Ações. Fica no estado de jogo, por ficha, e sincroniza.

### Impressão
- A prévia da ficha imprimível, com "Imprimir / Salvar PDF".
- **Aberta por dois caminhos:** o "⋯" da ficha ou o "Imprimir" da ficha pronta.

## 3. As etapas de cada criador

### D&D 5e (decisão do dono)

| # | Etapa | O que mora nela |
|---|---|---|
| 1 | Classe | <ul><li>A classe e o nível.</li><li>"Adicionar classe" (multiclasse), com a divisão de níveis.</li><li>A subclasse, quando o nível a alcança.</li><li>As escolhas de classe por nível, em seções recolhíveis com contador: estilo de luta, opções de progressão, invocações.</li></ul> |
| 2 | Raça | A raça e a sub-raça (e o ancestral do draconato). Só isso: as escolhas que a raça abre vão às etapas donas delas |
| 3 | Antecedente | O antecedente, a característica dele e a especialidade opcional (1d8) |
| 4 | Atributos | <ul><li>O método e a distribuição, com a sugestão da Construção Rápida: só o maior e o segundo valor, que é o que o livro diz.</li><li>O bônus racial à escolha: meio-elfo, humano variante.</li><li>Os incrementos de nível e os talentos, incluindo o do humano variante, numa seção "Aprimoramentos" que só aparece quando há.</li></ul> |
| 5 | Perícias, ferramentas e idiomas | **Tudo o que dá perícia, ferramenta ou idioma, junto e agrupado por fonte:** <ul><li>a classe e cada classe da multiclasse;</li><li>a raça;</li><li>o antecedente;</li><li>a subclasse;</li><li>o talento.</li></ul>As já dadas aparecem como fixas, e a especialização também mora aqui. Como todas as fontes já foram escolhidas, a perícia repetida não acontece no caminho comum |
| 6 | Magias | Só quem conjura: truques e magias por classe, mais o truque da raça e o da subclasse, com o "Recomendado" da Construção Rápida |
| 7 | Equipamento | <ul><li>O método: padrão ou riqueza.</li><li>No padrão, as opções da classe com o que cada uma dá (dano, CA, propriedades), sem recomendação, porque o livro não recomenda.</li><li>A arma "à escolha": com escudo, as de uma mão vêm primeiro, e as de duas mãos ficam com a nota de que não se ataca com elas usando o escudo.</li><li>Os itens à escolha do antecedente (os Dados de Osso ou o Baralho do Soldado).</li></ul> |
| 8 | Revisão | <ul><li>"Conferir respostas": uma seção por etapa, com "Alterar".</li><li>As pendências no topo, com "Resolver".</li><li>Os números em grade, sem estourar.</li><li>As seções longas fechadas.</li></ul> |
| 9 | Nome | "Como seu personagem se chama?", e "Concluir ficha" leva à ficha pronta |

A regra não muda: o draft continua guardando cada escolha onde guarda hoje (`classChoices.skills`, `raceChoices`, `backgroundChoices`). Muda só a tela onde ela é feita.

### Ordem Paranormal (proposta, a validar no protótipo)

O mesmo molde: etapa vazia não aparece, as perícias ficam numa etapa só e o nome vai ao fim. A ordem fica perto da do livro e da de hoje:

1. Classe e NEX
2. Origem
3. Atributos
4. Perícias
5. Trilha e poderes
6. Poderes paranormais (quando houver)
7. Rituais (quando houver)
8. Equipamento e patente
9. Revisão
10. Nome

## 4. Recipientes: o que é tela, folha, diálogo, menu e aviso

| Recipiente | Usado para | Regra |
|---|---|---|
| **Tela** | Entrar, Personagens, cada etapa do criador, Ficha pronta, Jogo, Impressão | Lugar para onde se vai. Tem "←" e entra na pilha do voltar |
| **Folha** (de baixo para cima no celular, centralizada no computador) | <ul><li>Novo personagem.</li><li>A lista de etapas.</li><li>"Falta nesta etapa".</li><li>O detalhe da opção no celular.</li><li>No jogo: a entrada de PV, receita e "de onde vem", regra, Conjurar, Descanso, resultado da busca.</li></ul> | Ação rápida sobre o que está na tela, com "Fechar" visível. **Nunca uma folha sobre outra:** o próximo passo abre dentro da mesma folha, com "←" interno (receita → de onde vem → regra) |
| **Diálogo** | Excluir ficha; sair com alterações não enviadas; Nova sessão (apagar o histórico) | Só o que não se desfaz, com botões de verbo ("Excluir personagem" / "Manter") |
| **Menu** | O "⋯" da ficha, a conta | Só ações secundárias, poucas |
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
  - a posição das abas do jogo, embaixo ou em cima fixa;
  - a folha "Falta nesta etapa";
  - a Revisão como "conferir respostas";
  - a etapa de perícias por fonte.
