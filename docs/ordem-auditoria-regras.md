# Ordem Paranormal — Auditoria de Regras contra o Livro

Data: 2026-07-29. Diferente do [levantamento de automação](./ordem-automacao-levantamento.md), que
perguntava "isso está calculado?", esta auditoria pergunta **"isso está calculado CERTO?"** —
comparando cada número e regra implementada com o livro (`docs/_book-extracts/ordem-paranormal.txt`).

## Conferido e correto

Verificado item por item contra as tabelas e o texto do livro. Nada a fazer aqui:

| Área | Referência | Situação |
|---|---|---|
| PV/PE/SAN iniciais das 3 classes | Tabelas 1.3/1.4/1.5 | ✅ 20+Vig/2+Pre/12, 16+Vig/3+Pre/16, 12+Vig/4+Pre/20 |
| Ganhos por degrau de NEX | idem | ✅ 4/2/3, 3/3/4, 2/4/5 |
| Limite de PE por turno | Tabela 1.2 | ✅ 1 em NEX 5% … 20 em NEX 99% |
| Cadência da progressão | Tabelas 1.3/1.4/1.5 | ✅ trilha 10/40/65/99, poderes 15/30/45/60/75/90, atributo 20/50/80/95, grau 35/70, versatilidade 50 |
| Grau de Treinamento (quantidade) | p. 26/29/33 | ✅ 1+Int (combatente), 5+Int (especialista), 3+Int (ocultista) |
| Perícias e proficiências por classe | p. 26/29/33 | ✅ inclusive Ocultista sem proficiência de proteção |
| Geração de atributos | p. 16 | ✅ todos em 1, 4 pontos, um pode ir a 0 por +1 ponto, teto inicial 3 (soma sempre 9) |
| Teto do Aumento de Atributo | p. 26 | ✅ 5, e só "desta forma" (maldição pode passar) |
| Defesa | p. 37 | ✅ 10 + Agilidade + modificadores |
| Deslocamento padrão | p. 37 | ✅ 9m |
| Patentes | Tabela 3.1 | ✅ PP, limite de crédito e vagas por categoria |
| Capacidade de carga | p. 53 | ✅ 5 espaços por ponto de Força (2 se Força 0) |
| Custo de rituais | Tabela 5.2 | ✅ 1/3/6/10 PE |
| DT de ritual | p. 121 | ✅ 10 + limite de PE + **Presença** (os exemplos do livro, NEX 5% → 14 e NEX 99% → 35, fecham) |
| Limite do Aprender Ritual | p. 119 | ✅ igual ao Intelecto; rituais de classe do Ocultista não contam |
| Origens (26) | p. 17-21 | ✅ as 2 perícias treinadas e o poder de cada uma |
| Tabela de origens por 2d20 | Tabela 1.1 | ✅ as faixas de rolagem batem com a curva de 2d20 |
| Armas (34) | Tabela 3.3 | ✅ categoria, dano, crítico, alcance, espaços e empunhadura — **exceto o Florete** (ver F5) |
| Munições (6) | Tabela 3.4 | ✅ categoria e espaços |
| Proteções (3) | Tabela 3.6 | ✅ +5/I/2, +10/II/5, escudo +2/0/2; RD 2 e penalidade de carga da pesada; escudo conta como pesada p/ proficiência |
| Rituais (81) | p. 122-160 | ✅ contagem fecha (80 de elemento único + Amaldiçoar Arma multi-elemento) |
| Maldições (34) | p. 145-148 | ✅ Vitalidade +15 PV, Esforço Adicional +5 PE, atributos +1 (Carisma sem PE, Sagacidade sem perícias), Cinética RD 2/5 por peso |
| Dedicação (Universitário) | p. 21 | ✅ +1 PE, +1 por NEX ímpar (15…95), limite +1 |

**Erro de edição no livro, já registrado:** o exemplo de DT da p. 80 (Vigor 3, NEX 55% → 18) contradiz
a Tabela 1.2, que dá limite de PE 11 nesse NEX (→ 24). O 18 corresponde ao limite do NEX 25%. Os
exemplos da p. 121 usam a tabela corretamente, o que confirma o deslize. Seguimos a tabela.

---

> **Estado: todos os problemas corrigidos em 2026-07-30.** As seções abaixo descrevem cada achado
> como diagnosticado; o que mudou está no fim de cada uma, em **Correção**. Dois achados novos
> apareceram durante a implementação (F8 e F9) e também estão fechados.

## Problemas encontrados

### F1 — Sobrecarga bloqueia a ficha em vez de penalizar (P0)

**Livro (p. 53):** "Se ultrapassar esse limite, fica **sobrecarregado**; você sofre –5 em Defesa e
testes de perícia afetadas por carga, e seu deslocamento é reduzido em –3m. Você **não pode
ultrapassar o dobro** desse limite."

**Hoje:** `isEquipmentStepComplete` devolve `false` assim que os espaços passam da capacidade — a
etapa trava. O app proíbe um estado que o livro permite (com penalidade).

**Correção:** permitir até 2× a capacidade, aplicar as três penalidades na ficha (Defesa −5, perícias
de carga −5, deslocamento −3m) e bloquear só acima de 2×. As penalidades de carga já têm canal
próprio (o −5 da Proteção Pesada), então somam naturalmente.

### F2 — Penalidade por não proficiência com ARMA não é aplicada (P1)

**Livro (p. 56):** "Se você atacar com uma arma com a qual não seja proficiente, sofre **–ØØ** nos
testes de ataque."

**Hoje:** a UI marca "Sem Proficiência" no card do item, mas `getOrdemWeaponAttack` não altera
`rollDice` — a linha de ataque de um Ocultista com fuzil mostra os mesmos dados de um Combatente.

### F3 — Penalidade por não proficiência com PROTEÇÃO não é aplicada (P1)

**Livro (p. 62):** "Se você usar uma proteção com a qual não seja proficiente, sofre **–ØØ** em testes
baseados em Força ou Agilidade."

**Hoje:** idem — só o rótulo. Esta é mais ampla que a F2: atinge todas as perícias de Força e
Agilidade, não só ataques. Um Ocultista de proteção leve (nenhuma classe dá isso a ele) deveria
carregar −ØØ em metade da ficha.

**As duas exigem a regra de dados negativos (p. 13), hoje ausente do projeto:** "Se uma penalidade
for diminuir o número de dados que você rola para menos que 1, role a quantidade de dados que
rolaria se essa penalidade fosse um bônus, mas escolha o **pior** valor." Ex.: Agilidade 2 com −ØØ
→ rola 4d20 e pega o pior.

### F4 — Engenhosidade (Especialista) não existe no projeto (P2)

**Livro (Tabela 1.4 e p. 29):** a Tabela 1.4 lista "Engenhosidade (veterano)" em NEX 40% e
"Engenhosidade (expert)" em NEX 75%. A regra: "quando usa sua habilidade Eclético, você pode gastar
2 PE adicionais para receber os benefícios de ser veterano na perícia. Em NEX 75%, pode gastar 4 PE
adicionais para receber os benefícios de ser expert."

**Hoje:** a habilidade do Especialista no `classes.json` descreve só Eclético e Perito. Engenhosidade
não aparece em lugar nenhum — nem como texto. É a terceira parte da habilidade de classe.

**Correção:** entra no `scalingByNex` da habilidade de classe, que já resolve o patamar pelo NEX.

### F5 — Florete: tipo de dano divergente (P3, decisão sua)

**Livro (Tabela 3.3):** `Florete | I | 1d6 | 18 | — | C | 1` — tipo **C** (corte).

**Hoje:** `"damageType": "P"` (perfuração), e a descrição que escrevemos ("estocada perfurante")
reforça o erro.

Fisicamente o florete é arma de estocada, então **pode ser typo do livro** — mas a fonte da verdade
do projeto é o livro. Decisão sua: seguir a tabela (C) ou manter P como correção consciente.

### F6 — Armas de arremesso não oferecem o teste de Pontaria (P4)

**Livro (p. 56):** Faca, Lança e Machadinha aparecem como corpo a corpo **com alcance Curto** — podem
ser arremessadas. E: "Quando você ataca com uma arma de arremesso, soma seu valor de Força às
rolagens de dano", mas o teste é de **Pontaria**.

**Hoje:** cada arma tem um único `weaponCategory`, então essas três são `corpo_a_corpo` e a ficha
mostra só "Luta". Quem arremessa a faca não tem a linha do teste certo.

**Correção possível:** uma segunda linha de ataque ("Faca (arremesso) — Pontaria") para armas corpo a
corpo que têm alcance.

### F7 — Coronhada e arma improvisada fora do catálogo (P4)

**Livro (Tabela 3.3 e p. 59):** Coronhada (1d4/1d6, x2, tipo I) — usar uma arma de fogo como
contundente. Arma improvisada: corpo a corpo de uma mão, 1d6, com **−Ø no teste de ataque**. Ataque
desarmado 1d3 não letal (este já temos).

Não são itens requisitáveis, então o lugar deles é uma nota de ficha ao lado do Desarmado, não o
catálogo de equipamento.

---

## Achados novos, durante a implementação

### F8 — Atributo 0 mostrava "0d20" na ficha (P0)

**Livro (p. 16):** "Se você tem um atributo 0, rola **dois dados** em testes daquele atributo, mas usa
o **pior** resultado."

Atributo 0 é legal na criação (o livro reduz um atributo a 0 na própria personagem-exemplo, Bianca,
com Força 0), e a ficha calculava o pool como o valor do atributo — resultando em `0d20`, que não
existe. Fechado junto com F2/F3, porque é a mesma máquina de "role e pegue o pior".

### F9 — Arremesso usava Luta em vez de Pontaria (P1, latente)

**Livro (p. 56):** ataques de arremesso são ataques **à distância** — "para atacar com uma arma de
combate à distância, faça um teste de **Pontaria**... São subdivididas em de arremesso, disparo e
fogo" — mas somam Força no dano, ao contrário de disparo e fogo.

`isMelee()` devolvia `true` para `arremesso` e era usada tanto para escolher a perícia quanto para
somar Força, misturando as duas coisas. Não tinha efeito visível porque nenhuma arma do catálogo é
`arremesso` — mas quebrou na hora de implementar a F6. Agora `isMelee` significa só "corpo a corpo"
(quem usa Luta) e `addsStrengthToDamage` cobre corpo a corpo **e** arremesso.

---

## Correções aplicadas (2026-07-30)

