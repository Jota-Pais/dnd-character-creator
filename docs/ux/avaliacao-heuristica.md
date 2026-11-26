# Avaliação heurística (redesenho, Fase A, passo A2)

> Feita em 2026-11-26 no app de hoje, sobre as fotos de `scripts/ux/shots.mts` (celular 390 × 844 e computador 1280 × 800), as jornadas medidas (`docs/ux/jornadas.md`) e a árvore acessível de cada etapa. Uma pessoa só avaliou, então a lista se soma aos relatos da turma (`docs/playtest-feedback.md`) e ao teste do dono, que valida o desenho na Fase B.

**Heurísticas de Nielsen**

| Código | Heurística |
|---|---|
| H1 | Visibilidade do estado do sistema |
| H2 | Correspondência com o mundo real |
| H3 | Controle e liberdade |
| H4 | Consistência e padrões |
| H5 | Prevenção de erros |
| H6 | Reconhecer em vez de lembrar |
| H7 | Flexibilidade e eficiência |
| H8 | Estética e minimalismo |
| H9 | Ajudar a corrigir erros |
| H10 | Ajuda |

**Gravidade:** 1 cosmético · 2 pequeno · 3 grande (atrasa ou confunde a maioria) · 4 impede a tarefa.

## Resumo

- **32 problemas;** nenhum impede a tarefa, porque todos os fluxos fecham.
- **9 são grandes (gravidade 3).** Concentram-se em três temas:
  - **o criador não diz na hora o que falta**, e às vezes esconde a escolha (C3, C4, C5);
  - **o celular sobra pouca tela para o conteúdo** (C1 no criador, J1 no jogo, G1 na galeria);
  - **a identidade e as cores mudam por tela e por opção** (C7).
- **O que funciona e o redesenho mantém:**
  - salvar sozinho;
  - andar livre entre as etapas;
  - o motivo da pendência na Revisão, com "Preencher →";
  - a fórmula do que rolar na própria linha;
  - "Desfazer" em toda ação do jogo;
  - o jogo sem rede;
  - a acessibilidade do modo de jogo.

## Entrar e criar conta

| # | Problema | H | Grav. | Evidência |
|---|---|---|---|---|
| E1 | O botão "Entrar" é bege, a cor de nenhum outro botão principal do app | H4 | 1 | `cel-01-entrar` |
| E2 | O título em Cinzel, caixa-alta, ocupa duas linhas de destaque na tela mais simples do app | H8 | 1 | `cel-01-entrar` |

## Galeria

| # | Problema | H | Grav. | Evidência |
|---|---|---|---|---|
| G1 | **No celular, 7 controles antes da primeira ficha:** Importar, Exportar todas, Novo personagem, a conta (e-mail, "Em dia", Sair), a busca, Agrupar e Ordenar. A lista de fichas começa na metade da tela | H8 | 3 | `cel-02-galeria-inteira` |
| G2 | A conta é texto solto: o e-mail, um "Em dia" que é botão e um "Sair" sozinho do outro lado | H4 | 2 | `cel-02`, `pc-02` |
| G3 | As ações da linha são glifos (⧉, ↓, 🗑) de 35 px, abaixo dos 44 px, e o nome só aparece no `title` | H6 | 2 | `pc-02-galeria`; DESIGN.md, item 10 |
| G4 | "Abrir" e "Jogar" com o mesmo peso. Na ficha pronta, a ação principal é jogar | H4 | 2 | `pc-02-galeria` |
| G5 | "⚠ 5 pendentes" no Ordem sem dizer quais; só abrindo a ficha | H1 | 2 | `cel-02-galeria-inteira` |
| G6 | Duas identidades na mesma lista: cabeçalho, cores e marca próprias por sistema (🐉 dourado, símbolo vermelho) | H4 | 2 | `cel-02`, `pc-02` |
| G7 | O menu "Novo personagem" não fecha com Esc nem com toque fora, e não tem `aria-expanded` | H3 | 2 | Levantamento do código |
| G8 | Agrupar e Ordenar sempre à vista, mesmo com 2 fichas | H8 | 1 | `cel-02` |

## Criador do D&D

