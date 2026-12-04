import type { ComponentType } from 'react';
import type { EmblemId } from '../core/ui/content/SystemEmblem';

/**
 * Como o sistema aparece no app (o padrão Grimório é um só, e o sistema muda só o emblema): na ficha
 * da galeria, no cabeçalho do grupo e na folha "Novo personagem".
 */
export interface SystemAppearance {
  /** O d20 dourado do D&D, o sigilo carmim do Ordem. */
  emblem: EmblemId;
  /** A linha que apresenta o sistema na folha "Novo personagem": o gênero e o livro das regras. */
  line: string;
}

/**
 * Uma etapa do criador de um sistema (o `steps.ts` dele). Fica fora do `IRpgSystem`: só a tela do
 * próprio sistema a usa, e as etapas descem sob demanda com ela (core/utils/lazyScreen.ts).
 */
export interface StepConfig {
  id: string;
  title: string;
  component: ComponentType;
  isComplete: (draft: unknown) => boolean;
}

/**
 * Facetas de uma ficha usadas pela galeria para agrupar, ordenar e buscar. Cada sistema traduz
 * o próprio vocabulário (NEX/Nível, Origem/Raça) — o núcleo só consome os rótulos e valores.
 */
export interface GalleryFacets {
  /** Nome da escala de poder do sistema: "NEX" no Ordem, "Nível" no D&D. */
  levelLabel: string;
  /** Valor já formatado para exibição: "50%", "7". */
  levelValue: string;
  /** Mesmo valor em número, para ordenar. */
  levelSort: number;
  /** Classe/arquétipo (a primária, em caso de multiclasse); null se ainda não escolhida. */
  classValue: string | null;
  /** Nome do eixo de procedência: "Origem" no Ordem, "Raça" no D&D. */
  originLabel: string;
  originValue: string | null;
  /** Quantas etapas ainda faltam para fechar a ficha (0 = pronta). */
  missingCount: number;
}

/**
 * Modo de jogo: a ficha usada durante a sessão. Capacidade opcional do sistema — sem ela, a galeria
 * não mostra "Jogar". A regra de quando uma ficha pode ser jogada é do sistema, não da galeria.
 */
export interface PlayCapability {
  /** Se a ficha pode ir para o jogo (no D&D: sem etapa pendente). */
  canPlay: (draft: unknown) => boolean;
  /** Abre no jogo a ficha salva na biblioteca do sistema. */
  startPlay: (characterId: string) => void;
}

export interface IRpgSystem {
  id: string;
  name: string;
  appearance: SystemAppearance;
  getEmptyDraft: () => Record<string, unknown>;
  /** A ficha imprimível. Desce sob demanda (core/utils/lazyScreen.ts): quem a mostra é a `PrintScreen`, com o `Suspense`. */
  PrintableSheet: ComponentType;
  /**
   * A linha de resumo da ficha na galeria, embaixo do nome: o que já foi escolhido e o poder, como
   * "Humano · Guerreiro · nível 1" ou "Combatente · NEX 5%". O poder vem sempre, mesmo sem escolha.
   */
  formatSummary: (draft: unknown) => string;
  getGalleryFacets: (draft: unknown) => GalleryFacets;
  play?: PlayCapability;
  /**
   * A tela do sistema (criador, impressão, jogo). Pode descer sob demanda (core/utils/lazyScreen.ts):
   * quem a mostra a põe num `Suspense` (o `App`).
   */
  Component: ComponentType;
}