| Achado | O que mudou |
|---|---|
| **F1** | `getLoadState` classifica em dentro do limite / sobrecarregado / impossível. Passar da capacidade é permitido e aplica −5 Defesa (via `getModifiedDefenseBonus`), −5 nas perícias de carga (via o canal de bônus, acumulando com a Proteção Pesada) e deslocamento 6m. Só acima de 2× bloqueia. Aviso destacado no Equipamento e bloco próprio na Revisão e no PDF |
| **F2** | Arma sem proficiência: −ØØ no teste de ataque, com a fonte anotada na linha |
| **F3** | Proteção sem proficiência: −ØØ em **todos** os testes de Força e Agilidade — entra na tabela de perícias e nos ataques por Luta/Pontaria (não no ataque por Ocultismo, que é Intelecto). Aviso próprio no Equipamento, porque a penalidade é ampla |
| **F4** | Engenhosidade entrou na habilidade do Especialista, com `scalingByNex` resolvendo o patamar (NEX 40% veterano, 75% expert) |
| **F5** | Florete: `damageType` P → **C**, e a descrição corrigida (seguindo a Tabela 3.3, por decisão do usuário) |
| **F6** | Faca, Lança e Machadinha rendem uma segunda linha, "(arremesso)", com Pontaria e a Força ainda somada no dano |
| **F7** | Coronhada virou ataque sintético quando o agente carrega arma de fogo (1d4, ou 1d6 se a arma é de duas mãos, impacto letal). Arma improvisada ficou fora, por decisão do usuário |
| **F8** | `getDicePool` centraliza o pool: atributo 0 → 2 dados pelo pior; penalidade que derruba abaixo de 1 → rola como se fosse bônus, pelo pior. A ficha marca "pior" onde aplicável. **Metade revertida em 2026-08-02** — ver abaixo |
| **F9** | `isMelee` passou a ser só corpo a corpo; `addsStrengthToDamage` cobre a regra de dano do arremesso |

### F8, revertido pela metade (2026-08-02)

O "2 pior" do **atributo 0** saiu: `getDicePool(0)` volta a render **0 dados**, e a ficha volta a
mostrar `0` na coluna de dados e `0d20` nos ataques — como era antes da auditoria. É uma decisão
de produto do usuário contra a p. 16 do livro: o "2 pior" na coluna confundia mais do que ajudava.
A regra segue digitalizada em `regras-atributos.md` — **não é bug, não reimplementar sem pedido.**

A outra metade do F8 **fica**: a regra de dados negativos da p. 13, quando uma **penalidade**
(arma/proteção sem proficiência, condições) derruba o pool abaixo de 1 dado, continua rolando como
se a penalidade fosse bônus e pegando o pior. É outra regra, e o usuário não pediu pra tirar.

**Fontes de proficiência conferidas exaustivamente** antes de aplicar F2/F3 (a penalidade errada é
pior que penalidade nenhuma). O livro concede proficiência em exatamente 6 lugares para armas —
classe, Armamento Pesado, Balística Avançada, Ninja Urbano, Mira de Elite e Ferramenta de Trabalho
(que diz "sabe usar", sem a palavra proficiência) — e 3 para proteções: classe, Proteção Pesada e o
Escudo contando como pesada. Todas já estavam implementadas, inclusive quando o poder chega por
Versatilidade ou Expansão de Conhecimento.

---

# Segunda rodada (2026-07-30)

> **Estado: corrigido.** Ver **Correções da segunda rodada** no fim.

Áreas que a primeira rodada não tinha coberto: Tabela 2.1 (perícias), pré-requisitos dos poderes de
classe, Tabela 3.5 (modificações de arma) e — o filão principal — a seção **"Habilidades de Armas"**
e as **descrições individuais das armas** (p. 58-61), que carregam regras que a Tabela 3.3 não mostra.

## Conferido e correto nesta rodada

| Área | Referência | Situação |
|---|---|---|
| As 28 perícias: atributo-base, "somente treinada", "penalidade de carga" | Tabela 2.1 | ✅ exceto a contradição da Intuição (ver G11) |
| Pré-requisitos dos poderes de classe (todos os 20 que têm) | p. 26/29/33 | ✅ inclusive Combater com Duas Armas e Movimento Tático, que o grep só achou depois (o livro hifeniza "Pré-re-quisito" entre linhas) |
| Modificações de arma e munição (16) | Tabela 3.5 | ✅ inclusive Dum dum +2 multiplicador e Explosiva +2d6 |
| Mapeamento arma ↔ munição e durações dos pacotes | p. 60 | ✅ confirma o vínculo implementado ontem |
| Coronhada: 1d4 leve/uma mão, 1d6 duas mãos | p. 58 | ✅ confirma o que foi implementado ontem |

## Problemas encontrados

### G1 — Armas ágeis não existem no projeto (P0)

**Livro (p. 59, "Habilidades de Armas → Armas Ágeis"):** "Facas, punhais, cajados, nunchakus,
floretes e katanas permitem que você aplique sua **Agilidade em vez de sua Força** em testes de
ataque e rolagens de dano realizadas com elas."

O changelog da edição (p. 6) trata isso como mudança de destaque: o poder "Acuidade com Arma" foi
**removido** justamente porque as armas ágeis passaram a permitir builds de corpo a corpo por
Agilidade "sem que eles precisem pagar nada por isso". E o poder **Artista Marcial** diz que o
ataque desarmado "conta como armas ágeis" — hoje o código tem um comentário dizendo que isso não é
modelado porque nada dependia disso. Passou a depender.

**Hoje:** `getOrdemWeaponAttack` usa Força para todo corpo a corpo, no pool de dados **e** no dano.
Um agente de Agilidade 4 / Força 1 com katana aparece na ficha com 1d20 e +1 de dano, quando deveria
ter 4d20 e +4.

**São 6 armas:** faca, punhal, cajado, nunchaku, florete, katana (+ desarmado com Artista Marcial).

**Decisão de UX pendente:** o livro diz "permitem que você aplique" — é escolha do jogador por
ataque. Ou a ficha usa automaticamente o melhor atributo (os dois — ataque e dano — trocam juntos,
então o maior é sempre a escolha ótima), ou vira uma escolha explícita como a perícia de ataque da
Lâmina Maldita.

### G2 — Arco Composto soma Força no dano (P1)

**Livro (p. 58):** "Arco Composto. [...] **Ao contrário de outras armas de disparo, permite que você
aplique seu valor de Força às rolagens de dano.**"

**Hoje:** `addsStrengthToDamage` cobre só corpo a corpo e arremesso, então o arco composto não soma
nada — é a única arma de disparo com essa exceção.

### G3 — Motosserra: −2 nos testes de ataque (P1)

**Livro (p. 59):** "esta arma é muito desajeitada e **impõe uma penalidade de –2 nos seus testes de
ataque**". Penalidade fixa e incondicional, que a ficha não aplica. (O outro efeito — "sempre que
rolar um 6 em um dado de dano, role um dado adicional" — é rolagem em jogo, cabe como nota.)

### G4 — Armas automáticas e rajada (P1)

**Livro (p. 59):** "Fuzis de assalto, submetralhadoras e metralhadoras podem disparar tiros únicos
[...] ou **rajadas**. Quando dispara uma rajada, você sofre **–Ø no teste de ataque, mas causa 1 dado
de dano adicional** do mesmo tipo."

Duas consequências: (a) a rajada é uma segunda forma de atacar com essas três armas, que a ficha não
mostra; (b) essas armas **já são automáticas**, mas o catálogo não marca isso — então a modificação
**Ferrolho Automático** ("a arma se torna automática") é oferecida a elas, onde é redundante. A
modificação Compensador ("anula a penalidade por rajadas") também não tem como agir sem a rajada
modelada.

### G5 — Metralhadora: −5 sem Força 4 ou apoio (P2)

**Livro (p. 59):** "você precisa ter **Força 4 ou maior** ou gastar uma ação de movimento para
apoiá-la em seu tripé; caso contrário, **sofre –5 em seus ataques**." A ficha conhece a Força, então
dá para resolver: com Força < 4, mostrar a penalidade (ou a nota de que exige apoio).

### G6 — Fuzil de Precisão: +5 na margem se veterano em Pontaria (P2)

**Livro (p. 59):** "Se for **veterano em Pontaria** e mirar com um fuzil de precisão, você recebe
**+5 na margem de ameaça**." A ficha sabe o grau de treinamento — é nota resolvível.

### G7 — Regras de empunhadura condicionais (P2)

- **Katana** (p. 59): "Se você for **veterano em Luta** pode usá-la como uma **arma de uma mão**."
- **Cajado** (p. 58): "pode ser usado com Combater com Duas Armas (e poderes similares) [...] como
  se fosse uma arma de uma mão e uma arma leve."

### G8 — Armas com área e regras de alcance próprias (P2)

- **Espingarda** (p. 58): "causa apenas **metade do dano** em alcance médio ou maior."
- **Lança-chamas** (p. 59): atinge todos numa **linha de 1,5m** em alcance curto; um único teste de
  ataque comparado com a Defesa de todos; atingidos ficam **em chamas**.
- **Bazuca** (p. 58): dano no alvo **e em todos num raio de 3m** (estes com Reflexos DT Agi para
  metade); pode ser disparada num **ponto**, sem teste de ataque.
- **Besta, Balestra e Bazuca**: exigem ação de movimento para recarregar a cada disparo.

### G11 — Intuição: o livro se contradiz (nenhuma ação, decisão registrada)

**Tabela 2.1** lista Intuição com atributo-base **Int**. O cabeçalho da descrição da perícia (p. 45)
diz **INTUIÇÃO (PRE)**.

Nossos dados usam **Presença**, e é a leitura defensável: a descrição diz "mede sua empatia e sexto
sentido"; Percepção também é Presença; e o poder paranormal **Sensitivo** concede "+5 em Diplomacia,
Intimidação e Intuição" — um trio coerente de perícias de Presença. A célula da tabela parece ser o
deslize. Sem mudança de código. **Confirmado pelo usuário (2026-07-30): Intuição é com Presença.**

---

## Correções da segunda rodada (2026-07-30)

| Achado | O que mudou |
|---|---|
| **G1** | Campo `agile` nas seis armas do livro (faca, punhal, cajado, nunchaku, florete, katana) e no desarmado quando há Artista Marcial. O ataque usa o **melhor** entre Força e Agilidade — no pool de dados **e** no bônus de dano —, e a ficha mostra qual atributo em `attributeUsed` ("Luta (AGI) 4d20"). O ataque por Ocultismo (Lâmina Maldita) fica fora da troca, porque é Intelecto |
| **G2** | `addsStrengthDamage` no Arco Composto: soma Força no dano apesar de ser arma de disparo |
| **G3** | `attackPenalty: 2` na motosserra, descontada do bônus de ataque; o dado extra ao rolar 6 e a ação para ligar viraram notas |
| **G4** | `automatic` nas três armas automáticas, visível no resumo do card e como nota na ficha ("pode disparar rajada: −Ø por +1 dado"). A modificação Ferrolho Automático deixa de ser oferecida a elas (`excludesAutomatic`). A rajada em si não é modelada, por decisão do usuário |
| **G5** | Nota da metralhadora, só quando a Força é menor que 4: exige apoiar em tripé, senão −5 |
| **G6** | Nota do fuzil de precisão, só quando veterano ou expert em Pontaria: +5 na margem ao mirar |
| **G7** | Nota da katana (uma mão, se veterano em Luta) e do cajado (conta como uma mão e leve para Combater com Duas Armas) |
| **G8** | Notas de espingarda (metade do dano em alcance médio+), lança-chamas (linha de 1,5m), bazuca (raio de 3m, disparo em ponto) e recarga de besta/balestra/bazuca. Também a corrente (+2 para desarmar e derrubar) |

**Decisão de UX na G1:** o livro diz "permitem que você aplique", o que é escolha do jogador por
ataque. A ficha usa o melhor atributo automaticamente porque ataque e dano trocam **juntos** — não há
trade-off a decidir, o maior é sempre ótimo. Mas o atributo aparece na linha ("Luta (AGI)"), pra a
regra não ficar escondida e o jogador poder optar diferente na mesa.

