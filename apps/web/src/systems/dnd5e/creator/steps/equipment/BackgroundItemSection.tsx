import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import type { BackgroundItemView } from './backgroundItems'

export interface BackgroundItemSectionProps {
  choice: BackgroundItemView
  /** O item é o primeiro que falta na etapa. */
  pendingTarget: boolean
  onPick: (choice: BackgroundItemView, value: string) => void
}

/**
 * O item à escolha do antecedente (os Dados de Osso ou o Baralho do Soldado) numa seção que abre e
 * fecha, em pílulas, com o antecedente no título, como no protótipo. O que não tem proficiência diz
 * isso ao lado do nome.
 */
export function BackgroundItemSection({ choice, pendingTarget, onPick }: BackgroundItemSectionProps) {
  return (
    <CollapsibleChoice title={choice.title} headingLevel={4} counter={choice.counter} summary={choice.summary} pendingTarget={pendingTarget}>
      <ChoiceGroup
        label={choice.label}
        kind="radio"
        layout="picks"
        activation="manual"
        items={choice.items.map(item => ({
          value: item.value,
          name: item.meta ? (
            <span>
              {item.name} <span className="text-ink-faint">· {item.meta}</span>
            </span>
          ) : (
            item.name
          ),
          checked: item.checked,
        }))}
        onToggle={value => onPick(choice, value)}
      >
        {choice.note && <p className="text-meta text-ink-faint">{choice.note}</p>}
      </ChoiceGroup>
    </CollapsibleChoice>
  )
}
