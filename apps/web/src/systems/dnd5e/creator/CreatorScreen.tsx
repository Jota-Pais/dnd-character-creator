import { CreatorShell } from '../../../core/ui/creator/CreatorShell'
import { useCharacterStore } from '../stores/characterStore'
import { ReadyScreen } from './ready/ReadyScreen'
import { StepBody } from './steps/StepBody'
import { useCreatorView } from './useCreatorView'

/**
 * O criador do D&D (o redesenho Grimório, C4): a casca comum aos dois sistemas (`CreatorShell`,
 * DESIGN.md, Etapa do criador), com a vista sobre as etapas do D&D, o store dele, as telas de cada
 * etapa e a Ficha pronta, que tem o "Jogar".
 */
export function CreatorScreen() {
  const view = useCreatorView()
  const goToStep = useCharacterStore(state => state.goToStep)
  const goToGallery = useCharacterStore(state => state.goToGallery)
  const conclude = useCharacterStore(state => state.conclude)
  const ready = useCharacterStore(state => state.ready)
  return (
    <CreatorShell
      view={view}
      ready={ready}
      goToStep={goToStep}
      goToGallery={goToGallery}
      conclude={conclude}
      stepsNote="Etapa que não se aplica ao personagem não aparece (Magias, para quem não conjura)."
      ReadyScreen={ReadyScreen}
      StepBody={StepBody}
    />
  )
}
