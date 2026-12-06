import { CreatorShell } from '../../../core/ui/creator/CreatorShell'
import { useOrdemStore } from '../stores/characterStore'
import { ReadyScreen } from './ready/ReadyScreen'
import { StepBody } from './steps/StepBody'
import { useCreatorView } from './useCreatorView'

/**
 * O criador do Ordem (o redesenho Grimório, C5): a casca comum aos dois sistemas (`CreatorShell`,
 * DESIGN.md, Etapa do criador), com a vista sobre as etapas do Ordem, o store dele, as telas de cada
 * etapa e a Ficha pronta, que imprime.
 */
export function CreatorScreen() {
  const view = useCreatorView()
  const goToStep = useOrdemStore(state => state.goToStep)
  const goToGallery = useOrdemStore(state => state.goToGallery)
  const conclude = useOrdemStore(state => state.conclude)
  const ready = useOrdemStore(state => state.ready)
  return (
    <CreatorShell
      view={view}
      ready={ready}
      goToStep={goToStep}
      goToGallery={goToGallery}
      conclude={conclude}
      stepsNote="Etapa que não se aplica ao agente não aparece: Trilha e poderes antes do NEX 10%, e Poderes paranormais e Rituais sem nada a escolher."
      ReadyScreen={ReadyScreen}
      StepBody={StepBody}
    />
  )
}
