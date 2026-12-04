/**
 * O atributo que marca, na etapa, o primeiro item que falta: o campo, ou o grupo de escolha inteiro.
 * O "Resolver agora" da folha "Falta nesta etapa" (`PendingList`) leva o foco a ele.
 */
export const PENDING_TARGET = 'data-pending-target'

/** As paradas do Tab dentro do grupo marcado: nunca a opção de tabindex -1 do grupo de rádio. */
const TAB_STOP =
  'input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), ' +
  'button:not([disabled]):not([tabindex="-1"]), [tabindex="0"]'

/** As opções do grupo de escolha (`ChoiceGroup`), dentro do marcado. */
const OPTIONS = '[role="radiogroup"], [role="group"]'

/** A primeira parada livre: a opção bloqueada (a que outra fonte já dá) não resolve nada. */
function freeStop(scope: HTMLElement | null): HTMLElement | null {
  const stops = scope ? [...scope.querySelectorAll<HTMLElement>(TAB_STOP)] : []
  return stops.find(stop => stop.getAttribute('aria-disabled') !== 'true') ?? null
}

/** O elemento que recebe o foco: o marcado, se ele o recebe, ou a primeira opção livre dentro dele. */
function focusTarget(marked: HTMLElement): HTMLElement | null {
  // O próprio controle (o campo do nome), ou o grupo que se marcou focável (tabindex -1), como no protótipo.
  if (marked.matches(TAB_STOP) || marked.hasAttribute('tabindex')) return marked
  // Com um grupo de escolha dentro, o foco vai às opções dele: a busca de antes delas filtra, não
  // resolve nada, e no celular o campo abriria o teclado.
  return freeStop(marked.querySelector<HTMLElement>(OPTIONS)) ?? freeStop(marked) ?? marked.querySelector<HTMLElement>(TAB_STOP)
}

/**
 * Leva o foco ao item marcado com `data-pending-target` e rola a tela até ele, no meio, deslizando só
 * com movimento. Marcado o controle, o foco vai nele; marcado o grupo, ao grupo, se ele se fez focável
 * (`tabIndex={-1}`), ou à primeira opção livre dele. Diz se achou.
 */
export function focusPendingTarget(root: ParentNode = document): boolean {
  const marked = root.querySelector<HTMLElement>(`[${PENDING_TARGET}]`)
  const target = marked && focusTarget(marked)
  if (!target) return false
  target.focus({ preventScroll: true })
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  // Sem layout (o jsdom dos testes), não há o que rolar.
  target.scrollIntoView?.({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' })
  return true
}
