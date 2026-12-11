# Classes — Ordem Paranormal v10.1

Fonte: Capítulo 1 (Criação de Personagem), Tabelas 1.3/1.4/1.5, livro básico pt-BR. Texto completo conferido linha a linha em `docs/_book-extracts/ordem-paranormal.txt` (linhas ~1214–2219).

3 classes fixas: **Combatente**, **Especialista**, **Ocultista**. Cada uma com 5 trilhas e uma lista própria de "Poderes de [Classe]" — digitalizadas por completo abaixo.

## Dados iniciais — comparativo

| Classe | PV inicial (NEX 0%)¹ | PV por NEX seguinte | PE inicial | PE por NEX seguinte | SAN inicial | SAN por NEX seguinte | Perícias treinadas | Proficiências | Grau de Treinamento (NEX 35/70%) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Combatente | 20 + Vigor | +4 + Vigor | 2 + Presença | +2 + Presença | 12 | +3 | Luta OU Pontaria; Fortitude OU Reflexos; + (1 + Intelecto) à escolha | Armas simples, táticas; proteções leves | 1 + Intelecto perícias sobem de grau |
| Especialista | 16 + Vigor | +3 + Vigor | 3 + Presença | +3 + Presença | 16 | +4 | (7 + Intelecto) à escolha | Armas simples; proteções leves | 5 + Intelecto perícias sobem de grau |
| Ocultista | 12 + Vigor | +2 + Vigor | 4 + Presença | +4 + Presença | 20 | +5 | Ocultismo, Vontade; + (3 + Intelecto) à escolha | Armas simples | 3 + Intelecto perícias sobem de grau |

¹ **Regra da mesa (F29 de `docs/playtest-feedback.md`, 2026-07-12; confirmada pelo dono em
2026-12-10).** Os valores iniciais de PV, PE e SAN valem no NEX 0%, e cada novo NEX, **inclusive o
0→5%**, soma o ganho por NEX: o ocultista de NEX 5% com Vigor 1 tem 12 + 1 = 13 PV no 0% e 13 + 2 + 1
= 16 PV no 5%. O livro é outro: "Um personagem iniciante começa com NEX 5%" (p. 23), com os valores
iniciais nele (o mesmo ocultista teria 13 PV), e os PV, PE e SAN sobem "quando atinge um novo nível
de exposição". O NEX 0% do livro é uma regra opcional, com a classe Mundano (p. 171-172), que o app
vai seguir mais adiante; até lá, vale o F29 (M41 de `docs/ordem-auditoria-regras.md`).

Padrão notável, não intuitivo à primeira vista mas consistente com o resto do livro: o Ocultista tem o **maior** pool de Sanidade inicial e por NEX, não o menor — porque sua habilidade de classe e seus rituais interagem mais diretamente com o Outro Lado. O Combatente, mais "blindado" da exposição direta, tem o menor. **A fórmula de Grau de Treinamento também varia por classe** (1+Int / 5+Int / 3+Int) — não é um número fixo compartilhado como eu tinha registrado numa primeira leitura.

---

## Combatente

Linha de frente, especialista em combate com todo tipo de arma.

**Habilidade de classe — Ataque Especial.** Ao fazer um ataque, gasta 2 PE para +5 no teste de ataque OU na rolagem de dano. O custo/bônus escala com NEX: 2PE/+5 em NEX5%, 3PE/+10 em NEX25%, 4PE/+15 em NEX55%, 5PE/+20 em NEX85%.

**Habilidade de Trilha:** escolhida em NEX 10%, novo poder de trilha em NEX 40/65/99%.

**Poder de Combatente:** 1º em NEX 15%, depois NEX 30% e a cada 15 pontos de NEX (45, 60, 75, 90).

**Aumento de Atributo:** NEX 20/50/80/95% (+1 num atributo, teto 5 por esta via).

**Grau de Treinamento:** NEX 35/70% — escolhe **1 + Intelecto** perícias treinadas pra subir de grau (treinado→veterano ou veterano→expert).

**Versatilidade** (NEX 50%): poder de combatente OU 1º poder de uma trilha de combatente diferente da sua.

### Tabela 1.3 — progressão do Combatente

