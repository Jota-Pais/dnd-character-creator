import { useMemo } from 'react'
import { useCharacterStore } from '../../../../stores/characterStore'
import { StepSection } from '../../../../../../core/ui/creator/StepSection'
import { ImprovementSlot, type SlotActions } from './ImprovementSlot'
import type { ImprovementsView } from './improvementsView'

/** O que a seção diz em cima dos espaços, com a página: o incremento, a regra dos talentos e o talento da raça. */
function describeIntro(view: ImprovementsView): string {
  const parts: string[] = []
  if (view.slots.some(slot => slot.owner.kind === 'race')) parts.push('O humano variante ganha um talento à sua escolha (PHB p. 31).')
  if (view.slots.some(slot => slot.owner.kind === 'class')) {
    parts.push(
      'Em cada Incremento no Valor de Habilidade, um atributo ganha +2, ou dois ganham +1, sem passar de 20. Pela regra opcional de talentos, um talento pode vir no lugar, e cada um só se escolhe uma vez (PHB p. 167).',
    )
  }
  return parts.join(' ')
}

export interface ImprovementsSectionProps {
  view: ImprovementsView
  /** O primeiro item que falta na etapa está aqui: o "Resolver agora" vai ao espaço que falta. */
  pending: boolean
}

/**
 * A seção Aprimoramentos da etapa Atributos (arquitetura, etapa 5; fluxos F3, passo 2), que só aparece
 * quando há o que escolher: o talento do humano variante e cada incremento alcançado, de cada classe,
 * na ordem da ficha. As escolhas do talento que são de outra etapa (perícias, idiomas, magias) ficam
 * nela, com a nota.
 */
export function ImprovementsSection({ view, pending }: ImprovementsSectionProps) {
  const setAsiChoice = useCharacterStore(state => state.setAsiChoice)
  const setAdditionalAsiChoice = useCharacterStore(state => state.setAdditionalAsiChoice)
  const updateRaceChoices = useCharacterStore(state => state.updateRaceChoices)
  const updateFeatSelections = useCharacterStore(state => state.updateFeatSelections)

  const actions = useMemo<SlotActions>(
    () => ({
      setChoice: (owner, choice) => (owner.primary ? setAsiChoice(owner.index, choice) : setAdditionalAsiChoice(owner.classId, owner.index, choice)),
      // Trocar de talento troca também o +1: o atributo de antes era do outro talento.
      setRaceFeat: (feat, increase) => updateRaceChoices({ feat, featAbility: increase }),
      setRaceFeatIncrease: featAbility => updateRaceChoices({ featAbility }),
      patchFeat: updateFeatSelections,
    }),
    [setAsiChoice, setAdditionalAsiChoice, updateRaceChoices, updateFeatSelections],
  )

  return (
    <StepSection title="Aprimoramentos">
      <p className="text-small text-ink-muted">{describeIntro(view)}</p>
      <div className="grid gap-1">
        {view.slots.map(slot => (
          <ImprovementSlot key={slot.key} slot={slot} pendingTarget={pending && slot.key === view.firstPending} actions={actions} />
        ))}
      </div>
    </StepSection>
  )
}
