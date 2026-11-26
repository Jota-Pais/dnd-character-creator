# Fluxos (redesenho, Fase B, passo B2)

> 2026-11-26, sobre a arquitetura (`arquitetura.md`) e as decisões do dono (`pesquisa.md`, seção 4). Cada fluxo tem o caminho feliz, os desvios e os bloqueios. Os números de toques são a meta para os roteiros de `scripts/ux/` (celular 390 × 844), comparados com a medida de hoje (`jornadas.md`).

## F1. Primeiro acesso

1. Abre o app sem conta: **Entrar**.
2. "Criar conta": e-mail, senha (mínimo 8), "Criar conta". Isso abre **Personagens**, vazio: "Criar meu primeiro personagem".
3. As fichas que já estavam no aparelho sobem para a conta, e a tela de entrar avisa disso antes.

**Desvios**

| Situação | Comportamento |
|---|---|
| Sem rede | A primeira entrada precisa de internet, e a tela diz isso |
| Senha curta ou e-mail em uso | O erro aparece no campo, com o foco nele |
| Conta errada com alterações por enviar de outra conta | Ninguém entra por cima (`enterAs`) |

## F2. Criar uma ficha de D&D de nível 1 (o caminho do iniciante)

A **Ajuda** começa desligada. O caminho abaixo é o sem ela; o que muda com ela ligada vem em cada etapa.

1. **Personagens:** "Novo personagem" abre a folha, e o toque em **D&D 5e** abre o criador. (2 toques)
2. **Classe:**
   - No topo, o nível, que já vem em 1. Ele vem antes da classe (decisão do dono, rodada 2).
   - A lista das classes, sem selo, e uma linha que diz onde está a Ajuda.
   - O toque escolhe, e a etapa passa a mostrar só a classe:
     - o que ela dá ("Você ganha": pontos de vida, resistências, perícias, subclasse e as características de agora);
     - os próximos níveis;
     - as escolhas de 1º nível (o estilo de luta do guerreiro), com marcador e contador.
   - "Trocar de classe" volta à lista. "Continuar".
   - **Com a Ajuda:** as classes com o selo "Boa para começar" vêm primeiro e em destaque. O selo é do app, não do livro.
3. **Raça:**
   - A lista. O toque mostra só a raça, com o que ela dá e a sub-raça para escolher, quando houver. O humano já vem com o Padrão marcado.
   - "Continuar".
   - **Com a Ajuda:** cada raça diz o que soma nos atributos que a Construção Rápida põe em primeiro e em segundo para a classe ("+2 em Força e +2 em Constituição, como Anão da Montanha"). As raças vêm nessa ordem, e as que mais somam no primeiro ficam em destaque, com "Combina com Guerreiro". Na sub-raça, a que soma mais fica em destaque.
4. **Antecedente:**
   - A lista. O toque mostra só o antecedente, com as perícias, as ferramentas e a característica.
   - "Continuar".
   - **Com a Ajuda:** a sugestão do livro para a classe vem primeiro e em destaque (o Soldado para o guerreiro, PHB p. 84).
5. **Atributos:**
   - O método (Arranjo Padrão já marcado) e a distribuição por toque, sem `select`. Quando sobra um valor, ele entra sozinho no último atributo.
   - O bônus racial à escolha, quando houver (meio-elfo, humano variante).
   - "Continuar".
   - **Com a Ajuda:**
     - **A sugestão do livro, num toque.** O botão põe o maior valor em Força e o segundo em Constituição, que é só o que a Construção Rápida diz. Os outros quatro continuam para o jogador distribuir, e tudo segue editável.
     - **No bônus racial à escolha,** ficam em destaque os atributos que o livro põe em primeiro e em segundo.