Nove testes antigos falharam ao aplicar a G1, todos porque usavam a **faca** (que é ágil) com
Agilidade 3 / Força 2 — o número mudou porque a regra mudou. Os que testavam a regra BASE de corpo a
corpo passaram a usar o machete (não ágil); os demais tiveram a expectativa atualizada com o motivo
no comentário.

---

# Terceira rodada (2026-07-30)

Áreas restantes: os **81 rituais em detalhe** (a primeira rodada só conferiu a contagem), os poderes
paranormais e as tabelas de equipamento geral. Os stat blocks dos rituais foram comparados campo a
campo com o livro por script, normalizando os cortes de palavra do extract do PDF ("Vonta de",
"Forti tude", "pes soal").

## Conferido e correto nesta rodada

| Área | Situação |
|---|---|
| Os 81 rituais: círculo, elementos, execução, alcance e alvo | ✅ nenhuma divergência |
| Pré-requisitos dos poderes paranormais (10 dos 22 têm) | ✅ Conhecimento/Energia/Morte/Sangue com as contagens certas |
| Semântica do `elementCount` | ✅ "Morte 2" exige **dois outros** poderes de Morte — a contagem só acumula depois da instância ser validada, como a p. 114 manda |
| Unicidade dos poderes paranormais | ✅ "só pode escolher cada poder uma vez", exceto Aprender Ritual e a 2ª cópia por afinidade |
| Tabela 3.8 (27 itens gerais, acessórios e explosivos): categoria e espaços | ✅ inclusive a Mochila Militar, cujo `*` no livro é 0 espaço |
| Chamas do Caos sem linha de Resistência | ✅ o livro realmente não tem — foi falso positivo do meu primeiro script |

## Problemas encontrados

### H1 — 13 campos de stat block de ritual truncados ou vazios (P1)

A digitalização cortou valores nas quebras de linha do livro. Em 12 rituais, o que a ficha imprime
está incompleto:

| Ritual | Campo | Nosso | Livro |
|---|---|---|---|
| Canalizar o Medo | duração | `permanente até ser` | `permanente até ser descarregada` |
| Compreensão Paranormal | resistência | `Vontade anula` | `Vontade anula (veja texto)` |
| Convocar o Algoz | resistência | `Vontade parcial,` | `Vontade parcial, Fortitude parcial` |
| Decadência | resistência | `Fortitude reduz` | `Fortitude reduz à metade` |
| Desacelerar Impacto | duração | `até chegar ao solo ou` | `até chegar ao solo ou cena, o que vier primeiro` |
| Eco Espiral | resistência | `Fortitude reduz` | `Fortitude reduz à metade` |
| Hemofagia | resistência | `Fortitude reduz` | `Fortitude reduz à metade` |
| Invadir Mente | duração | `instantânea` | `instantânea ou 1 dia` |
| Invadir Mente | resistência | *(vazio)* | `Vontade parcial ou nenhuma` |
| Mergulho Mental | resistência | `Vontade parcial` | `Vontade parcial (veja texto)` |
| Miasma Entrópico | resistência | `Forti tude parcial` | `Fortitude parcial (veja texto)` |
| Paradoxo | resistência | `Fortitude reduz` | `Fortitude reduz à metade` |
| Vínculo de Sangue | resistência | `Fortitude` | `Fortitude anula` |

**Por que importa:** a Revisão e o PDF imprimem a resistência de cada ritual conhecido. "Fortitude
reduz", sem o "à metade", não diz ao jogador o que um sucesso faz; "Vínculo de Sangue: Fortitude"
esconde que o teste **anula** o ritual. E `Forti tude` é um erro visível na ficha.

O `Forti tude` mostra que parte da digitalização veio de cópia direta do PDF, então a mesma classe de
erro pode existir nas 81 **descrições** — que este script não compara (só os campos do stat block).

### H2 — Discente e Verdadeiro só existem como texto (P2, decisão pendente)

Praticamente todo ritual tem versões avançadas: "Discente (+2 PE): muda o bônus de dano para +2d6.
Requer 2º círculo." / "Verdadeiro (+5 PE): ... Requer 3º círculo e afinidade." Hoje isso vive dentro
da `description`, como texto corrido.

A ficha calcula o custo base com todas as reduções (Ritual Predileto −1, Mestre em Elemento −1,
Tatuagem Ritualística −1), mas não os custos avançados — então quem quiser conjurar um Discente
refaz a conta na mesa. E os requisitos ("Requer 3º círculo", "Requer 4º círculo e afinidade") são
verificáveis contra o personagem: a ficha poderia dizer **quais versões ele já pode usar**.

Estruturar isso significaria extrair de cada descrição os degraus (nome, custo extra, círculo
mínimo, exige afinidade) — trabalho de dados considerável, e a decisão de fazer ou não é do usuário.

**Decisão do usuário (2026-07-30): não estruturar.** O texto do livro já diz "+3 PE" / "+5 PE" em
cada degrau, e os rituais continuam mostrando todas as versões na descrição. Sem mudança.

## Correções da terceira rodada (2026-07-30)

**19 campos de stat block corrigidos em 17 rituais** (13 da tabela da H1, mais 6 encontrados
depois). Os seis extras apareceram porque os testes de regressão são mais rígidos que o script de
auditoria: o script comparava normalizando espaços, então `"instantâ nea"` batia com `instantânea` do
livro e passava — mas o dado quebrado é o que a ficha imprime.

| Ritual | Campo | Era | Virou |
|---|---|---|---|
| Vomitar Pestes | resistência | `Reflexos reduz` | `Reflexos reduz à metade` |
| Convocação Instantânea | alcance | `ilimita do` | `ilimitado` |
| Decadência, Eletrocussão, Hemofagia, Lâmina do Medo | duração | `instantâ nea` | `instantânea` |

**Três suspeitos que estavam CERTOS** e não foram tocados, porque o livro é assim mesmo:
Perturbação (`Vontade (anula)`, com parênteses), Poeira da Podridão (`Fortitude (veja texto)`) e
Deflagração de Energia (stat block sem linha de Duração).

### Testes de regressão

Cinco travas novas em `ritualUtils.test.ts`, mirando a *classe* do erro e não só os casos corrigidos:

- nenhum campo termina em conector solto ou pontuação (`Fortitude reduz`, `Vontade parcial,`)
- nenhum campo tem palavra partida pelo OCR (`Forti tude`, `instantâ nea`, `ilimita do`)
- **execução** e **alcance** têm vocabulário fechado no livro, então viraram allowlist — trava bem
  mais forte que padrão de texto
- todo termo de resistência diz o que o sucesso faz (um `Fortitude` sozinho não informa nada)
- os 19 valores corrigidos, um a um

Foram esses testes que acharam os 6 casos extras.

### Passada nas descrições (2026-07-30)

O `Forti tude` levantou a suspeita de que a digitalização tinha vindo de cópia direta do PDF, e que
a mesma classe de artefato poderia estar nos textos. Três verificações:

**1. As 81 descrições de ritual são fiéis ao livro — 100%.** Comparação por continência: o texto do
livro sem lixo de paginação e com a hifenização de fim de linha juntada, tudo normalizado sem
espaços nem acentos, tem que CONTER a nossa descrição. As 81 passaram. O artefato estava confinado
aos campos do stat block (já corrigidos), não ao corpo do texto.

**2. Varredura de artefato de OCR nos 12 arquivos de dados** (rituais, poderes de classe, trilhas,
origens, poderes paranormais, maldições, equipamentos, perícias, classes, patentes, modificações,
atributos), procurando hífen solto no meio de palavra (`"modi- ficação"`), espaço duplo, quebra de
linha vazada, marca d'água do PDF e raízes que o OCR costuma partir: **limpo**. O único acerto foi
falso positivo ("Você **modifica s**ua aparência").

**3. Fidelidade numérica das descrições de habilidade** — 45 poderes de classe, 60 features de
trilha, 26 poderes de origem, 22 paranormais e 34 maldições. Como nossos textos são condensados (não
literais), o teste foi: todo número, dado e custo que aparece no NOSSO texto tem que existir no
trecho correspondente do livro. **Nenhuma divergência real.** Quatro sinalizações, todas resolvidas:

- *Faro para Pistas* e *Ritualística*: falha do localizador — pegou a Tabela 1.1 num caso e o poder
  de classe "Tatuagem Ritualística" no outro (colisão de nome com a maldição "Ritualística")
- *Conjuração* e *Ritualística*: nosso texto é o do livro **mais** um parêntese que nós acrescentamos
  explicitando os custos da Tabela 5.2 (1/3/6/10 PE) — acréscimo correto, conferido na 1ª rodada
- *Sangue de Ferro*: ver a limitação abaixo

### Limitação do extract (não é bug nosso)

O `docs/_book-extracts/ordem-paranormal.txt` tem pelo menos um ponto onde a quebra de página comeu
texto do corpo: a descrição de **Sangue de Ferro** termina em "Você recebe +2 pon-" e a linha
seguinte já é o capítulo RITUAIS. O resto do poder não está no extract, então nossa descrição dele
**não pode ser verificada por aqui** — ela é consistente e paralela à do Potencial Aprimorado (que é
verificável), mas conferir de verdade exige a página do PDF.

Vale como recado geral: "conferido contra o extract" não é o mesmo que "conferido contra o livro
impresso" nos pontos onde o extract perdeu conteúdo.

---

# Quarta rodada (2026-07-30)

As três lacunas de cobertura que a terceira rodada declarou em aberto: a Tabela 3.10 (itens
paranormais), a Afinidade Elemental (p. 116) e os pontos do Capítulo 4/5 que tocam a ficha.

## Conferido e correto

| Área | Situação |
|---|---|
| Tabela 3.10 — os 6 itens paranormais, categoria e espaços | ✅ Amarras II/1, Câmera II/1, Componentes 0/1, Emissor II/1, Escuta II/1, Scanner II/1 |
| Descrições dos itens paranormais | ✅ condensadas mas fiéis (armadilha e laçar das Amarras, DTs, custos em PE) |
| Afinidade Elemental (p. 116) | ✅ elemento a partir do NEX 50%, ativação no primeiro transcender dali em diante, e os 3 benefícios cobertos: dispensa de componentes, o ±ØØ como nota, e a 2ª escolha de poder |
| Mapa do elemento opressor (`OPPRESSOR_OF`) | ✅ o livro diz "a Morte é o elemento opressor do Sangue" e o mapa tem `blood: 'death'`; o ciclo inteiro fecha com o `OPPRESSES` de `curseUtils` |
| Condições `machucado` e `morrendo` | ✅ as condições que nossos efeitos citam existem e significam o que dizem |

**Mais uma contradição interna do livro:** a Tabela 3.10 lista "**Câmara** de aura paranormal", mas a
descrição do item (p. 67) diz "**Câmera** de Aura Paranormal. Esta **câmera** amaldiçoada..." e o
efeito é tirar fotos. Nossos dados usam "Câmera", que é o certo. Sem ação — é o terceiro caso, junto
com o exemplo de DT da p. 80 e o atributo-base da Intuição.

## Problemas encontrados

### I1 — Amarras e Scanner nunca resolvem o elemento (P1)