| NEX | Habilidades |
| --- | --- |
| 5% | Ataque especial (2 PE, +5) |
| 10% | Habilidade de trilha |
| 15% | Poder de combatente |
| 20% | Aumento de atributo |
| 25% | Ataque especial (3 PE, +10) |
| 30% | Poder de combatente |
| 35% | Grau de treinamento |
| 40% | Habilidade de trilha |
| 45% | Poder de combatente |
| 50% | Aumento de atributo, versatilidade |
| 55% | Ataque especial (4 PE, +15) |
| 60% | Poder de combatente |
| 65% | Habilidade de trilha |
| 70% | Grau de treinamento |
| 75% | Poder de combatente |
| 80% | Aumento de atributo |
| 85% | Ataque especial (5 PE, +20) |
| 90% | Poder de combatente |
| 95% | Aumento de atributo |
| 99% | Habilidade de trilha |

### Poderes de Combatente (19)

- **Armamento Pesado.** Você recebe proficiência com armas pesadas. Pré-requisito: For 2.
- **Artista Marcial.** Seus ataques desarmados causam 1d6 pontos de dano, podem causar dano letal e contam como armas ágeis. Em NEX 35%, o dano aumenta para 1d8 e, em NEX 70%, para 1d10.
- **Ataque de Oportunidade.** Sempre que um ser sair voluntariamente de um espaço adjacente ao seu, você pode gastar uma reação e 1 PE para fazer um ataque corpo a corpo contra ele.
- **Combater com Duas Armas.** Se estiver usando duas armas (e pelo menos uma for leve) e fizer a ação agredir, você pode fazer dois ataques, um com cada arma. Se fizer isso, sofre −O em todos os testes de ataque até o seu próximo turno. Pré-requisitos: Agi 3, treinado em Luta ou Pontaria.
- **Combate Defensivo.** Quando usa a ação agredir, você pode combater defensivamente. Se fizer isso, até seu próximo turno, sofre −O em todos os testes de ataque, mas recebe +5 na Defesa. Pré-requisito: Int 2.
- **Golpe Demolidor.** Quando usa a manobra quebrar ou ataca um objeto, você pode gastar 1 PE para causar dois dados de dano extra do mesmo tipo de sua arma. Pré-requisitos: For +2, treinado em Luta.
- **Golpe Pesado.** O dano de suas armas corpo a corpo aumenta em mais um dado do mesmo tipo.
- **Incansável.** Uma vez por cena, você pode gastar 2 PE para fazer uma ação de investigação adicional, mas deve usar Força ou Agilidade como atributo-base do teste.
- **Presteza Atlética.** Quando faz um teste de facilitar a investigação, você pode gastar 1 PE para usar Força ou Agilidade no lugar do atributo-base da perícia. Se passar no teste, o próximo aliado que usar seu bônus também recebe +O no teste.
- **Proteção Pesada.** Você recebe proficiência com Proteções Pesadas. Pré-requisito: NEX 30%.
- **Reflexos Defensivos.** Você recebe +5 em Defesa e em testes de resistência contra inimigos em alcance curto. Pré-requisito: Agi 2.
- **Saque Rápido.** Você pode sacar ou guardar itens como uma ação livre (em vez de ação de movimento). Além disso, a ação que você gasta para recarregar uma arma de disparo diminui em uma categoria. Pré-requisito: treinado em Iniciativa.
- **Segurar o Gatilho.** Sempre que acerta um ataque com uma arma de fogo, pode fazer outro ataque com a mesma arma contra o mesmo alvo, pagando 2 PE por cada ataque já realizado no turno (2 PE o 1º extra, +4 PE o 2º, e assim por diante), até errar um ataque ou atingir o limite de PE por rodada. Pré-requisito: NEX 60%.
- **Sentido Tático.** Você pode gastar uma ação de movimento e 2 PE para analisar o ambiente. Se fizer isso, recebe +5 em Defesa e em testes de resistência até o final da cena. Pré-requisitos: treinado em Percepção e Tática.
- **Tanque de Guerra.** Se estiver usando uma proteção pesada, a Defesa e a resistência a dano que ela fornece aumentam em +2. Pré-requisito: Proteção Pesada.
- **Tiro Certeiro.** Se estiver usando uma arma de disparo, você soma sua Agilidade nas rolagens de dano e ignora a penalidade contra alvos envolvidos em combate corpo a corpo. Pré-requisito: treinado em Pontaria.
- **Tiro de Cobertura.** Você pode gastar uma ação padrão e 1 PE para disparar uma arma de fogo na direção de um personagem no alcance da arma apenas para forçá-lo a se proteger. Teste de Pontaria contra a Vontade do alvo; se vencer, até o início do seu próximo turno o alvo não pode sair do lugar onde está e sofre −5 em testes de ataque. Efeito de medo.
- **Transcender.** Escolha um poder paranormal. Você recebe o poder escolhido, mas não ganha Sanidade neste aumento de NEX. Pode escolher este poder várias vezes.
- **Treinamento em Perícia.** Escolha duas perícias. Você se torna treinado nessas perícias. A partir de NEX 35%, pode escolher perícias nas quais já é treinado para virar veterano. A partir de NEX 70%, pode escolher perícias nas quais já é veterano para virar expert. Pode escolher este poder várias vezes.

