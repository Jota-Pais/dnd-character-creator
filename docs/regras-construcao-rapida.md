# Construção Rápida (PHB 2014) e o equivalente no Ordem Paranormal

> Digitalizado em 2026-11-26 para a Fase A do redesenho (passo A3; ver "Redesenho em curso" no CLAUDE.md). Era a base da hipótese C1, a criação **Rápida**, que o dono descartou na pesquisa (`docs/ux/pesquisa.md`, seção 4): o que a Ajuda sugere tem de vir do livro, nunca de uma recomendação inventada.
>
> Desde 2026-12-04 (etapa C4), os dados seguem este documento: `packages/rules/src/systems/dnd5e/data/quick-build.json`, lidos por `utils/quickBuild.ts`. O teste `utils/__tests__/quickBuild.test.ts` confere a tabela e o texto de cada classe.
>
> Fonte: `docs/_book-extracts/dnd-phb.txt`. A página impressa segue a regra do CLAUDE.md: o número da linha logo depois do marcador `===== PAGINA N =====`, que até o marcador 188 vale N + 1.

## O que o livro diz (p. 11, linhas 775-779)

> CONSTRUÇÃO RÁPIDA
> Cada classe descrita no capítulo 3 inclui uma seção que oferece sugestões para construir rapidamente um personagem daquela classe, incluindo onde colocar seus maiores valores de habilidade, um antecedente interessante para a classe e magias iniciais.

## Por classe

| Classe | Pág. | Linhas | Maior atributo | Segundo | Antecedente | Truques | Magias de 1º nível |
|---|---|---|---|---|---|---|---|
| Bárbaro | 47 | 3609-3613 | Força | Constituição | forasteiro | — | — |
| Bardo | 52 | 4012-4020 | Carisma | Destreza | artista | globos de luz, zombaria viciosa | enfeitiçar pessoa, detectar magia, palavra curativa, onda trovejante |
| Bruxo | 57 | 4471-4478 | Carisma | Constituição | charlatão | rajada mística, toque arrepiante | enfeitiçar pessoa, raio de bruxa |
| Clérigo | 64 | 5208-5212 | Sabedoria | Força **ou** Constituição | acólito | — (não sugere) | — (não sugere) |
| Druida | 72 | 6016-6020 | Sabedoria | Constituição | eremita | — (não sugere) | — (não sugere) |
| Feiticeiro | 78 | 6604-6611 | Carisma | Constituição | eremita | luz, prestidigitação, raio de gelo, toque chocante | escudo arcano, mísseis mágicos |
| Guerreiro | 84 | 7186-7194 | Força **ou** Destreza (corpo a corpo × arquearia ou armas de acuidade) | Constituição, **ou** Inteligência para o Cavaleiro Arcano | soldado | — | — |
| Ladino | 90 | 7780-7789 | Destreza | Inteligência (Investigação, Trapaceiro Arcano) **ou** Carisma (enganação, interação social) | charlatão | — | — |
| Mago | 95 | 8275-8286 | Inteligência | Constituição **ou** Destreza; Carisma para a Escola de Encantamento | sábio | luz, mãos mágicas, raio de gelo | grimório: armadura arcana, enfeitiçar pessoa, mãos flamejantes, mísseis mágicos, queda suave, sono |
| Monge | 103 | 9124-9128 | Destreza | Sabedoria | eremita | — | — |
| Paladino | 109 | 9769-9773 | Força | Carisma | nobre | — | — |
| Patrulheiro | 116 | 10463-10469 | Destreza | Sabedoria (alguns, no combate com duas armas, deixam a Força maior que a Destreza) | forasteiro | — | — |

Os truques do mago seguem o inglês, que sugere também as mãos mágicas: o pt-BR cita só a luz e o raio de gelo, e o mago conhece três truques no 1º nível (decisão do dono de 2026-12-10; CLAUDE.md, pt-BR × inglês). O texto citado abaixo continua o do livro.

A linha do paladino não traz o número da página logo depois do marcador (o extract emenda a tabela da classe); vale a regra N + 1 do marcador 108, e o marcador 107 confirma (108).