O livro nomeia três itens paranormais com o placeholder "(Elemento)", porque o elemento é escolhido
ao requisitar: **Amarras de (Elemento)**, **Componentes Ritualísticos de (Elemento)** e **Scanner de
Manifestação Paranormal de (Elemento)**. O elemento muda o efeito — as Amarras só imobilizam
criaturas vulneráveis *ao elemento que as compõe*, e o Scanner detecta manifestações *do elemento
escolhido*.

Os Componentes nós dividimos em **4 itens concretos** (um por elemento), e isso funciona: alimenta o
aviso de componentes faltando. Mas Amarras e Scanner ficaram como **item único com o `(Elemento)`
literal no nome** — então a ficha imprime "Amarras de (Elemento)", um placeholder não resolvido, e o
jogador não tem onde registrar qual elemento escolheu.

É a mesma classe de escolha que já foi resolvida duas vezes (perícia do acessório, perícia do kit).
Duas formas:

- **dividir em 4 itens cada** (8 novas entradas), seguindo o precedente dos Componentes; ou
- **escolha de elemento por unidade**, como a maldição Proteção Elemental (`element: 'varies'` +
  `choice: 'element'`) e o kit já fazem — mantém o catálogo com um item por item do livro

### I2 — O limiar de "machucado" não aparece na ficha (P2)

**Livro (p. 94):** "Machucado. Se estiver com **menos da metade** de seus PV totais, você está
machucado. Por si só, essa condição não causa penalidades, mas serve de pré-requisito para certas
habilidades e efeitos."

E há várias habilidades penduradas nela: **Inquebrável** (+10 Defesa e RD 5 enquanto machucado),
**Sangue Fervente** (+1/+2 em Agilidade ou Força), **Sangue Vivo** (cura acelerada na primeira vez
que ficar machucado) e **Resgate** (aliado machucado). A ficha mostra a condição como texto —
"enquanto estiver machucado" — mas nunca diz **a partir de quantos PV isso vale**, embora o número
seja trivial de derivar do PV total que já está impresso ao lado.

Para um agente com 34 PV, machucado é 16 PV ou menos. Hoje o jogador faz essa conta no meio do
combate, com três efeitos dependendo dela.

## Correções da quarta rodada (2026-07-30)

**I1 — escolha de elemento por unidade.** `needsElementChoice` marca os dois itens, e o elemento
escolhido vive em `draft.equipmentElementChoices` por UNIDADE — dá pra carregar Amarras de Sangue e
Amarras de Morte ao mesmo tempo, como um ritual multi-elemento pode ser conhecido em dois elementos.
São os 4 elementos paranormais (não há versão de Medo, como não há Componentes Ritualísticos de Medo).

O detalhe que fecha a coisa: **`getInstanceLabel` resolve o placeholder**, então "Amarras de
(Elemento)" vira "Amarras de Sangue" em todo lugar de uma vez — inventário, avisos, PDF —, e a
etapa fica pendente enquanto a escolha não é feita, com os chips de elemento no card do item.

**I2 — limiar de machucado na ficha.** `getWoundedThreshold(maxHp)` = `ceil(PV/2) − 1`, o maior valor
que ainda é "menos da metade". Aparecia embaixo do PV na Revisão ("machucado com 16 ou menos") e no
quadro de PV do PDF.

> **Revertido em 2026-07-30, por decisão do usuário.** "Todo mundo sabe olhar pra própria vida e
> sabe se tá abaixo da metade ou não" — a linha era ruído numa ficha que já imprime o PV total e tem
> campo em branco para o PV atual. A função e o teste foram removidos junto com a exibição. Vale
> igualmente para o limiar de perturbado da quinta rodada (L4). **Se algum dia voltar, o motivo terá
> de ser outro** (por exemplo, a ficha passar a rastrear PV atuais), não o cálculo em si.

---

# Quinta rodada (2026-07-30)

O método mudou. As quatro rodadas anteriores perguntavam "o que temos está certo?"; esta perguntou
**"o que o livro tem e nós não temos?"** — cobertura inversa, por script, comparando o CONJUNTO de
habilidades do livro com o dos dados, em vez de cada dado nosso contra o livro. Foi assim que as
áreas cobertas "de um lado só" finalmente fecharam.

## Conferido e correto

| Área | Verificação | Situação |
|---|---|---|
| **60 habilidades de trilha** (15 × 4) | cobertura nos DOIS sentidos + NEX + ordem + texto | ✅ nenhuma falta, nenhuma inventada, nenhum NEX trocado |
| **45 poderes de classe** | idem, extraindo os bullets do capítulo 1 | ✅ exatamente 45 nos dois lados |
| **22 poderes paranormais** | cobertura, pré-requisitos e afinidade | ✅ 2 gerais + 5 por elemento |
| **34 maldições** | cobertura por seção (12 armas / 10 proteções / 12 acessórios) e textos | ✅ |
| **26 origens** | perícias e poder, contra as **descrições** (não a Tabela 1.1 — ver abaixo) | ✅ |
| **28 perícias** | Tabela 2.1 mais os 4 kits e o escopo de cada um | ✅ |
| **Tabela 3.7** (modificações de proteção) | 4 modificações — **nunca auditada antes** | ✅ inclusive "só em pesada/leve" e o conflito Reforçada × Discreta |
| **Tabela 3.9** (modificações de acessório) | 4 modificações — **nunca auditada antes** | ✅ |
| Regra transversal das modificações | "cada modificação aumenta a categoria do item em I" (p. 62, 64 e 65) | ✅ `getEffectiveCategory` |
| **79 equipamentos** | todo número da nossa descrição tem respaldo no trecho do livro | ✅ (2 falsos positivos: o +5/+10 de Defesa vem da Tabela 3.6) |
| Itens amaldiçoados (p. 144) | elementos opressores, categoria +II/+I, bônus iguais não acumulam | ✅ |
| Condições citadas nos dados | as 24 existem no livro com o sentido que usamos | ✅ |

**Sangue de Ferro deixou de ser ponto cego.** A terceira rodada registrou que o extract cortava a
descrição em "Você recebe +2 pon-" e que o poder era inverificável por aqui. O texto **está** no
extract, deslocado para dentro do bloco do Surto Temporal (quebra de coluna): "+2 pontos de vida por
NEX… em NEX 50%, recebe 20 PV… Afinidade: +5 em Fortitude e imune a venenos e doenças". Confere
integralmente com a nossa descrição e com `hpPerNexStep: 2`. A limitação registrada lá está fechada.

## Problemas encontrados

### L1 — Itens amaldiçoados ignoravam a restrição de Patente (P1)

**Livro (p. 144):** "Independentemente de suas categorias, itens amaldiçoados são liberados apenas
para **agentes especiais, oficiais de operações e agentes de elite**."

Só as vagas por categoria eram checadas. E a restrição **não** é redundante com elas: o Escudo é
categoria 0, então com uma maldição vira categoria II — que cabe na única vaga de categoria II do
**Operador**. Um Operador conseguia sair de missão com um escudo amaldiçoado.

### L2 — "O preço da maldição" não existia no app (P2)

**Livro (p. 145):** cada maldição impõe uma penalidade **cumulativa** conforme o elemento — a cada
falha em teste do atributo ligado a ele, 2 pontos de Sanidade por maldição: Conhecimento→Intelecto,
Energia→Agilidade, Morte→Presença, Sangue→Força ou Vigor.

É o contrapeso permanente de carregar esses itens, é inteiramente derivável do loadout, e não
aparecia em lugar nenhum — nem na etapa de Equipamento, nem na ficha.

### L3 — Resistências de maldição não chegavam à ficha (P2)

Profética (Conhecimento 10), Voltaica (Energia 10), Repulsiva (Morte 10), Regenerativa (Sangue 10),
Proteção Elemental (10 no elemento escolhido) e Escudo Mental (mental 10) viviam só no texto do
efeito — enquanto **a mesma regra** vinda do poder paranormal *Resistir a Elemento* já alimentava
`elementResistances` e aparecia no quadro de Resistências. Metade das fontes contava, metade não.

### L4 — Limiar de "perturbado" ausente (P2) — **descartado**

**Livro (p. 95):** "Perturbado. Se estiver com **menos da metade de sua Sanidade total**, você está
perturbado. Por si só, essa condição não causa penalidades, mas serve de pré-requisito para certas
habilidades e efeitos." É o texto de *machucado*, palavra por palavra, trocando PV por SAN.

A quarta rodada colocou o limiar de machucado embaixo do PV (I2); a Sanidade ficou sem o equivalente.

> **Descartado em 2026-07-30, por decisão do usuário — junto com o de machucado (I2).** O jogador vê
> o próprio PV/SAN e sabe se está abaixo da metade; imprimir a conta é ruído. Diferença de peso entre
> os dois, registrada na hora da decisão: *machucado* tem quatro habilidades penduradas nele
> (Inquebrável, Sangue Fervente, Sangue Vivo, Resgate), enquanto **nenhuma** habilidade do nosso
> conteúdo depende de *perturbado* — ele só serve ao gatilho da Tabela 5.1 e a efeitos de criaturas,
> que são do lado do mestre. Mesmo assim, os dois saíram.

### L5 — Três itens perderam a DT na digitalização (P2)

Taser, Spray de Pimenta e Pistola de Dardos diziam "(Fortitude evita)"; o livro diz "(Fortitude **DT
Agi** evita)". Sem a sigla, o jogador não sabe qual é a dificuldade — e a ficha já resolvia essa mesma
fórmula (p. 80) para explosivos e rituais.

O gap era maior que os três itens: *Cai Dentro* ("DT Vig"), *Assassinar* ("DT Agi"), as Amarras (duas
DTs na mesma descrição) e o Emissor de Pulsos também deixavam a conta para a mesa.

### L6 — Soqueira não fazia nada (P2)

**Livro (p. 66):** "fornece +1 em rolagens de dano desarmado. Uma soqueira pode receber modificações
de armas corpo a corpo e **aplica os efeitos de suas modificações em seus ataques desarmados**."

Nenhuma das três partes existia: o +1 não entrava na linha do Desarmado (que a ficha calcula, com
Artista Marcial, Golpe Pesado e Mão Pesada), o item não aceitava modificações no catálogo
(`modAppliesTo` exigia `type === 'weapon'`) e portanto não havia o que repassar.

### L7 / L8 — Duas cláusulas perdidas na condensação (P3)

- **Eloquência** (Negociador NEX 10%) cortava "um alvo hostil ou envolvido em combate recebe +5 no
  teste de resistência e tem direito a um novo teste por rodada" e "quem passar fica imune por um dia".
- **Cai Dentro** (Tropa de Choque NEX 40%) cortava "só funciona se você puder ser efetivamente
  atacado" e "um oponente que passe no teste não pode ser afetado até o final da cena".

## Contradições internas do livro (registradas, sem mudança de código)

Somam-se às três já registradas (o exemplo de DT da p. 80, o atributo-base da Intuição e
Câmara/Câmera):

**4. A Tabela 1.1 tem 6 nomes de poder de origem desatualizados** em relação às descrições das
p. 17-21, que são o texto de regra:

| Origem | Tabela 1.1 | Descrição (e nossos dados) |
|---|---|---|
| Militar | "+1 de dano à distância" | **Para Bellum** (+2 com armas de fogo) |
| Operário | "Ferramentas da Profissão" | **Ferramenta de Trabalho** |
| Religioso | "Exorcismo" | **Acalentar** |
| T.I. | "Computação Avançada" | **Motor de Busca** |
| Trabalhador Rural | "Trilhas e Rumos" | **Desbravador** |
| Universitário | "Empenho" | **Dedicação** |

Parece uma revisão de edição que não voltou à tabela. Seguimos as descrições.

**5. O exemplo do Perito (p. 29) contradiz a Tabela 1.4.** O texto diz "em NEX 55%, pode gastar 4 PE
para receber +1d12"; a tabela dá **4 PE / +1d10** em 55%, e +1d12 só em 85%. Mesmo padrão do deslize
da p. 80 — seguimos a tabela.

## Correções da quinta rodada (2026-07-30)

| Achado | O que mudou |
|---|---|
| **L1** | `CURSE_ALLOWED_PATENTES` + `canPatenteUseCursedItems`; `areCursesValid` reprova quando a Patente não libera, então a etapa trava. No card, os botões de maldição ficam desabilitados com a razão no `title` e um aviso acima; **remover** continua liberado, para consertar save antigo ou Patente rebaixada depois. `getCursesBlockedByPatente` nomeia as unidades no aviso da etapa |
| **L2** | `getUnitCursePrice`/`formatUnitCursePrice` (agregado por elemento, cumulativo) e `getCursePriceNote` (por maldição). Aparece como observação curta na descrição de cada maldição no card do Equipamento, ao lado do nome do item na Revisão e em linha própria no PDF. Medo não tem preço — a p. 145 define só os quatro elementos |
| **L3** | Campos `elementResistance`/`mentalResistance` nas 6 maldições e `getCurseResistances`, que entra no quadro de Resistências (Revisão e PDF) e no resumo da página 1, com a fonte nomeada. Bônus iguais em itens diferentes contam uma vez (p. 144), mas Proteção Elemental de elementos diferentes são fontes distintas |
| **L4** | ~~limiar de perturbado na ficha~~ — **descartado na revisão do usuário**, que aproveitou para tirar também o de machucado (I2). Nenhuma função nova sobrou: `getDisturbedThreshold` e `getWoundedThreshold` foram removidas, com os testes e as duas exibições |
| **L5** | Os três textos recuperaram o "DT Agi", e `resolveDtInText` troca a sigla pelo número já calculado ("DT Vig" → "DT 18 — Vig") nas descrições que a ficha imprime: habilidades de origem/classe/trilha/poderes, maldições e itens. `getAbilityDt` centraliza a fórmula da p. 80, que `getSheetExplosives` passou a usar |
| **L6** | `flatDamageBonus` na arma sintética do Desarmado (+1 com Soqueira no loadout); `modAppliesTo` passou a aceitar a Soqueira nas modificações corpo a corpo; e `getUnarmedAttack` repassa as modificações dela para a linha, com a fonte anotada |
| **L7/L8** | As duas descrições completadas com as cláusulas que faltavam |

### Por que resolver a DT no texto, em vez de estruturar campo por campo

Estruturar exigiria um campo por caso e ainda assim não cobriria as **Amarras**, que impõem dois
testes diferentes (Reflexos DT Int e Vontade DT Agi) na mesma descrição. O livro escreve essas DTs
sempre no mesmo formato fechado — "DT" seguido da sigla do atributo —, então uma substituição no ponto
de exibição alcança todos os casos de uma vez, inclusive os que vierem depois. A sigla continua
visível ("DT 18 — Vig") para o jogador saber de onde veio o número e conferir se mudou depois de um
Aumento de Atributo.

### Testes de regressão

Vinte e nove travas novas (as duas dos limiares saíram com a decisão acima), mirando a classe do erro:

- **Patente × maldição**: as 5 patentes; e o caso que prova que a regra não é redundante (escudo Cat 0
  amaldiçoado → Cat II cabe na vaga do Operador, mas o livro proíbe)
- **Preço**: o mapa elemento→atributo; cumulatividade (duas maldições do mesmo elemento = 4 SAN);
  elementos diferentes no mesmo item; escolha pendente e Medo sem preço
- **Resistências**: as duas fontes (elemental e mental), não-acúmulo da mesma maldição em dois itens,
  Proteção Elemental de elementos diferentes como fontes distintas, e maldição em item não requisitado
- **DT**: a fórmula, várias DTs no mesmo texto, DT numérica intocada, e o atributo lido COM maldições
- **Soqueira**: o +1, o repasse de modificações, a nota da fonte, e o catálogo aceitando as mods certas
- **Dados**: as cláusulas de Eloquência e Cai Dentro, a sigla de DT preservada nas features, e uma
  trava genérica — nenhum item IMPÕE teste de resistência sem dizer a DT (explosivos de fora, porque
  a DT deles vive no campo estruturado `resistance`)

---

# Sexta rodada (2026-12-07)

Esta rodada saiu da construção do criador novo do Ordem (redesenho Grimório, etapa C5, no branch
`grimorio`). Para montar cada etapa, quem a construiu leu o motor e anotou duas coisas: o que ele
aceita e o livro não deixa, e o que ele faz e o livro não diz. Nada disso foi corrigido durante a
etapa, porque regra entra pela `main`, com o dono. Cada item foi conferido no livro, onde o livro
trata dele.

A tela nova já evita parte destes casos: o seletor não oferece a opção, ou avisa. Mas quem decide o
que falta na ficha é o motor, e só ele confere a ficha importada, a antiga e a que chega de outro
aparelho.

**Páginas.** No extrato do Ordem, a página impressa é o número do marcador `===== PAGINA N =====`
menos 2. A linha depois do marcador traz o número impresso, e o índice do livro confirma: Armas na
54, Treinamento em Perícia na 26, Aprender Ritual na 114. As páginas desta rodada são as impressas.
As citações antigas que usam outro número estão na M29, e as duas desta auditoria (o F1 e a
capacidade de carga da primeira rodada, que diziam p. 55) foram corrigidas para a p. 53.

## Conferido e correto

| Área | Verificação | Situação |
|---|---|---|
| Rituais e Intelecto | A p. 15 diz que o Intelecto define "o número de rituais que você pode aprender", e a construção desconfiou de que o motor devia limitar todos os rituais por ele. A p. 119 diz como: o limite vale para os rituais do Aprender Ritual, e os rituais de classe do ocultista "não contam no limite" | ✅ é o que o motor faz (`paranormalPowerUtils.ts`), como a primeira rodada já tinha registrado |
| Perícia fixa da classe que repete a da origem | "Se receber uma perícia que já havia recebido pela origem, escolha outra" (p. 22) | ✅ cada perícia fixa da classe que a origem já deu vira uma escolha livre a mais (`getRequiredFreeSkillCount`), e as opções dos grupos e das livres não oferecem o que a ficha já tem. A escolha gravada que passa a repetir é a M8 |
| Círculos do ocultista | "2º círculo em NEX 25%, 3º círculo em NEX 55% e 4º círculo em NEX 85%" (p. 32) | ✅ `getMaxRitualCircle` |

## Problemas encontrados

### Números errados na ficha

#### M1 — Os aumentos de atributo acima do NEX entram nos números (P1)

**Livro (p. 26):** "Em NEX 20%, e novamente em NEX 50%, 80% e 95%, aumente um atributo a sua escolha
em +1."

**Hoje:** `getEffectiveAttributes` (`characterUtils.ts`) soma todo aumento gravado, e
`getSheetAttributes` e `getSkillDicePool` partem dele. A ficha cujo NEX baixou depois, ou a
importada, fica com o aumento de um NEX que ela não tem. A conta certa existe, mas é privada:
`getEffectiveAttributesAtNex` (`characterUtils.ts:174`). No criador novo, as etapas Atributos e
Classe já contam só os aumentos alcançados (`attributesAtNex.ts`, no site). A Revisão e os números
do motor contam todos.

#### M2 — O Intelecto aumentado não dá perícia (P1)

**Livro (p. 15):** "Caso seu Intelecto aumente, você aprende uma perícia adicional para cada ponto."
**(p. 39):** "Mais tarde, você poderá ganhar novas perícias com o poder Treinamento em Perícia ou
aumentando seu Intelecto (exceto aumentos temporários)."

**Hoje:** as perícias livres saem do Intelecto de base (`getRequiredFreeSkillCount`,
`characterUtils.ts:105`; a frase "de onde vem" de `creatorSteps.ts` também). O Aumento de Atributo
no Intelecto não dá a perícia. Os aumentos de item e de ritual continuam de fora, como o livro
manda: "este aumento não fornece perícias treinadas extras" (Sagacidade, p. 147) e "esse aumento não
fornece PE ou perícias treinadas" (Aprimorar Mente, p. 125).

#### M3 — Categoria acima de IV: o teto vem antes das reduções (P1)

**Livro (p. 53, "Categorias Acima de IV"):** "Algumas habilidades podem diminuir a categoria efetiva
de um item. Um personagem com essas habilidades pode criar um item de categoria acima de IV e
reduzir seu valor final para IV ou menos, para poder escolhê-lo."

**Hoje:** `getEffectiveCategory` (`equipmentUtils.ts:174`) põe o teto IV na soma da base com as
modificações e as maldições. Só depois `getDraftInstanceCategory` aplica as reduções (Mochila de
Utilidades, Arma Favorita, Ferramentas Favoritas). Isso dá dois erros. O item que soma V e tem uma
redução fica em III, quando o livro dá IV. E o item que soma V sem redução entra como IV, quando o
livro não deixa escolhê-lo.

#### M4 — Os poderes acima do NEX entram nas contas (P1)

**Hoje:** o poder escolhido acima do NEX da ficha (o NEX baixado depois) fica gravado, dormente. Mas
`getPowerParamSlots` (`characterUtils.ts`) lê todos os espaços, sem olhar o NEX. Por isso
`arePowerParamsComplete` cobra o parâmetro de um poder que a ficha não tem. E as perícias do
Treinamento em Perícia desse espaço entram nas treinadas e nos graus (`getPowerSkillPicks`,
`getSkillGrade`).

#### M5 — Lâmina Maldita: o −1 PE do Amaldiçoar Arma vale sempre (P1)

**Livro (p. 35):** "Você aprende o ritual Amaldiçoar Arma. Se já o conhece, seu custo é reduzido em
–1 PE."

**Hoje:** `getRitualCost` (`characterUtils.ts:575`) desconta 1 PE sempre que a ficha tem a Lâmina
Maldita. Pelo livro, o desconto é de quem já conhecia o ritual, e quem o aprende pela trilha paga o
custo do círculo. A lista da trilha tira o ritual que já está num espaço do ocultista, mas não diz
que ele virou desconto (M24). E o Amaldiçoar Arma se conhece uma vez por elemento (F32 do
`playtest-feedback.md`): falta decidir se o de outro elemento conta como "já o conhece" (M37).

#### M6 — O Mestre em Elemento nunca pode ser escolhido (P1)

**Livro (p. 34):** "Mestre em Elemento. Escolha um elemento. O custo para lançar rituais desse
elemento diminui em –1 PE. Pré-requisitos: Especialista em Elemento no elemento escolhido, NEX 45%."