### Trilhas de Combatente

**Aniquilador** — treinado para abater alvos com eficiência e velocidade.
- NEX 10% - **A Favorita.** Escolha uma arma para ser sua favorita. A categoria da arma escolhida é reduzida em I.
- NEX 40% - **Técnica Secreta.** A categoria da arma favorita passa a ser reduzida em II. Ao atacar com ela, pode gastar 2 PE para: Amplo (atinge um alvo adicional adjacente ao original) ou Destruidor (+1 no multiplicador de crítico da arma). +2 PE por efeito adicional.
- NEX 65% - **Técnica Sublime.** Categoria reduzida em III; ganha Letal (+2 na margem de ameaça, pode escolher 2x pra +5) e Perfurante (ignora até 5 de resistência a dano do alvo) na lista de efeitos.
- NEX 99% - **Máquina de Matar.** Categoria reduzida em IV, +2 na margem de ameaça e dano aumenta em um passo.

**Comandante de Campo** — coordena e auxilia aliados em combate.
- NEX 10% - **Inspirar Confiança.** Reação + 2 PE: um aliado em alcance curto rola novamente um teste recém realizado.
- NEX 40% - **Estrategista.** Ação padrão + 1 PE por aliado (limitado pelo Intelecto): aliados direcionados ganham uma ação de movimento adicional no próximo turno.
- NEX 65% - **Brecha na Guarda.** Reação + 2 PE quando um aliado causa dano em alcance curto: você ou outro aliado em alcance curto faz um ataque adicional no mesmo inimigo. Alcance de Inspirar Confiança/Estrategista sobe pra médio.
- NEX 99% - **Oficial Comandante.** Ação padrão + 5 PE: cada aliado visível em alcance médio recebe uma ação padrão adicional no próximo turno.

**Guerreiro** — corpo transformado em arma, golpes corpo a corpo poderosos.
- NEX 10% - **Técnica Letal.** +2 na margem de ameaça com ataques corpo a corpo.
- NEX 40% - **Revidar.** Reação + 2 PE ao bloquear um ataque: ataque corpo a corpo no atacante.
- NEX 65% - **Força Opressora.** Ao acertar corpo a corpo, 1 PE pra manobra derrubar/empurrar como ação livre (empurrar: +5 por 10 de dano causado; derrubar vencido: 1 PE pra ataque adicional no alvo caído).
- NEX 99% - **Potência Máxima.** Ao usar Ataque Especial com armas corpo a corpo, todos os bônus numéricos são dobrados.

**Operações Especiais** — ações calculadas e otimizadas.
- NEX 10% - **Iniciativa Aprimorada.** +5 em Iniciativa; ação de movimento adicional na 1ª rodada.
- NEX 40% - **Ataque Extra.** 1x/rodada, 2 PE: ataque adicional.
- NEX 65% - **Surto de Adrenalina.** 1x/rodada, 5 PE: ação padrão ou de movimento adicional.
- NEX 99% - **Sempre Alerta.** Ação padrão adicional no início de cada cena de combate.