As linhas vão do título "CONSTRUÇÃO RÁPIDA" até o fim do texto. Três faixas foram corrigidas na conferência de 2026-12-04:
- o bardo terminava uma linha antes, no meio das magias;
- o paladino e o patrulheiro começavam uma linha depois do título, e o paladino incluía o título seguinte.

## Texto de cada classe

- **Bárbaro (p. 47).** "Primeiro, coloque seu valor de habilidade mais alto em Força, seguido de Constituição. Segundo, escolha o antecedente forasteiro."
- **Bardo (p. 52).** "Primeiro, coloque seu valor de habilidade mais alto em Carisma, seguido de Destreza. Segundo, escolha o antecedente artista. Terceiro, escolha os truques globos de luz e zombaria viciosa, além das seguintes magias de 1° nível: enfeitiçar pessoa, detectar magia, palavra curativa e onda trovejante."
- **Bruxo (p. 57).** "Primeiro, coloque seu valor de habilidade mais alto em Carisma, seguido de Constituição. Segundo, escolha o antecedente charlatão. Terceiro, escolha os truques rajada mística e toque arrepiante, além das seguintes magias de 1° nível: enfeitiçar pessoa e raio de bruxa."
- **Clérigo (p. 64).** "Primeiro, Sabedoria deve ser sua habilidade mais alta, seguido de Força ou Constituição. Segundo, escolha o antecedente Acólito."
- **Druida (p. 72).** "Primeiro, coloque seu valor de habilidade mais alto em Sabedoria, seguido de Constituição. Segundo, escolha o antecedente eremita."
- **Feiticeiro (p. 78).** "Primeiro, coloque seu valor de habilidade mais alto em Carisma, seguido de Constituição. Segundo, escolha o antecedente eremita. Terceiro, escolha os truques luz, prestidigitação, raio de gelo e toque chocante, além das seguintes magias de 1° nível: escudo arcano e mísseis mágicos."
- **Guerreiro (p. 84).** "Primeiro, coloque seu valor de habilidade mais alto em Força ou Destreza, a depender de se você quer se focar em armas corpo-a-corpo ou em arquearia (ou em armas de acuidade). Seu próximo valor mais alto deveria ser em Constituição ou Inteligência, se você planeja adotar o arquétipo marcial Cavaleiro Arcano. Segundo, escolha o antecedente soldado."
- **Ladino (p. 90).** "Primeiro, coloque seu valor de habilidade mais alto em Destreza. Depois, faça Inteligência seu segundo mais alto se quiser se sobressair em Investigação ou planeja adquirir o arquétipo de Trapaceiro Arcano. Escolha Carisma, no entanto, se planeja enfatizar enganação e interação social. Segundo, escolha o antecedente charlatão."
- **Mago (p. 95).** "Primeiro, coloque seu valor de habilidade mais alto em Inteligência, seguido por Constituição ou Destreza. Se você planeja se unir à Escola de Encantamento, faça com que Carisma seja seu próximo melhor valor. Segundo, escolha o antecedente sábio. Terceiro, escolha os truques luz e raio de gelo, além de adicionar as seguintes magias de 1º nível ao seu grimório: armadura arcana, enfeitiçar pessoas, mãos flamejantes, mísseis mágicos, queda suave e sono."
- **Monge (p. 103).** "Primeiro, coloque seu valor de habilidade mais alto em Destreza, seguido de Sabedoria. Segundo, escolha o antecedente eremita."
- **Paladino (p. 109).** "Primeiro, Força deve ser seu valor de habilidade mais alto, seguido por Carisma. Segundo, escolha o antecedente nobre."
- **Patrulheiro (p. 116).** "Primeiro, coloque seu valor de habilidade mais alto em Destreza, seguido de Sabedoria. (Alguns patrulheiros que se focam no combate com duas armas deixam a Força maior que a Destreza.) Segundo, escolha o antecedente forasteiro."

## Conferência com os dados do app (2026-11-26)