**Hoje:** o pré-requisito "no elemento escolhido" (`sameElementParam`) compara o elemento do
Especialista com o `chosenElement` do contexto (`prereqUtils.ts:38`). No espaço de poder da classe,
o contexto não traz esse elemento, e a comparação dá sempre falso: o ocultista nunca recebe o Mestre
em Elemento pela classe. Só a Expansão de Conhecimento monta o contexto com ele
(`paranormalPowerUtils.ts`). Há ainda a ordem das escolhas: o elemento do Mestre é escolhido depois
do poder, e na hora da escolha não há elemento a comparar. O que fecha com o livro é a escolha pedir
o Especialista em algum elemento, e o elemento do Mestre ficar preso ao do Especialista.

#### M7 — O bônus de origem fica negativo com NEX fora da lista (P3, latente)

**Hoje:** `getOriginHpBonus` e `getOriginSanityBonus` (`characterUtils.ts:825-832`) multiplicam pelo
`getNexIndex`, que dá −1 com NEX fora da lista. O `deriveStats` se protege com `Math.max(0, …)`, e
estas duas não. Só alcança a ficha com NEX inválido.

### O motor aceita escolha que o livro não deixa (P2)

Nos casos abaixo, a ficha fica completa, sem pendência. No D&D, o caso igual vira pendência na
etapa dona da escolha, sem apagar nada em silêncio (CLAUDE.md, "Proficiência repetida").

| # | Livro | Hoje |
|---|---|---|
| **M8** Perícia escolhida que repete | "Se receber uma perícia que já havia recebido pela origem, escolha outra" (p. 22) | As opções já tiram a repetida. Mas a escolha gravada que passa a repetir (a origem trocada depois, a ficha importada) conta como escolhida e não vira pendência. A ficha fica com uma perícia a menos |
| **M9** Grau de Treinamento | "Escolha um número de perícias treinadas igual a 1 + Int. Seu grau de treinamento nessas perícias aumenta em um (de treinado para veterano ou de veterano para expert)" (p. 26; 5 + Int no especialista, 3 + Int no ocultista) | Só a quantidade é conferida. Passam a perícia destreinada, a repetida na mesma escolha e a que já é expert |
| **M10** Treinamento em Perícia | "A partir de NEX 35%, você pode escolher perícias nas quais já é treinado para se tornar veterano. A partir de NEX 70%, pode escolher perícias nas quais já é veterano para se tornar expert" (p. 26) | `getSkillGrade` (`characterUtils.ts:415`) sobe o grau da perícia já treinada sem olhar o NEX: o comentário fala em 35% e 70%, e o código não os confere. A validação só conta as duas perícias, e as opções não tiram a repetida. Qual NEX vale é a M34 |
| **M11** Perito | "Escolha duas perícias nas quais você é treinado (exceto Luta e Pontaria)" (p. 28) | Com as duas válidas marcadas, uma escolha inválida a mais fica gravada sem pendência (`creatorSteps.ts:257`) |
| **M12** Aumento de Atributo | "Você não pode aumentar um atributo além de 5 desta forma" (p. 26) | O aumento além de 5 se perde no teto de `getEffectiveAttributes`, sem pendência (`progressionPending`). E um id de atributo desconhecido conta como preenchido e passa pela sanitização |
| **M13** Versatilidade | "O primeiro poder de uma trilha de combatente que não a sua" (p. 26; o mesmo no especialista e no ocultista) | Só a tela avisa a trilha igual à principal |
| **M14** Círculo de cada ritual do ocultista | "Sempre que avança de NEX, aprende um ritual de qualquer círculo que possa lançar" (p. 32) | O motor não confere o círculo do ritual contra o NEX em que o espaço veio (`getRitualSlotNex`). A etapa nova só oferece os círculos certos e avisa, mas a ficha com um ritual de círculo alto num espaço antigo passa |
| **M15** Ritual que o livro não tem | — | Um id de ritual desconhecido conta como escolhido |
| **M16** Ritual repetido | Cada ritual se conhece uma vez, e o Amaldiçoar Arma uma vez por elemento (F32) | O espaço a mais do Graduado não confere a repetição (`getOccupiedRitualInstanceKeys`). Com dois Aprender Ritual, a repetição só é conferida contra a instância válida anterior |
| **M17** Ritual Predileto | "Escolha um ritual que você conhece" (p. 34) | `favoriteRitual` não é validado |
| **M18** Elemento do ritual | "Quando aprender este ritual, escolha um elemento entre Conhecimento, Energia, Morte e Sangue" (Amaldiçoar Arma, p. 124) | O elemento do Amaldiçoar Arma que a trilha dá é opcional no motor. E um elemento fora da lista do ritual não é recusado |
| **M19** Modificações | A Reforçada e a Discreta não combinam, e cada modificação vale para um tipo de item (Tabelas 3.7 e 3.9) | `getEffectiveModIds` tira da conta a que não combina e a que não vale para o item, sem pendência. Só a tela avisa |
| **M20** Proficiência sem classe | — | Sem classe, as checagens de proficiência dizem "sim" |
| **M21** Utensílio e arma Ritualística | O utensílio dá +2 numa perícia "(exceto Luta e Pontaria)" (p. 63). A arma Ritualística guarda um ritual conjurado com os PE dele (p. 145), um ritual que a ficha conhece | O motor não cobra a perícia do acessório nem o ritual guardado que a ficha deixou de conhecer |
| **M22** Kit de Perícia | — | Aceita a Função Adicional e o Aprimorado, que não fazem nada nele: o kit não tem a perícia que as duas mudam |

### O que o motor não modela (P2)

| # | Livro | Hoje |
|---|---|---|
| **M23** Alvo do ritual da Ritualística | "Você pode armazenar na arma um ritual que tenha como alvo um ser ou que afete uma área" (p. 145) | O alvo não é conferido: qualquer ritual cabe |
| **M24** Ritual da trilha que a ficha já conhece | "Se já o conhece, seu custo é reduzido em –1 PE" (Lâmina Maldita, p. 35) | `getTrilhaGrantedRituals` tira da lista, sem motivo, o ritual que já está num espaço do ocultista. A tela não tem como dizer que ele virou desconto |
| **M25** Ataque da Lâmina Maldita | "Quando conjura esse ritual, você pode usar Ocultismo, em vez de Luta ou Pontaria, para testes de ataque com a arma amaldiçoada" (p. 35) | O Ocultismo vale em qualquer arma e o tempo todo (`characterUtils.ts:555`) |
| **M26** Degraus das habilidades de classe | O Ataque Especial, o Perito, a Engenhosidade e os círculos do ocultista crescem com o NEX (Tabelas 1.3 a 1.5) | Os degraus estão só no texto da habilidade, sem dado estruturado. A ficha mostra a escada inteira, não o valor do NEX dela |
| **M27** Ferramentas Favoritas (Engenheiro) | O poder da origem escolhe um item | Não há efeito declarado em `origins.json`: o motor reconhece o poder pela origem (`getFavoriteEquipmentReduction`). Por isso a etapa Origem não tem como dizer onde se escolhe o item |

### Texto, páginas e dados

- **M28 — Sobra da ficha técnica em 13 descrições de ritual (P3).** As descrições de Canalizar o Medo,
  Compreensão Paranormal, Decadência, Desacelerar Impacto, Eco Espiral, Hemofagia, Invadir Mente,
  Luz, Mergulho Mental, Miasma Entrópico, Paradoxo, Vínculo de Sangue e Vomitar Pestes começam com um
  pedaço do bloco de estatísticas. Na Luz, o pedaço é o "(veja texto)" que o livro põe no campo
  Resistência ("Vontade anula (veja texto)", p. 135): o campo ficou sem ele.
- **M29 — Páginas citadas com outro número (P4).** Quase sempre é o número do marcador, a página
  impressa + 2:
  - a sobrecarga e a capacidade de carga, "p. 55", são da p. 53 (`equipmentUtils.ts`, quatro
    comentários e um teste);
  - as regras de armas, "p. 56", são da p. 54 (`attributeUtils.ts:32` e cinco comentários de
    `ordemWeaponUtils.ts`; o "p. 62" da proteção está certo);
  - a Afinidade Elemental e o pré-requisito de elemento, "p. 116", são da p. 114
    (`types/character.ts`, `types/prereq.ts`, três comentários de `paranormalPowerUtils.ts` e um
    teste);
  - a perícia que repete a da origem, "pág. 25", é da p. 22 (`characterUtils.ts:102`);
  - `docs/ordem-paranormal/regras-poderes-paranormais.md` cita 112, 116 e 120 onde o livro tem 110,
    114 e 118.
- **M30 — Comentário de `getRitualSlotNex` (P4).** Ele diz `NEX_STEPS[i-2]`, e o código usa `i-1`. O
  código está certo desde que o 0% entrou em `NEX_STEPS` (F29); só o comentário ficou para trás.
- **M31 — "poder(es)" (P4).** O motivo do pré-requisito de elemento diz "você tem 1 poder(es) de
  Morte antes deste" (`prereqUtils.ts:64`). Falta a concordância.
- **M32 — Intuição em dois atributos (P3).** A G11 decidiu Presença, e assim estão `skills.json` e
  `regras-atributos.md`. Mas `attributes.json` e `regras-pericias.md` (linha 41) põem a Intuição no
  Intelecto. E a linha de Presença de `regras-atributos.md` não tem Adestramento nem Artes.
- **M33 — `docs/ordem-paranormal/regras-classes.md`, linha 9 (P4).** Diz "PV inicial (NEX 5%)", e o
  motor segue o F29, que pôs os valores iniciais no NEX 0% (ver a M41).

## Para o dono decidir

- **M34 — Treinamento em Perícia: o NEX de quando?** O "a partir de NEX 35%" (e de 70%) vale no NEX
  em que o poder foi escolhido ou no NEX de agora? A leitura: na escolha, porque o texto fala de
  quando se escolhe o poder.
- **M35 — Grau de Treinamento: qual Intelecto?** O "1 + Int" usa o Intelecto de base, o do NEX em que
  o grau vem (35% ou 70%) ou o de agora? A leitura: o do NEX em que o grau vem, como as outras
  escolhas de progressão (`getEffectiveAttributesAtNex` existe para isso).
- **M36 — Amnésico combatente com Luta e Pontaria.** As perícias do Amnésico são duas à escolha do
  mestre. Se forem Luta e Pontaria, o grupo "Luta ou Pontaria" da classe fica sem opção. A leitura
  pela p. 22 ("escolha outra"): o grupo vira uma escolha livre.
- **M37 — Lâmina Maldita com o Amaldiçoar Arma de outro elemento.** O de outro elemento conta como
  "já o conhece" (o desconto), ou a trilha ensina o Amaldiçoar Arma de novo, num elemento novo (F32)?
- **M38 — Onde ficam as perícias do Treinamento em Perícia da Expansão de Conhecimento.** Hoje, na
  etapa Poderes paranormais (`creatorSteps.ts:470`). O dono pôs toda escolha de perícia na etapa
  Perícias: elas vão para lá?
- **M39 — Proteção Elemental e o Medo.** A maldição dá "resistência 10 contra um elemento". O
  criador antigo e o novo aceitam o Medo, e a lista mora no site (`unitChoiceViews.ts`), porque o
  motor não a tem. O Medo entra?