6. **Perícias, ferramentas e idiomas:**
   - **"Você já tem", em texto:** as perícias e as ferramentas do antecedente e da raça, e os idiomas da raça.
   - **As escolhas agrupadas por fonte,** cada grupo com o contador:
     - "Perícias da classe (Guerreiro): escolha 2";
     - "Ferramenta do antecedente (Soldado): um conjunto de jogos";
     - "Idioma à escolha (Humano)".
   - Só aparece o que ainda dá para escolher. A perícia que outra fonte já dá sai da lista, com uma linha que diz de onde ela vem.
   - "Continuar".
   - **Com a Ajuda:**
     - o bônus de cada perícia ao lado do nome (o atributo dela mais a proficiência), com as de bônus mais alto em destaque;
     - quem fala cada idioma.
7. **Magias:** não aparece para o guerreiro.
8. **Equipamento:**
   - O padrão já marcado, e as opções com o que cada uma dá (dano, CA, propriedades). O livro não recomenda opção, então o app também não.
   - Na arma "à escolha", as de uma mão vêm primeiro quando a opção traz escudo. As de duas mãos continuam na lista, com a nota "não dá para atacar com ela usando o escudo".
   - O item à escolha do antecedente.
   - "Continuar".
   - **Com a Ajuda:** a CA e o ataque de cada opção com os atributos da pessoa ("Cota de Malha: CA 17 com a Defesa", "+5 para acertar, 1d8 + 3 cortante"), sem destaque.
9. **Revisão:** as seções com "Alterar". Sem pendência, "Continuar".
10. **Nome:** o campo já chega com o foco (no celular, o teclado abre), e "Concluir ficha" leva à **Ficha pronta** (o selo), com Jogar, Imprimir e Ajustar.

**Meta:** ≤ 32 toques, ≤ 6 rolagens, 0 voltas forçadas e 0 telas vazias. Hoje são 47 toques, 18 rolagens, 2 voltas e 2 telas vazias.

**Medido:**
- O dono fez 61 toques na rodada 1 (protótipo v2) e 38 na rodada 2 (v3) (`teste-dono.md`).
- No caminho do humano soldado, o protótipo dá 31 toques na v3 e 29 na v4.

**Desvios e bloqueios**

| Situação | Comportamento |
|---|---|
| "Continuar" com algo faltando | Abre a folha **"Falta nesta etapa"** (por exemplo, "Escolha mais 1 idioma"), com "Resolver agora" (fecha a folha e leva o foco ao item) e "Deixar para depois" (avança). A etapa fica marcada "falta 1" na lista de etapas |
| Pular de etapa | Pela lista de etapas, a qualquer momento. A navegação continua livre (F19), e nada se perde |
| "Concluir ficha" sem nome | Abre "Falta nesta etapa" só com "Resolver agora": o Nome é a última etapa, então não há o que deixar para depois |
| "Concluir ficha" com pendência em outra etapa | Leva à Revisão, com as pendências no topo e um "Resolver" que vai direto a cada uma |
| Trocar algo que já tinha escolha dependente (outra classe com outras perícias) | As escolhas que deixam de valer não somem em silêncio: viram pendência com motivo, como hoje (CLAUDE.md, "Proficiência repetida") |

## F3. Criar uma ficha acima do nível 1, ou multiclasse

1. **Classe:**
   - O nível (1 a 20).
   - A subclasse aparece quando o nível a alcança.
   - "Adicionar classe" para a multiclasse:
     - a outra classe, os níveis em cada uma, que somam o total;
     - o pré-requisito de atributo, com o motivo quando falta.
   - **Escolhas por nível**, em seções recolhíveis com contador ("Nível 3 · Arquétipo · 1/1", "Nível 2 · Invocações · 0/2"); a seção completa fecha sozinha.
2. **Atributos:** a seção **Aprimoramentos** aparece com os incrementos de cada nível alcançado (atributos ou talento). As escolhas que o talento abre vão às etapas donas delas:
   - a perícia do Perito → Perícias;
   - as magias do Iniciado em Magia → Magias.
3. **Perícias:** junta as de cada classe da multiclasse (o subconjunto da p. 166), da subclasse (as 3 do Colégio do Conhecimento) e das especializações de cada classe.
4. **Magias:** uma seção por classe conjuradora, mais as do talento, da raça e da subclasse, com o espaço e o limite de cada uma.

