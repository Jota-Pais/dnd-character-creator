import { lowerFirst } from '@rpg/rules/core/utils/text'

/**
 * O que a Revisão mostra das respostas de uma etapa (DESIGN.md, Revisão), nas duas fichas: as linhas
 * do que foi escolhido, os avisos que não travam e, para a seção longa, o resumo e o rótulo do "ver
 * mais". Cada sistema junta o texto da ficha dele, com tudo saindo do motor; aqui só se monta a seção.
 */
export interface StepAnswers {
  /** O que foi escolhido, uma linha por assunto ("Perícias: Atletismo e Intimidação"). */
  lines: string[]
  /**
   * A linha curta da seção longa, no lugar das linhas, que ficam no "ver mais" ("8 perícias, 4
   * ferramentas e 3 idiomas"). Sem ela, a seção longa mostra a primeira linha e guarda o resto.
   */
  brief?: string
  /** O rótulo do "ver mais" da seção longa, com o verbo ("Ver as magias"). */
  moreLabel?: string
  /** O que vale saber e não trava a ficha, com as palavras do motor. */
  notes: string[]
}

type AnswerLine = string | null | false | undefined

/** A linha que se aplica: o texto não vazio. A que não se aplica vem `false` ou `null`. */
export const isText = (line: AnswerLine): line is string => typeof line === 'string' && line.length > 0

/** As respostas de uma etapa, sem as linhas que não se aplicam nem as vazias. */
export function stepAnswers(
  lines: readonly AnswerLine[],
  extra: Omit<StepAnswers, 'lines' | 'notes'> & { notes?: string[] } = {},
): StepAnswers {
  return { ...extra, lines: lines.filter(isText), notes: extra.notes ?? [] }
}

/** A seção de uma etapa na Revisão, pronta para a tela (`ReviewAnswers`). */
export interface ReviewSectionView<S extends string = string> {
  step: S
  title: string
  /** O que vai no resumo: as linhas do escolhido, ou a linha curta da seção longa. */
  summary: string[]
  /** O resto da seção longa, no "ver mais", fechado; vazio na seção curta. */
  more: string[]
  moreLabel: string
  /** "Falta: escolher a classe."; null sem pendência. */
  missing: string | null
  /** O que não trava (a magia repetida, a sobrecarga), embaixo do resumo. */
  notes: string[]
}

/** A seção longa vem fechada: mais de 3 linhas, ou mais de 160 letras. */
const LONG_LINES = 3
const LONG_CHARS = 160

/**
 * A seção de uma etapa, com as respostas dela e os motivos de pendência que ela resolve (o texto do
 * motor, com a maiúscula). A seção longa mostra a linha curta, ou a primeira, e guarda o resto no "ver
 * mais"; a etapa sem nada escolhido e sem pendência diz isso.
 */
export function buildReviewSection<S extends string>(
  step: S,
  title: string,
  answers: StepAnswers,
  pending: readonly string[],
): ReviewSectionView<S> {
  const { lines, brief, moreLabel = '', notes } = answers
  const long = lines.length > LONG_LINES || lines.join('').length > LONG_CHARS
  const missing = pending.map(lowerFirst)
  const shown = !long ? lines : brief ? [brief] : lines.slice(0, 1)
  return {
    step,
    title,
    summary: shown.length === 0 && missing.length === 0 ? ['Nada escolhido ainda.'] : shown,
    more: !long ? [] : brief ? lines : lines.slice(1),
    moreLabel,
    missing: missing.length > 0 ? `Falta: ${missing.join('; ')}.` : null,
    notes,
  }
}
