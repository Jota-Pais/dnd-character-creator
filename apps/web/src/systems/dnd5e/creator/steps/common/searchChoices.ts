import { matchesSearch } from '../../../../../core/utils/searchText'
import type { StepOption } from './stepOption'

/** O que a lista longa mostra agora. */
export interface VisibleChoices<T extends StepOption> {
  /** As que aparecem: as fixadas no topo, depois as achadas, até o limite. */
  shown: T[]
  /** Quantas a busca acha, fixadas ou não: o que a região viva diz. */
  found: number
  /** As achadas que passam do limite, que só uma busca mais justa mostra. */
  more: number
}

/** As que ficam no topo da lista longa: as marcadas agora. */
export function pinChecked(options: readonly StepOption[]): Set<string> {
  return new Set(options.filter(option => option.checked).map(option => option.value))
}

/**
 * O que a lista longa mostra (os Segredos Mágicos escolhem entre as magias de todas as classes). As
 * fixadas, as marcadas quando a busca mudou pela última vez, vêm no topo e não somem com a busca;
 * depois vêm as que a busca acha no nome e na linha, na ordem dos dados, até o limite. Marcar ou
 * desmarcar não muda o que aparece: a opção tocada fica onde está, com o foco.
 */
export function getVisibleChoices<T extends StepOption>(
  options: readonly T[],
  query: string,
  pinned: ReadonlySet<string>,
  limit: number,
): VisibleChoices<T> {
  const matches = options.filter(option => matchesSearch(`${option.name} ${option.line ?? ''}`, query))
  const rest = matches.filter(option => !pinned.has(option.value))
  return {
    shown: [...options.filter(option => pinned.has(option.value)), ...rest.slice(0, limit)],
    found: matches.length,
    more: Math.max(0, rest.length - limit),
  }
}