- **M40 — A linha da Ajuda do atributo 0.** Ela diz que a ficha mostra 0d20 e que o livro manda rolar
  2d20 e ficar com o pior. Depois do F8 (2026-08-02), que tirou o "2 pior" da coluna de dados, essa
  explicação existe só na Ajuda. Fica ou sai?
- **M41 — NEX 0% e o NEX 5%.** O F29 (2026-07-12, decisão do dono) deixou criar ficha no NEX 0%, com
  os valores iniciais da classe nele, e contou o 0→5% como um degrau. O livro diz outra coisa em
  três pontos. Fica tudo como está até o dono decidir:
  - "Um personagem iniciante começa com NEX 5%" (p. 23), e os PV, PE e SAN sobem "quando atinge um
    novo nível de exposição". Pelo livro, o agente de NEX 5% tem os valores iniciais da classe (o
    ocultista com Vigor 1, 13 PV). Com o F29, ele tem um degrau a mais (16 PV), e assim toda ficha
    de NEX 5% em diante.
  - O NEX 0% é uma regra opcional (p. 171-172), com a classe Mundano: 8 + Vigor PV, 1 + Presença
    PE, 8 SAN, 1 + Intelecto perícias e o Empenho. Ela tem ainda 3 pontos de atributo em vez de 4 e
    o equipamento sem patente: um item de categoria I e os de categoria 0. No NEX 5%, a classe
    escolhida soma o que a variante lista (o ocultista: +4 PV, +3 PE, +12 SAN e o Escolhido pelo
    Outro Lado). O F29 não cita essa regra.
  - Dentro do F29, os rituais do ocultista no 0%: o F29 diz "3 iniciais no 5%", e o motor dá os 3
    espaços no 0% (`getRitualSlotsCount(0)`).

## Fora da regra: o que a construção pediu ao código

Não é regra, mas sai da mesma leitura e fica anotado para não se perder.

**O que o motor deveria exportar.** Hoje a tela nova copia estas contas e estes textos:
`describeFreeCount`, `activeParamSlots`, a conta do teste de perícia (`skillModifier`, em
`sheetEffects.ts`), os textos dos problemas da Expansão de Conhecimento (`UNKNOWN_CLASS_POWER`,
`EXPANSION_OWN_CLASS`, `EXPANSION_REPEATED`), o `DAMAGE_TYPE_PT`, a lista de elementos das maldições
(M39), o `getKnownRituals`, a Defesa de uma proteção sozinha, a categoria sem teto com o aviso acima
de IV (M3), a frase da vaga estourada (o `patenteIssue`, privado), os números da carga (5 espaços
por ponto de Força, 2 com Força 0), as contas abertas da DT, dos PV, dos PE e da Defesa (a etapa
Rituais refaz a DT parcela a parcela, `describeRitualDt`) e os atributos de um NEX (M1). Já
exportados na construção: `GM_SKILL_COUNT` e `EXPERT_FORBIDDEN_SKILLS`.

**No site (branch `grimorio`, para a troca do criador).**
- O store do Ordem:
  - não tem setter para o Perito, os `powerParams`, os rituais (`setRitualChoice`,
    `setRitualElement`, `setBonusRitualChoice`, `setGrantedRitualElement`, `setFavoriteRitual`) nem
    para o equipamento (tudo passa pelo `updateDraft`);
  - o `setClass` pode deixar `classChoiceGroupPicks`, os `powerParams` e a personalização;
  - o `setOrigin` deixa `workToolWeapon` e `paranormalPowerChoices.origin`;
  - o `setVersatilityChoice` deixa `paranormalPowerChoices.versatility` (a etapa nova limpa por
    conta própria);
  - o `setAttributeIncreaseChoice` pode deixar um buraco no array.
- Restos no draft, de propósito ou inofensivos: o favorito e a Ferramenta de Trabalho apontando
  para o item sem unidade; a escolha da maldição tirada; a 2ª perícia da Função Adicional tirada; o
  kit do Instrumental tirado.
- O "—" da Revisão é cauteloso demais: uma pendência de equipamento que não mexe nos números apaga
  PV, PE e Defesa.
- O `removeUnit` e o `handleSelect` do criador antigo deixam o `weaponSkillChoices` e o elemento do
  ritual; saem com ele na troca.

---

## Correções da sexta rodada (2026-12-10)

O dono aprovou em 2026-12-10: corrigir da M1 à M33, e a Âncora Temporal, como esta auditoria
descreve, e respondeu às perguntas M34 a M41 (ver "Decisões do dono", abaixo). As correções estão no
branch `grimorio-ordem-regras`, que sai do `grimorio`, em commits separados: os do motor (números,
texto e dados, que servem também à `main`) e os do criador novo (as pendências de `creatorSteps.ts`
e as telas).

O princípio é o do D&D ("Proficiência repetida", no CLAUDE.md): a escolha que a regra invalida
nunca é apagada em silêncio. Ela fica guardada e marcada, sem efeito na ficha (a exceção é a
modificação de item, M19, que continua na conta até a troca), e a etapa dona dela fica pendente, com o
motivo em português e o "Resolver agora" levando até ela.

| Achado | O que mudou |
|---|---|
| **M1** | `getEffectiveAttributes` conta só os aumentos alcançados no NEX da ficha (p. 26), pela conta das escolhas de progressão (`getEffectiveAttributesAtNex`, agora exportada). O aumento acima do NEX fica guardado, sem somar |
| **M2** | As perícias livres da classe saem do Intelecto do NEX da ficha, com os aumentos alcançados (p. 15). Os aumentos de item e de ritual continuam de fora (Sagacidade, p. 147; Aprimorar Mente, p. 125). A frase "de onde vem" é do motor (`describeFreeSkillCount`), e a etapa Perícias deixa de copiá-la |
| **M3** | `getEffectiveCategory` soma sem teto, `getUncappedInstanceCategory` aplica as reduções sobre a soma, e `getDraftInstanceCategory` põe o teto IV nas vagas e na ficha. A unidade que passa de IV mesmo com as reduções (`getUnitsAboveCategoryCap`) trava a etapa Equipamento: "Tirar modificações ou maldições de Proteção Pesada: o item fica acima da categoria IV, e o livro só deixa escolher até a IV (p. 53)". O cartão mostra "Categoria V", com o aviso |
| **M4** | `getActiveClassPowerChoices` (os poderes do NEX da ficha) e `getActiveVersatility` (a Versatilidade que vale) alimentam as contas, os efeitos, as perícias do Treinamento em Perícia e o validador. O poder e a Versatilidade guardados acima do NEX dormem |
| **M5** | `getTrilhaRitualGrants` diz, para o ritual que a trilha ensina, se a ficha já o conhece por outra fonte: um espaço aberto do Ocultista, o Aprender Ritual ou um espaço bônus, em qualquer elemento (M37). Aí a trilha não o ensina de novo, e a Lâmina Maldita dá o −1 PE (`knownRitualCostReduction`, nos dados da trilha). Quem só o tem pela trilha paga o custo do círculo |
| **M6** | O Mestre em Elemento é oferecido a quem tem o Especialista em Elemento antes, em qualquer elemento. Os dois elementos só se comparam quando os dois existem (`getMismatchedPowerElements`): o Mestre noutro elemento fica guardado, e a etapa Trilha e poderes pede a troca. Na etapa, o elemento do Mestre fica preso ao do Especialista |
| **M7** | O Calejado, as Cicatrizes Psicológicas, a Casca Grossa e os poderes paranormais por degrau (Sangue de Ferro, Potencial Aprimorado) contam os degraus por `getNexStepsReached`, com o piso 0 do `deriveStats` |
| **M8** | `getInvalidClassSkillPicks` acha, nos grupos e nas livres da classe, a perícia que já vem da origem, da fixa da classe, de outro grupo ou de outra livre, a de fora do grupo e a desconhecida; `getInvalidOriginSkillPicks`, a do Amnésico marcada duas vezes e a desconhecida. A escolha fica, e a etapa pede a troca: "Trocar Luta na escolha Luta ou Pontaria da classe Combatente: já vem da origem Lutador" |
| **M9, M10** | O grau das perícias é uma linha do tempo (`getSkillGradeSteps`). O Grau de Treinamento sobe só perícia treinada, sem repetir na mesma escolha e sem passar de expert. O Treinamento em Perícia treina a destreinada, sobe a treinada a partir do NEX 35% e a veterana a partir do 70%, contados no NEX do espaço do poder (M34). A marcada que não sobe fica, sem mudar o grau, e pende: "Trocar Ciências no Treinamento em Perícia (NEX 15%): ela já é treinada, e o poder só a sobe para veterana a partir do NEX 35%" |
| **M11** | `getInvalidExpertPicks` (a desconhecida, Luta ou Pontaria, a não treinada, a repetida). O Perito só fecha com exatamente as duas perícias, válidas: a inválida a mais pende, e a ficha mostra a repetida uma vez só |
| **M12** | `getInvalidAttributeIncreases`: o +1 que passaria de 5 e o que não é atributo ficam guardados, sem somar, e a etapa Atributos pede a troca. Na importação, o aumento que não é texto vira vazio; o texto desconhecido fica, para a etapa pedir a troca |
| **M13** | `isVersatilityTrilhaValid`: a Versatilidade com a própria trilha reprova a etapa Trilha e poderes e deixa de somar a habilidade do NEX 10% de novo (a Casca Grossa dava o PV em dobro, o Saber Ampliado repetia os espaços) |
| **M14, M15** | `getRitualSlotMaxCircle`: os três espaços iniciais do Ocultista são de 1º círculo, e cada outro, do círculo do NEX em que veio (`getRitualSlotNex`). O ritual de círculo alto e o id que o livro não tem ficam guardados e pendem na etapa Rituais |
| **M16** | A repetição segue a ordem da etapa Rituais: os espaços do Ocultista, o Aprender Ritual e os espaços bônus. O espaço bônus que repete quem veio antes ganha `repeatedBy` e não ensina o ritual de novo; o Aprender Ritual confere contra todo Aprender Ritual anterior, válido ou não |
| **M17** | `getKnownRitualIds` (os rituais que a ficha conhece) e `getInvalidFavoriteRitual`: o Ritual Predileto que a ficha não conhece, ou que o livro não tem, fica guardado, sem efeito, e pende na etapa Rituais. O predileto vazio continua sem cobrança |
| **M18** | `getTrilhaRitualElementIssues`: o elemento do Amaldiçoar Arma da Lâmina Maldita é obrigatório, e o elemento fora da lista do ritual reprova, também nos espaços do Ocultista e nos bônus |
| **M19** | `getModificationIssues` (a modificação que o livro não tem, a que não vale para o tipo de item e o par que não combina, p. 62) e `getInvalidModifications` travam a etapa Equipamento. As modificações ficam aplicadas até a troca, e a folha Modificar abre mesmo sem nenhuma que valha para o item, para tirar. O "Hoje" desta auditoria dizia que `getEffectiveModIds` tirava essas da conta; não tirava: elas contavam na categoria e nos efeitos |
| **M20** | Sem classe, a ficha é proficiente só com as armas simples ("Todos os personagens sabem usar armas simples", p. 54) e com a arma da Ferramenta de Trabalho, que vem da origem. A arma tática, a pesada e as proteções vêm da classe ou de poder |
| **M21** | A perícia do acessório fora da lista (Luta, Pontaria, a desconhecida) fica sem o bônus e reprova (`isAccessorySkillAllowed`). O kit de uma perícia que não pede kit também ("Existe um kit de perícia para cada perícia que exige este item", p. 63): é uma extensão, que esta auditoria não listava. O ritual guardado na arma Ritualística que a ficha não conhece reprova (`getUnknownStoredRituals`); guardar um continua opcional |
| **M22** | O Aprimorado e a Função Adicional só valem nos acessórios que dão bônus em perícia, o utensílio e a vestimenta (alvo `accessory-skill-bonus`). No Kit de Perícia, a já aplicada pende como na M19 |
| **M24** | A etapa Rituais diz que o Amaldiçoar Arma já conhecido virou desconto: "Lâmina Maldita: você já conhece Amaldiçoar Arma (Ritual 1 do Ocultista), então o custo dele cai 1 PE, em vez de você o aprender de novo." |
| **M25** | A linha da arma fica, e o ataque por Ocultismo vira uma linha própria ("Machete com Amaldiçoar Arma"), com a condição: só enquanto a arma estiver amaldiçoada pelo ritual, e o dano do ritual soma ao da arma (`CURSED_BLADE_NOTE`). A Ajuda do cartão mostra as duas linhas |
| **M26** | Os degraus das Tabelas 1.3 a 1.5 (p. 25, 29 e 33) estão em `classes.json` (`classAbility.steps`), com as palavras das tabelas, e `getClassAbilitySteps` dá o do NEX. A ficha imprimível diz o degrau no fim da linha da habilidade ("no seu NEX: 3 PE, +10"; a Revisão do criador antigo, na `main`, também), e a etapa Classe põe os degraus nas linhas de progressão ("NEX 40%: Engenhosidade (veterano) e habilidade de trilha") |
| **M27** | O poder declara `favoriteEquipmentReduction: 1` em `origins.json`, e `getFavoriteEquipmentReduction` o lê de lá. A etapa Origem diz "Você escolhe o item de Ferramentas Favoritas na etapa Equipamento e patente." |
| **M28 e a Âncora Temporal** | As sobras da ficha técnica saem das 13 descrições, e a Luz volta a "Vontade anula (veja texto)". A Âncora Temporal perde o "DESCRIÇÃO DOS RITUAIS" colado no fim, as formas do ritual se escrevem "Verdadeiro (+N PE): ..." em seis rituais, e o Invadir Mente fica com "se escolher" e "todos os seres". `regras-rituais.md` acompanha |
| **M29** | As páginas citadas são as impressas: a sobrecarga na p. 53, as armas na 54, a Afinidade e o pré-requisito de elemento na 114, a perícia que repete a da origem na 22. `regras-poderes-paranormais.md` passa a 110, 114 e 118 |
| **M30** | O comentário de `getRitualSlotNex` diz `NEX_STEPS[i-1]` |
| **M31** | "você tem 1 poder de Morte", "você tem 2 poderes de Morte" (`countLabel`) |
| **M32** | `attributes.json` põe a Intuição na Presença. `regras-pericias.md` também, com a nota da contradição do livro, e `regras-atributos.md` ganha Adestramento e Artes na Presença |
| **M33** | `regras-classes.md` descreve o F29: os valores iniciais da classe no NEX 0%, o 0→5% como degrau, e o que o livro diz (M41) |

