import { getHitDiceAvailable } from '@rpg/rules/systems/dnd5e/utils/playState'
import { Button } from '../../../../core/ui/actions/Button'
import { usePlayStore } from '../../stores/playStore'
import { describeHitDiceAvailable } from '../header/hpVitals'
import type { PlayTabProps } from '../usePlayView'

/**
 * Os descansos na aba Estado: o "Descansar", que abre a folha do descanso (`RestSheet`, montada na
 * casca do jogo), e os Dados de Vida que restam. A folha fechada devolve o foco a este botão, que fica.
 */
export function RestSection({ state, sheet }: PlayTabProps) {
  const setRestPanel = usePlayStore(s => s.setRestPanel)
  const hitDice = describeHitDiceAvailable(getHitDiceAvailable(state, sheet))
  return (
    <div className="grid gap-2">
      <Button aria-haspopup="dialog" onClick={() => setRestPanel('choose')} className="justify-self-start">
        Descansar
      </Button>
      <p className="text-small text-ink-muted">Dados de Vida: {hitDice || 'nenhum'}</p>
    </div>
  )
}
