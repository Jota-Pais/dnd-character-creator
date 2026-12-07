import type { AttributeId } from '@rpg/rules/systems/ordem/types/attribute'
import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import { Note } from '../../../../../core/ui/content/Note'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import type { IncreaseSlotView, IncreasesView } from './increasesView'

export interface IncreasesSectionProps {
  increases: IncreasesView
  /** A posição do aumento que é o item do "Resolver agora", ou null. */
  target: number | null
  onPick: (slot: number, attribute: AttributeId) => void
}

function IncreaseSlot({ slot, pendingTarget, onPick }: { slot: IncreaseSlotView; pendingTarget: boolean; onPick: (attribute: AttributeId) => void }) {
  const chosen = slot.chosenName !== null || slot.unknown !== null ? 1 : 0
  return (
    <CollapsibleChoice
      title="Aumento de atributo"
      meta={`NEX ${slot.nex}%`}
      headingLevel={4}
      counter={{ chosen, total: 1 }}
      needsChange={slot.needsChange}
      summary={slot.chosenName ? `+1 em ${slot.chosenName}` : undefined}
      pendingTarget={pendingTarget}
    >
      <ChoiceGroup
        label={`Atributo que ganha +1 no NEX ${slot.nex}%`}
        description={slot.unknown ? `A ficha guarda "${slot.unknown}", que não é um atributo: escolha um.` : undefined}
        kind="radio"
        layout="picks"
        activation="manual"
        items={slot.options}
        onToggle={value => {
          // O marcado continua marcado: a troca é tocar em outro.
          if (!slot.options.some(option => option.value === value && option.checked)) onPick(value)
        }}
      />
    </CollapsibleChoice>
  )
}

/**
 * Os aumentos de atributo dos NEX 20%, 50%, 80% e 95% (Tabelas 1.3 a 1.5), um por NEX alcançado,
 * cada um numa seção que abre e fecha, com o atributo em pílulas. O que passaria do teto fica apagado,
 * com o motivo; o que ficou guardado acima do NEX da ficha, numa nota.
 */
export function IncreasesSection({ increases, target, onPick }: IncreasesSectionProps) {
  return (
    <StepSection title="Aumentos de atributo">
      <p className="text-small text-ink-muted">{increases.intro}</p>
      {increases.slots.length > 0 && (
        <div className="grid gap-1">
          {increases.slots.map(slot => (
            <IncreaseSlot key={slot.index} slot={slot} pendingTarget={target === slot.index} onPick={attribute => onPick(slot.index, attribute)} />
          ))}
        </div>
      )}
      {increases.dormant && <Note>{increases.dormant}</Note>}
    </StepSection>
  )
}
