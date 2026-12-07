import type { Spell } from '@rpg/rules/systems/dnd5e/types/spell'

/** Uma linha "rótulo: valor" no topo da folha: a escolha feita na característica, o gatilho da reação. */
export type RuleFact = { label: string; value: string }

/**
 * O que a folha de uma linha mostra: a magia inteira (tempo, alcance, componentes, duração e o
 * texto) ou o texto de uma regra — característica, traço, talento, ação em combate, condição,
 * descanso ou item —, com o tipo no topo (`kicker`) e os fatos dela (a escolha feita, com o rótulo
 * da Revisão e do PDF: "Tipo de dano" na Afinidade Elemental, "Escolha" nas outras).
 * `notes` da magia: o que proíbe conjurá-la numa situação (em fúria).
 * `casterKey` da magia: a conjuração de onde ela vem ('class:wizard', 'feat:<talento>', 'race:<raça>',
 * 'subclass:<subclasse>'), a do ataque e da CD no guia dela (`getSpellGuide`).
 * `castLevel`: o nível em que a fonte a conjura, quando ela fixa um (a repreensão infernal do
 * tiefling, "como uma magia de 2° nível", p. 43), que o guia usa no lugar do nível da magia.
 */
export type RuleDetail =
  | { kind: 'spell'; spell: Spell; source: string | null; notes: string[]; casterKey: string | null; castLevel?: number }
  | { kind: 'text'; kicker: string | null; text: string; facts: RuleFact[] }

/**
 * Uma linha tocável: o nome, o valor curto ao lado (`meta`: o tempo de conjuração, o nível, o alcance,
 * a origem, o momento da ação), a linha de baixo (`line`: as marcas e a origem da magia, a escolha
 * feita ou a primeira frase do texto) e a regra completa na folha. Com `favoriteId` (a magia do
 * grimório, a ação da ficha), a linha tem a estrela dos Favoritos; `favoriteName` é o nome dela
 * quando o da linha se repete na seção (a mesma magia em duas conjurações).
 */
export type RuleEntry = {
  key: string
  name: string
  meta: string | null
  line: string | null
  detail: RuleDetail
  favoriteId?: string
  favoriteName?: string
}

/** Linhas sob um subtítulo ("Truques", "1º nível", "Manobras"); `title` null = sem subtítulo. */
export type RuleGroup = { title: string | null; entries: RuleEntry[] }

/** Um bloco por classe (ou pelo talento, pela raça); `label` null quando não há o que distinguir. */
export type RuleBlock = { label: string | null; groups: RuleGroup[] }

/**
 * Os grupos da aba, por tipo, como no protótipo: os da ficha (as magias, as características de
 * classe, os traços raciais, os talentos e os itens) e as regras de todo personagem (as ações em
 * combate, as condições e o descanso).
 */
export type RuleSectionId = 'spells' | 'class' | 'race' | 'feats' | 'items' | 'combat' | 'conditions' | 'rest'

/** `notes`: linhas que valem para a seção inteira (nas Magias, a restrição da Fúria). */
export type RuleSection = { id: RuleSectionId; title: string; notes?: string[]; blocks: RuleBlock[] }
