import type { PlaySheet, PlayState } from '@rpg/rules/systems/dnd5e/types/playState'
import { getPlayEffects } from '@rpg/rules/systems/dnd5e/utils/playState'
import { Callout } from '../../../../core/ui/content/Callout'
import { ChangeAnnouncer } from '../../../../core/ui/layers/ChangeAnnouncer'
import { FavoritesSection } from '../favorites/FavoritesSection'
import type { PlayTabProps } from '../usePlayView'
import { ActionGroups } from './ActionGroups'
import { describeActionCost } from './actionView'
import { TurnChecklist } from './TurnChecklist'

/**
 * O que muda só no número para o leitor de tela, sem falar ao montar: as casas do turno e o saldo
 * de cada recurso que uma ação gasta.
 */
function describeForAnnouncement(state: PlayState, sheet: PlaySheet): string {
  const { turn } = state
  const slot = (used: boolean) => (used ? 'usada' : 'livre')
  const turnText = `Neste turno: ação ${slot(turn.action)}, ação bônus ${slot(turn.bonusAction)}, movimento ${turn.movement ? 'usado' : 'livre'}, reação ${slot(turn.reaction)}.`
  const costs = [...new Set(sheet.actions.flatMap(a => describeActionCost(a, state, sheet).map(c => c.replace(/^gasta \d+ /, ''))))]
  return [turnText, ...costs].join(' ')
}

/**
 * Caído, no topo da aba: o que a condição faz com o movimento (só rastejar, o custo de levantar-se),
 * com o texto dos dados da condição (`conditions.json`, a linha de aviso dela). A desvantagem nos
 * ataques não entra aqui: ela já está na linha de cada ataque, com a marca e o motivo.
 */
function ProneCallout({ state, sheet }: Pick<PlayTabProps, 'state' | 'sheet'>) {
  const lines = getPlayEffects(state, sheet).lines.filter(line => line.source.source === 'condition:prone' && line.kind === 'notice')
  if (lines.length === 0) return null
  return <Callout title={`${lines[0].source.label}.`} text={lines.map(line => line.text).join(' ')} />
}

/**
 * Aba Ações, onde o jogo abre: no topo, os Favoritos (as linhas fixadas com a ★) e o turno
 * (`TurnChecklist`); depois, os grupos Ação, Ação bônus, Reação e Outras (`ActionGroups`), com as
 * ações que valem agora, as linhas de ataque dentro de Atacar e as magias de ação bônus e de reação
 * do grimório. Caído, um aviso acima de tudo diz o que a condição faz com o movimento.
 *
 * Do md para cima, os Favoritos e o turno lado a lado, e os grupos em duas colunas.
 */
export function ActionsTab(view: PlayTabProps) {
  const { state, sheet } = view
  return (
    <div className="grid gap-4.5">
      {/* Primeiro filho: ele não ocupa lugar, e a grade não lhe dá linha visível. */}
      <ChangeAnnouncer text={describeForAnnouncement(state, sheet)} />
      <ProneCallout state={state} sheet={sheet} />
      <div className="grid gap-4.5 md:grid-cols-2 md:items-start">
        <FavoritesSection view={view} />
        <TurnChecklist {...view} />
      </div>
      <ActionGroups view={view} />
    </div>
  )
}