**Tropa de Choque** — corpo treinado pra resistir a traumas físicos.
- NEX 10% - **Casca Grossa.** +1 PV para cada 5% de NEX; ao bloquear, soma Vigor na resistência a dano recebida.
- NEX 40% - **Cai Dentro.** Reação + 1 PE: oponente em alcance curto atacando um aliado deve atacar você em vez dele (teste de Vontade DT Vig pra resistir).
- NEX 65% - **Duro de Matar.** Reação + 2 PE ao sofrer dano não paranormal: reduz à metade (paranormal também a partir de NEX 85%).
- NEX 99% - **Inquebrável.** Machucado: +10 Defesa e resistência a dano 5. Morrendo: não fica indefeso, ainda age (segue regras de morte normalmente).

---

## Especialista

Conhecimento, esperteza e versatilidade — resolve problemas diversos.

**Habilidades de classe:**
- **Eclético.** Em teste de qualquer perícia, gasta 2 PE para receber os benefícios de ser treinado nela.
- **Perito.** Escolhe 2 perícias treinadas (exceto Luta/Pontaria); gasta PE por +1dX no teste — escala com NEX: 2PE/+1d6 em NEX5%, 3PE/+1d8 em NEX25%, 4PE/+1d10 em NEX55%, 5PE/+1d12 em NEX85%.
- **Engenhosidade.** Em NEX 40%, ao usar Eclético, pode gastar 2 PE adicionais pros benefícios de veterano na perícia. Em NEX 75%, 4 PE adicionais pros benefícios de expert.

**Habilidade de Trilha:** NEX 10%, novo poder em NEX 40/65/99%.

**Poder de Especialista:** 1º em NEX 15%, depois NEX 30% e a cada 15 pontos de NEX.

**Aumento de Atributo:** mesmo padrão das outras classes (NEX 20/50/80/95%).

**Grau de Treinamento:** NEX 35/70% — escolhe **5 + Intelecto** perícias treinadas pra subir de grau.

**Versatilidade** (NEX 50%): poder de especialista OU 1º poder de uma trilha de especialista diferente da sua.

### Tabela 1.4 — progressão do Especialista

| NEX | Habilidades |
| --- | --- |
| 5% | Eclético, perito (2 PE, +1d6) |
| 10% | Habilidade de trilha |
| 15% | Poder de especialista |
| 20% | Aumento de atributo |
| 25% | Perito (3 PE, +1d8) |
| 30% | Poder de especialista |
| 35% | Grau de treinamento |
| 40% | Engenhosidade (veterano), habilidade de trilha |
| 45% | Poder de especialista |
| 50% | Aumento de atributo, versatilidade |
| 55% | Perito (4 PE, +1d10) |
| 60% | Poder de especialista |
| 65% | Habilidade de trilha |
| 70% | Grau de treinamento |
| 75% | Engenhosidade (expert), poder de especialista |
| 80% | Aumento de atributo |
| 85% | Perito (5 PE, +1d12) |
| 90% | Poder de especialista |
| 95% | Aumento de atributo |
| 99% | Habilidade de trilha |

### Poderes de Especialista (15)

- **Artista Marcial.** Ataques desarmados causam 1d6 (letal, conta como arma ágil); 1d8 em NEX 35%, 1d10 em NEX 70%.
- **Balística Avançada.** Proficiência com armas táticas de fogo, +2 em rolagens de dano com elas.
- **Conhecimento Aplicado.** Teste de perícia (exceto Luta/Pontaria): 2 PE pra usar Intelecto no lugar do atributo-base. Pré-requisito: Int 2.
- **Hacker.** +5 em Tecnologia pra invadir sistemas; tempo de hackear cai pra uma ação completa. Pré-requisito: treinado em Tecnologia.
- **Mãos Rápidas.** Teste de Crime: 1 PE pra fazê-lo como ação livre. Pré-requisitos: Agi 3, treinado em Crime.
- **Mochila de Utilidades.** Um item à escolha (exceto armas) conta uma categoria abaixo e ocupa 1 espaço a menos.
- **Movimento Tático.** 1 PE pra ignorar penalidade de deslocamento por terreno difícil/escalar até o fim do turno. Pré-requisito: treinado em Atletismo.
- **Na Trilha Certa.** Sucesso em teste pra procurar pistas: 1 PE pra +O no próximo teste (cumulativo).
- **Nerd.** 1x/cena, 2 PE: teste de Atualidades (DT 20); se passar, recebe uma informação útil pra cena.
- **Ninja Urbano.** Proficiência com armas táticas corpo a corpo, +2 em rolagens de dano com elas.
- **Pensamento Ágil.** 1x/rodada em cena de investigação, 2 PE: ação de procurar pistas adicional.
- **Perito em Explosivos.** Soma Intelecto na DT pra resistir aos seus explosivos; exclui dos efeitos um nº de alvos igual ao Intelecto.
- **Primeira Impressão.** +OO no primeiro teste de Diplomacia/Enganação/Intimidação/Intuição numa cena.
- **Transcender.** Escolhe um poder paranormal, sem ganhar Sanidade neste NEX. Repetível.
- **Treinamento em Perícia.** Igual à versão do Combatente (2 perícias treinadas; sobe grau a partir de NEX 35/70%). Repetível.