| # | Problema | H | Grav. | Evidência |
|---|---|---|---|---|
| C1 | **O indicador de etapas no celular não informa.** <ul><li>9 bolinhas de 36 px, só 5 à vista e sem nome.</li><li>O leitor de tela as chama de "✦", "2", "3".</li><li>Não rola até a etapa atual e sai de vista ao rolar.</li></ul> | H1 | 3 | `cel-11` a `cel-19`; árvore acessível |
| C2 | Título de três linhas ("COMO ÉS CONHECIDO, AVENTUREIRO?"), ícone grande e marca d'água: o campo e o botão de avançar caem abaixo da dobra | H8 | 2 | `cel-11-dnd-nome`; jornada: rolagem no 2º toque |
| C3 | **O "Continuar" deixa avançar com pendência sem dizer na hora.** A falta só aparece na Revisão: o idioma do humano, 7 telas depois | H1, H5 | 3 | Jornada do guerreiro |
| C4 | **Escolha obrigatória escondida.** Num painel recolhível ("Detalhes ▼"), que no celular volta fechado | H6 | 3 | Jornada: 5 toques de volta |
| C5 | **A ordem das etapas provoca retrabalho.** A classe antes do antecedente: o Soldado (sugestão do livro para o guerreiro) repete o Atletismo, e o app manda voltar à Classe | H5 | 3 | Jornada: 4 toques e 2 telas de volta |
| C6 | Etapas sem nada a fazer ocupam uma tela inteira: Aprimoramentos no nível 1 sem humano variante, Magias para quem não conjura | H8 | 2 | `cel-15`, `cel-16`; jornada |
| C7 | **O botão principal muda de cor conforme a opção escolhida:** verde, vermelho, roxo, ciano, dourado. Em 6 classes o contraste fica entre 2,8 e 4,3:1 e reprova | H4 | 3 | `cel-12`, `cel-13`, `cel-16`, `cel-17`, `cel-18`; levantamento |
| C8 | Emojis como ícone (⛏️🌿🍀🛡️🪓🎶…), desenhados diferente em cada aparelho. O nome acessível do cartão é o texto inteiro | H4 | 2 | `cel-12`, `cel-13`; árvore acessível |
| C9 | Atributos em 6 `select` sem rótulo (12 toques), sem a sugestão do livro para a classe escolhida | H6, H7 | 2 | Jornada; `cel-14` |
| C10 | **Escolha que leva a erro.** "Arma marcial + escudo" abre 23 armas sem recomendação, e entre elas as de duas mãos | H5 | 3 | Jornada; árvore acessível |
| C11 | "Baralho de Cartas" duas vezes seguidas no Antecedente (a proficiência e o item), sem um título de grupo que diferencie | H2 | 2 | Árvore acessível |
| C12 | Estouro a 390 px: os números da Revisão ("Deslocamento" sobre "Visão no Escuro") e a linha de atributos na Compra de Pontos e no Personalizado | H8 | 2 | `cel-10-dnd-aberta`; levantamento |
| C13 | Nenhum caminho rápido: tudo é passo a passo, mesmo para "um guerreiro, por favor". O livro tem a Construção Rápida | H7 | 3 | `docs/regras-construcao-rapida.md` |
| C14 | O jargão (CA, proficiência, Dados de Vida) só se explica no "?" de 16 px, em 11 termos | H10 | 2 | Levantamento (`glossary.ts`, `Tooltip`) |
| C15 | Revisão longa e toda aberta: muitos números ao mesmo tempo, sem seções recolhidas | H8 | 2 | `cel-19-dnd-revisao` |

## Criador do Ordem

| # | Problema | H | Grav. | Evidência |
|---|---|---|---|---|
| O1 | Identidade própria (vermelho, símbolo girando, 10 etapas), diferente do D&D para as mesmas tarefas | H4 | 2 | `cel-30` a `cel-34` |
| O2 | "Falta um passo antes" ocupa a tela inteira (Perícias antes da Classe). Bastaria um aviso com atalho dentro da etapa | H8 | 2 | `cel-34-ordem-pericias` |
| O3 | O redesenho do Ordem (F30) ficou pela metade: `select` em vez de catálogo (rituais) e mestre-detalhe parcial | H4 | 2 | `docs/playtest-feedback.md`, F30 |

## Jogo do D&D

| # | Problema | H | Grav. | Evidência |
|---|---|---|---|---|
| J1 | **No celular, os vitais, o painel de PV e as abas ocupam ~600 dos 844 px.** O conteúdo de cada aba começa abaixo da dobra: 1 a 2 rolagens por tarefa | H7, H8 | 3 | `cel-20` a `cel-25`; jornada da mesa |
| J2 | A barra de abas fica em cima e não é fixa: sai de vista, e trocar de aba no meio de uma pede voltar ao topo | H4 | 2 | Jornada: "rolou até aba Estado" |
| J3 | Abas e títulos em Cinzel pequeno: caixa-alta de ~12 px, e "1d4" vira "ID4" | H2 | 2 | `cel-20`; `ChecksTab.test` |
| J4 | Seis abas no celular; Regras é uma lista de leitura que seria mais rápida como busca | H7 | 2 | `cel-23-jogo-regras`; comparação com outros apps |

## Ficha impressa

Fica para a Fase B, com a prévia de impressão dos dois sistemas. A avaliação desta rodada cobre as telas.