### O que não mudou

**M23 — o alvo do ritual da Ritualística.** O livro: "Você pode armazenar na arma um ritual que
tenha como alvo um ser ou que afete uma área [...] Quando acerta um ataque com a arma, você pode
descarregar o ritual armazenado como uma ação livre. O alvo do ritual, ou o centro da área dele, é o
ser atingido" (p. 145). Os campos de alvo dos rituais não deixam conferir sem decidir casos: 15
rituais têm alvo "você" (quem conjura é um ser, mas o ser atingido não é quem conjura), e outros têm
"veja texto", "varia", "1 ser ou objeto", "1 clone seu" ou uma emanação em volta de quem conjura. A
leitura: vale o ritual com alvo de um ou mais seres ("1 ser", "1 pessoa", "seres escolhidos") e o de
área com centro (esfera, nuvem, explosão, círculo); o de alvo "você", objeto, arma ou emanação não.
Fica como está, para o dono decidir: qualquer ritual conhecido cabe.

### Leituras desta correção

Pontos em que a correção ficou com uma leitura, para o dono conferir:

- **M5 e M37.** O "já o conhece" não olha a ordem: o Amaldiçoar Arma de outra fonte vira o desconto
  mesmo quando foi escolhido num NEX depois do 10%, o da Lâmina Maldita.
- **Os rituais de Medo do NEX 99%** (Canalizar o Medo, Medo Tangível, Conhecendo o Medo, Presença do
  Medo e Lâmina do Medo, um por trilha do ocultista). Quando a ficha já conhece o ritual por outra
  fonte, a habilidade da trilha não o ensina de novo, sem desconto e sem pendência. O livro só dá o
  desconto na Lâmina Maldita e não diz o que fazer nas outras.
- **M6.** O Especialista em Elemento sem elemento deixa livre o do Mestre, e a pendência é só a dele:
  a amarra espera os dois elementos.
- **M17.** O Ritual Predileto vazio continua sem cobrança, como no F24, embora o livro diga "Escolha
  um ritual que você conhece" (p. 34).
- **M22.** A Função Adicional diz "O acessório fornece +2 em uma perícia adicional à sua escolha"
  (p. 64), e dá para ler que ela daria ao kit um bônus que ele não tem. A correção seguiu esta
  auditoria: no kit, ela não vale.
- **M25.** O livro não diz se contam como "a arma amaldiçoada" o arremesso da arma amaldiçoada (a
  linha de arremesso continua só com Pontaria) e a arma de fogo, já que o ritual amaldiçoa "1 arma
  corpo a corpo ou pacote de munição" (a escolha do Ocultismo continua aceita nela). A escolha do
  Ocultismo que sobra sem a Lâmina Maldita fica sem efeito e não pende, como antes.
- **M35.** O Intelecto de agora conta os Aumentos de Atributo alcançados, e não o aumento de item e
  de ritual (a Sagacidade, p. 147, e o Aprimorar Mente, p. 125, dizem que o aumento deles não dá
  perícia).
- **M19.** A modificação que não vale para o item, ou o par que não combina, continua na categoria e
  nos efeitos até a troca, como antes; só a etapa Equipamento passou a pedir a troca. As outras
  escolhas guardadas desta rodada ficam sem efeito.

### Decisões do dono (2026-12-10)

- **M34 — o NEX do espaço.** O Treinamento em Perícia conta pelo NEX em que o poder foi escolhido: o
  do espaço do NEX 15% só treina a destreinada, mesmo numa ficha de NEX maior. Feito com a M10.
- **M35 — o Intelecto de agora.** O Grau de Treinamento usa o Intelecto do NEX da ficha, com todos os
  aumentos alcançados, nos graus do NEX 35% e do 70% (`getSkillGradeCount`, com a frase
  `describeSkillGradeCount`). Não é a leitura que esta auditoria recomendava, a do NEX em que o grau
  vem.
- **M36 — o grupo vira escolha livre.** O Amnésico combatente com Luta e Pontaria escolhe, no lugar
  do grupo "Luta ou Pontaria", qualquer perícia que ainda não tem (p. 22; `isOpenChoiceGroup`). Os
  grupos também deixam de oferecer a perícia escolhida noutro grupo.
- **M37 — qualquer elemento.** O Amaldiçoar Arma de qualquer elemento conta como "já o conhece", e a
  Lâmina Maldita dá o −1 PE. Feito com a M5.
- **M38 — para Perícias, mas não há o que mudar.** O dono decidiu que as perícias do Treinamento em
  Perícia ganho pela Expansão de Conhecimento vão à etapa Perícias. Nenhuma ficha válida chega a
  tê-las: o Treinamento em Perícia está nas listas de poderes das três classes (p. 26, 30 e 34; em
  `class-powers.json`, com as três em `classIds`), e a Expansão de Conhecimento ensina só "um poder
  de classe que não pertença à sua classe" (p. 114). O motor já recusa ("Expansão de Conhecimento só
  aprende poderes que NÃO pertençam à sua classe"), e a etapa Poderes paranormais pede a troca do
  poder. Sem mudança.
- **M39 — o Medo fica.** A Proteção Elemental continua aceitando o Medo. Sem mudança.
- **M40 — a linha fica na Ajuda.** A explicação do atributo 0 (a ficha mostra 0d20; o livro manda
  rolar 2d20 e ficar com o pior) continua só na Ajuda. Sem mudança.
- **M41 — o F29 fica, e o NEX 0% vai seguir o livro depois.**
  - Os valores iniciais da classe no NEX 0%, com o 0→5% como degrau de PV, PE e SAN, são regra da
    mesa, confirmada pelo dono: os números não mudam. O F29 de `playtest-feedback.md` e
    `regras-classes.md` (M33) dizem isso.
  - O NEX 0% vai seguir a regra opcional do livro (o Mundano, p. 171-172) mais adiante, não agora.
    Até lá, os 3 rituais do ocultista no NEX 0% ficam como estão.

### Testes de regressão

Setenta e um testes novos no motor e no criador novo, e 42 fichas novas no leque de fichas
(`ordemFixtures.ts`), em que o teste das etapas confere que a pendência vazia é a etapa completa:

- **Números**: o aumento acima do NEX fora da ficha; o Intelecto aumentado dando perícia e o de item
  não; o Grau de Treinamento pelo Intelecto de agora; o poder dormente sem efeito, sem parâmetro e
  sem perícia; a categoria V que volta a IV pela Mochila de Utilidades, e a mesma sem a Mochila,
  incompleta; o desconto da Lâmina Maldita só de quem já conhecia o ritual, em qualquer elemento; o
  NEX fora da lista sem bônus negativo
- **Escolha guardada que pende**: a perícia que repete outra fonte, o grupo aberto do Amnésico, os
  graus que não sobem (destreinada, repetida, já expert, cedo demais para o NEX do espaço), o Perito
  inválido com as duas válidas, o aumento além de 5 e o desconhecido, a Versatilidade com a própria
  trilha, o ritual do Ocultista acima do círculo do espaço ou fora do livro, o ritual repetido no
  espaço bônus e no segundo Aprender Ritual, o elemento do ritual, o Ritual Predileto, a
  modificação que não vale ou não combina, a perícia do acessório e do kit, o ritual guardado na
  arma e o Mestre noutro elemento. Cada um com a frase da pendência e o alvo do "Resolver agora"
- **Ficha**: a linha "com Amaldiçoar Arma" ao lado da linha da arma; o degrau da habilidade de classe
  conferido com `getExpertDie` e `getMaxRitualCircle`; a nota das Ferramentas Favoritas; o
  "Atributo-base de" de cada atributo conferido com `skills.json`; a fórmula de `getRitualSlotNex`
- **Dados**: cada sobra da ficha técnica, a Âncora Temporal, as formas "Verdadeiro (+N PE)" e a
  grafia do Invadir Mente, presos em teste (rodar `scripts/extract-rituais-ordem.mjs` de novo traria
  os pedaços de volta)