### Trilhas de Especialista

**Atirador de Elite** — neutraliza ameaças de longe.
- NEX 10% - **Mira de Elite.** Proficiência com armas de fogo de balas longas; soma Intelecto nas rolagens de dano com elas.
- NEX 40% - **Disparo Letal.** Ação mirar + 1 PE: +2 na margem de ameaça do próximo ataque até o fim do próximo turno.
- NEX 65% - **Disparo Impactante.** Arma de fogo calibre grosso + 2 PE: manobras derrubar/desarmar/empurrar/quebrar à distância.
- NEX 99% - **Atirar para Matar.** Crítico com arma de fogo causa dano máximo, sem rolar dados.

**Infiltrador** — neutraliza alvos desprevenidos sem alarde. Necessita ser treinado em... (nenhum pré-requisito de perícia — ver Médico de Campo abaixo pro exemplo real de trilha com requisito).
- NEX 10% - **Ataque Furtivo.** 1x/rodada, 1 PE: alvo desprevenido/flanqueado sofre +1d6 de dano extra (corpo a corpo ou alcance curto). +2d6 em NEX 40%, +3d6 em NEX 65%, +4d6 em NEX 99%.
- NEX 40% - **Gatuno.** +5 em Atletismo e Crime; desloca-se normalmente ao se esconder, sem penalidade.
- NEX 65% - **Assassinar.** Ação de movimento + 3 PE: analisa um alvo em alcance curto — próximo Ataque Furtivo nele tem dados extras dobrados; se causar dano, alvo fica inconsciente ou morrendo à escolha (Fortitude DT Agi evita).
- NEX 99% - **Sombra Fugaz.** Teste de Furtividade após atacar/agir chamativamente: 3 PE pra não sofrer a penalidade de −15.

**Médico de Campo** — primeiros socorros e tratamento de emergência. **Requisito: treinado em Medicina.**
- NEX 10% - **Paramédico.** Ação padrão + 2 PE: cura 2d10 PV de aliado adjacente (+1d10 em NEX 40/65/99%, +1 PE por dado adicional).
- NEX 40% - **Equipe de Trauma.** Ação padrão + 2 PE: remove uma condição negativa (exceto morrendo) de aliado adjacente.
- NEX 65% - **Resgate.** 1x/rodada: aproxima-se de aliado machucado/morrendo em alcance curto como ação livre; ao curar/remover condição, ambos ganham +5 Defesa até o próximo turno; carregar um personagem ocupa metade dos espaços.
- NEX 99% - **Reanimação.** 1x/cena, ação completa + 10 PE: traz de volta à vida alguém que morreu na mesma cena (exceto dano massivo).

**Negociador** — diplomata habilidoso, influencia por lábia ou intimidação.
- NEX 10% - **Eloquência.** Ação completa + 1 PE por alvo em alcance curto: teste de Diplomacia/Enganação/Intimidação contra Vontade — vencendo, alvos ficam fascinados enquanto se concentrar.
- NEX 40% - **Discurso Motivador.** Ação padrão + 4 PE: você e aliados em alcance curto ganham +O em testes de perícia até o fim da cena (8 PE por +OO a partir de NEX 65%).
- NEX 65% - **Eu Conheço um Cara.** 1x/missão: ativa rede de contatos pra um favor (trocar equipamento, local de descanso, resgate — critério do mestre).
- NEX 99% - **Truque de Mestre.** 5 PE: simula o efeito de qualquer habilidade que viu um aliado usar na cena (ignora pré-requisitos, paga custos normalmente).

