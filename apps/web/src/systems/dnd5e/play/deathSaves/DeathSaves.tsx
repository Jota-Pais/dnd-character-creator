import { DeadPanel } from './DeadPanel'
import { DyingPanel } from './DyingPanel'
import { StablePanel } from './StablePanel'
import { useDeathSaves } from './useDeathSaves'
import type { PlayView } from '../usePlayView'

/**
 * A 0 PV, no começo do conteúdo: os testes contra a morte (pág. 199). Morrendo, o d20 que o jogador
 * rolou (`DyingPanel`); estável e morto, o que ainda dá para fazer. O "−" e o "+" do topo continuam
 * à mão até a morte: o dano conta fracasso, e a cura acorda.
 */
export function DeathSaves({ view, bottomInset = 0, onLeave }: {
  view: PlayView
  /** Altura do aviso preso ao pé da tela (0 sem aviso): o d20 não pode ficar embaixo dele. */
  bottomInset?: number
  /** O botão tirou os testes da tela (acordou, revivido): a tela diz para onde vai o foco. */
  onLeave?: () => void
}) {
  const { act, panelRef, formRef, titleRef } = useDeathSaves({ view, bottomInset, onLeave })
  if (view.state.lifeState === 'dead') return <DeadPanel act={act} titleRef={titleRef} />
  if (view.state.lifeState === 'stable') return <StablePanel appDice={view.appDice} act={act} titleRef={titleRef} />
  return <DyingPanel view={view} act={act} panelRef={panelRef} formRef={formRef} />
}