**Meta:** a ficha experiente de referência (Bardo 4 / Ladino 1, Humano Variante, Charlatão) continua pedindo ~50 decisões, porque as regras pedem. Mas sem voltas, e cada uma em no máximo um toque mais o que a escolha exige.

## F4. Editar uma ficha pronta

1. **Personagens:** "⋯ › Editar ficha" abre a **Revisão**.
2. "Alterar" na seção leva à etapa, já no ponto. Feita a troca, "Voltar à Revisão" no lugar do "Continuar".
3. O que a troca invalidou aparece como pendência na Revisão.

## F5. Criar uma ficha do Ordem Paranormal (proposta, a validar no protótipo)

1. Classe e NEX
2. Origem (com o sorteio 2d20 da Tabela 1.1 como opção, p. 16)
3. Atributos
4. Perícias (por fonte, como no D&D)
5. Trilha e poderes
6. Poderes paranormais (quando houver)
7. Rituais (quando houver)
8. Equipamento e patente (com o "equipamento padrão" do livro, p. 53)
9. Revisão
10. Nome
11. Ficha pronta

Os mesmos desvios do F2 valem aqui. O equipamento do Ordem é o caso mais denso (unidades, modificações, maldições, vagas da patente): cada unidade vira um cartão, e as modificações abrem numa folha.

## F6. Jogar (D&D)

**Abrir:** "Jogar" na ficha leva ao **Jogo**, na aba **Ações**. Ao reabrir, volta para a aba em que estava.

| Tarefa | Caminho | Toques (meta / hoje) |
|---|---|---|
| Tomar dano | "−" no topo, o número, Aplicar | 3 / 3, sem rolagem |
| Curar | "+" no topo, o número, Aplicar | 3 / 3 |
| Dano com tipo e defesa | "−", o tipo na folha, o número, Aplicar | 4 / — |
| Ver o que rolar | A fórmula está na linha, em Ações ou Testes (0); o toque abre o "de onde vem" | 0–1 / 1–2, sem rolagem |
| Conjurar | Na aba Magia, "Conjurar" na magia, o nível na folha, "Conjurar" | 2 + o nível / 3 |
| Pôr uma condição | No chip "＋ condição" do topo ou na aba Estado, a condição | 2 / 2, sem rolagem |
| Descansar | "Descanso" no topo, curto ou longo, "Concluir" | 3 / 2 + rolagens |
| Achar uma regra | A aba Regras e o resultado na lista; ou a busca no topo dela, para digitar | 2 / sem busca hoje (no protótipo v2, com a lupa no topo: 10) |
| Atacar | A linha do ataque e "Atacar" na folha, que marca a ação do turno. Uma condição que muda o ataque (Caído) já aparece na linha | 2 / — |
| Fixar um favorito | A ★ na linha | 1 / — |
| Desfazer | "↶" no topo ou "Desfazer" no aviso | 1 / 1 |

**Bloqueios.** As recusas do jogo continuam com o motivo no aviso: morto, incapacitado, em fúria, sem usos, sem espaço.

**A 0 PV:** os testes contra a morte entram no topo, e o "+" de cura continua à mão (J7).

## F7. Conta e sincronização

| Onde | O que acontece |
|---|---|
| Menu da conta | O estado da sincronização em palavras: "Em dia", "Sincronizando…", "Sem rede: 3 alterações guardadas neste aparelho" |
| Sessão expirada | O uso continua. O menu e um aviso pedem "Entrar de novo", e as fichas não saem do aparelho |
| Conflito | O aviso diz qual ficha virou cópia ("Krusk (conflito 21/11 14:32)") |
| Sair com tudo enviado | Pergunta antes, depois limpa o aparelho |
| Sair com alteração por enviar | O diálogo explica e oferece esperar a sincronização |

## F8. Imprimir

1. "⋯ › Imprimir/PDF" na ficha, ou "Imprimir" na ficha pronta, abre a **Impressão**.
2. A prévia, e "Imprimir / Salvar PDF" chama a impressão do sistema; no APK, a do Android.