**Técnico** — manutenção, reparo e improvisação de equipamento.
- NEX 10% - **Inventário Otimizado.** Soma Intelecto à Força pro cálculo de espaços de inventário.
- NEX 40% - **Remendão.** Ação completa + 1 PE: remove condição quebrado de equipamento adjacente até o fim da cena; equipamento de investigação tem categoria reduzida em I pra você.
- NEX 65% - **Improvisar.** Ação completa + 2 PE (+2 PE por categoria do item): cria versão funcional temporária de um equipamento de investigação (inútil ao fim da cena).
- NEX 99% - **Preparado para Tudo.** Ação de movimento + 3 PE por categoria: "lembra" de ter um item qualquer (exceto armas) no fundo da bolsa.

---

## Ocultista

Estudioso do paranormal, domina rituais.

**Habilidade de classe — Escolhido pelo Outro Lado.** Começa com 3 rituais de 1º círculo conhecidos; a cada NEX ganho, aprende mais um ritual de qualquer círculo que possa lançar (não conta no limite de rituais conhecidos). Libera círculos de ritual: 1º em NEX 5%, 2º em NEX 25%, 3º em NEX 55%, 4º em NEX 85%.

**Habilidade de Trilha:** NEX 10%, novo poder em NEX 40/65/99%.

**Poder de Ocultista:** 1º em NEX 15%, depois NEX 30% e a cada 15 pontos de NEX.

**Aumento de Atributo:** mesmo padrão das outras classes (NEX 20/50/80/95%).

**Grau de Treinamento:** NEX 35/70% — escolhe **3 + Intelecto** perícias treinadas pra subir de grau.

**Versatilidade** (NEX 50%): poder de ocultista OU 1º poder de uma trilha de ocultista diferente da sua.

### Tabela 1.5 — progressão do Ocultista

| NEX | Habilidades |
| --- | --- |
| 5% | Escolhido pelo Outro Lado (1º círculo) |
| 10% | Habilidade de trilha |
| 15% | Poder de ocultista |
| 20% | Aumento de atributo |
| 25% | Escolhido pelo Outro Lado (2º círculo) |
| 30% | Poder de ocultista |
| 35% | Grau de treinamento |
| 40% | Habilidade de trilha |
| 45% | Poder de ocultista |
| 50% | Aumento de atributo, versatilidade |
| 55% | Escolhido pelo Outro Lado (3º círculo) |
| 60% | Poder de ocultista |
| 65% | Habilidade de trilha |
| 70% | Grau de treinamento |
| 75% | Poder de ocultista |
| 80% | Aumento de atributo |
| 85% | Escolhido pelo Outro Lado (4º círculo) |
| 90% | Poder de ocultista |
| 95% | Aumento de atributo |
| 99% | Habilidade de trilha |

### Poderes de Ocultista (16)

- **Camuflar Ocultismo.** Ação livre: esconde símbolos/sigilos desenhados/gravados (visíveis só pra você). Ao lançar ritual, +2 PE pra lançá-lo sem componentes nem gesticular (só concentração) — outros só percebem com teste de Ocultismo DT 25.
- **Criar Selo.** Fabrica selos amaldiçoados: escolhe um ritual conhecido, gasta 1h + PE igual ao custo do ritual, teste de Ocultismo (DT 15 + PE gastos). Máx. de selos simultâneos = Presença.
- **Envolto em Mistério.** +5 em Enganação/Intimidação contra pessoas não treinadas em Ocultismo (critério do mestre pro que é possível).
- **Especialista em Elemento.** Escolhe um elemento; DT pra resistir aos seus rituais desse elemento +2.
- **Ferramentas Paranormais.** Ativa equipamentos paranormais sem pagar o custo em PE.
- **Fluxo de Poder.** Mantém 2 efeitos sustentados de rituais simultaneamente com uma ação livre (paga cada custo separadamente). Pré-requisito: NEX 60%.
- **Guiado pelo Paranormal.** 1x/cena, 2 PE: ação de investigação adicional.
- **Identificação Paranormal.** +10 em Ocultismo pra identificar criaturas/objetos/rituais.
- **Improvisar Componentes.** 1x/cena, ação completa: teste de Investigação (DT 15) — se passar, encontra componentes ritualísticos de um elemento à escolha (critério do mestre).
- **Intuição Paranormal.** Na ação facilitar investigação, soma Intelecto OU Presença (à escolha).
- **Mestre em Elemento.** Escolhe um elemento; custo de rituais desse elemento −1 PE. Pré-requisitos: Especialista em Elemento no mesmo elemento, NEX 45%.
- **Ritual Potente.** Soma Intelecto nas rolagens de dano/cura dos rituais. Pré-requisito: Int 2.
- **Ritual Predileto.** Escolhe um ritual conhecido; −1 PE no custo (acumula com outras reduções).
- **Tatuagem Ritualística.** −1 PE em rituais de alcance pessoal que têm você como alvo.
- **Transcender.** Igual à versão do Combatente/Especialista. Repetível.
- **Treinamento em Perícia.** Igual à versão das outras classes. Repetível.