- **As 19 magias existem** em `spells.json`, com estes ids:
  - truques: `dancing-lights`, `vicious-mockery`, `eldritch-blast`, `chill-touch`, `light`, `prestidigitation`, `ray-of-frost`, `shocking-grasp`;
  - 1º nível: `charm-person`, `detect-magic`, `healing-word`, `thunderwave`, `witch-bolt`, `shield`, `magic-missile`, `mage-armor`, `burning-hands`, `feather-fall`, `sleep`.
- **Os 8 antecedentes existem** em `backgrounds.json`: `outlander`, `entertainer`, `charlatan`, `acolyte`, `hermit`, `soldier`, `sage`, `noble`.
- **As quantidades batem com o 1º nível** de `progression.json`:
  - bardo: 2 truques e 4 magias;
  - bruxo: 2 e 2;
  - feiticeiro: 4 e 2;
  - mago: 6 magias no grimório.
- **Exceção:** o mago conhece **3 truques** no 1º nível, e o texto sugere 2. O terceiro fica para o jogador escolher.

## Redação

- **Feiticeiro:** o extract diz "misseis mágicos"; o texto acima já traz o acento ("mísseis"). É correção de ortografia, sem efeito de regra, permitida pelo CLAUDE.md.
- **Mago:** "enfeitiçar pessoas", no plural, é a magia Enfeitiçar Pessoa (`charm-person`).
- **Mago:** o extract diz "se unir a Escola de Encantamento"; o texto acima e os dados já trazem a crase ("à Escola"). É correção de ortografia, e o teste prende a forma errada fora dos dados.

## O que a Construção Rápida não cobre

O livro não sugere nada para o que vem abaixo. Na criação Rápida, cada item vira uma pergunta curta ou um padrão do app, decidido na Fase B com o dono. Padrão do app nunca aparece como "recomendação do livro".

- Raça e sub-raça.
- Perícias da classe, ferramentas e idiomas.
- As escolhas do antecedente.
- O equipamento inicial: as opções (a) e (b) de cada linha.
- Escolhas de 1º nível:
  - o estilo de luta do guerreiro;
  - o domínio do clérigo, o patrono do bruxo e a origem do feiticeiro (subclasses do 1º nível);
  - as perícias da Especialização do ladino.
- As magias:
  - as preparadas de clérigo e druida, e os truques deles;
  - o terceiro truque do mago.
- Nível acima do 1º: a Construção Rápida é do 1º nível. O Quickbuilder do D&D Beyond também só faz nível 1.
- **As alternativas do próprio texto viram uma pergunta curta:**
  - guerreiro: corpo a corpo ou à distância/acuidade; Cavaleiro Arcano no futuro;
  - ladino: investigação/Trapaceiro Arcano ou conversa/enganação;
  - mago: Escola de Encantamento;
  - clérigo: Força ou Constituição em segundo;
  - patrulheiro: duas armas.

## Ordem Paranormal

Fonte: `docs/_book-extracts/ordem-paranormal.txt`. Neste extract, a página impressa é o número da linha logo depois do marcador, que vale N − 2 (o marcador 18 traz "16", e o 56 traz "54").

O livro **não tem** uma construção rápida por classe. O que ele oferece para começar depressa:

- **Origem (p. 16, linhas 696-706):**
  - "Escolha uma origem que se encaixe com o conceito de seu personagem ou role 2d20 e consulte a Tabela 1.1 para determinar uma origem aleatoriamente."
  - "Cada origem apresentada a seguir é intencionalmente vaga, apenas uma ideia por onde começar. Você pode usá-la como está, para jogar rapidamente, ou colorir com quantos detalhes quiser."
  - O sorteio da origem é a base, no livro, do "Surpreenda-me" (hipótese C10).
- **Equipamento inicial (p. 53, linhas 3446-3449):** "Para acelerar o início da primeira sessão, escolha um equipamento padrão para seu personagem e anote-o em sua ficha. Anote as estatísticas de ataque de qualquer arma escolhida!"
- **Personagens prontos (p. 11, linhas 486-490):** "O site da Jambô Editora […] traz uma seleção de personagens prontos". Ficam fora do livro e não são copiados para o app.

A criação Rápida do Ordem (classe, origem ou sorteio, equipamento padrão) é desenhada na Fase B com o dono.