### Trilhas de Ocultista

**Conduíte** — domina os fundamentos da conjuração, amplia alcance/velocidade dos rituais.
- NEX 10% - **Ampliar Ritual.** +2 PE ao lançar: aumenta alcance em um passo OU dobra a área de efeito.
- NEX 40% - **Acelerar Ritual.** 1x/rodada: +4 PE pra conjurar um ritual como ação livre.
- NEX 65% - **Anular Ritual.** Ao ser alvo de um ritual: PE igual ao custo pago pelo conjurador + teste oposto de Ocultismo — vencendo, anula o ritual.
- NEX 99% - **Canalizar o Medo.** Aprende o ritual Canalizar o Medo.

**Flagelador** — transforma dor em poder para os rituais.
- NEX 10% - **Poder do Flagelo.** Ao conjurar, pode pagar o custo em PE com PV próprios (2 PV por PE); só recupera com descanso.
- NEX 40% - **Abraçar a Dor.** Reação + 2 PE ao sofrer dano não paranormal: reduz à metade.
- NEX 65% - **Absorver Agonia.** Ao reduzir inimigo(s) a 0 PV com ritual: PE temporários igual ao círculo do ritual usado.
- NEX 99% - **Medo Tangível.** Aprende o ritual Medo Tangível.

**Graduado** — conjurador versátil, conhece mais rituais que os outros.
- NEX 10% - **Saber Ampliado.** Aprende um ritual de 1º círculo extra; a cada novo círculo liberado, aprende mais um ritual daquele círculo (não conta no limite).
- NEX 40% - **Grimório Ritualístico.** Cria um grimório: aprende rituais de 1º/2º círculo em quantidade igual ao Intelecto (não contam no limite); precisa de ação completa pra "relembrar" um ritual do grimório antes de conjurá-lo; ocupa 1 espaço.
- NEX 65% - **Rituais Eficientes.** DT pra resistir a todos os seus rituais +5.
- NEX 99% - **Conhecendo o Medo.** Aprende o ritual Conhecendo o Medo.

**Intuitivo** — mente preparada para resistir aos efeitos do Outro Lado.
- NEX 10% - **Mente Sã.** +5 em testes de resistência contra efeitos paranormais.
- NEX 40% - **Presença Poderosa.** Soma Presença ao limite de PE por turno, só pra conjurar rituais.
- NEX 65% - **Inabalável.** Resistência a dano mental e paranormal 10; teste de Vontade pra reduzir dano à metade vira "sem dano algum" se passar.
- NEX 99% - **Presença do Medo.** Aprende o ritual Presença do Medo.

**Lâmina Paranormal** — mescla conjuração com combate corpo a corpo ou à distância.
- NEX 10% - **Lâmina Maldita.** Aprende o ritual Amaldiçoar Arma (−1 PE se já conhecido); ao conjurá-lo, pode usar Ocultismo em vez de Luta/Pontaria pra testes de ataque com a arma amaldiçoada.
- NEX 40% - **Gladiador Paranormal.** Acerto corpo a corpo: +2 PE temporários (máx. por cena = limite de PE); somem no fim da cena.
- NEX 65% - **Conjuração Marcial.** 1x/rodada, ao lançar ritual com ação padrão: 2 PE pra ataque corpo a corpo como ação livre.
- NEX 99% - **Lâmina do Medo.** Aprende o ritual Lâmina do Medo.
