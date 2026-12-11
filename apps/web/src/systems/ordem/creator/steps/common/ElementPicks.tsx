import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import { Callout } from '../../../../../core/ui/content/Callout'
import { ElementLabel } from './ElementLabel'
import type { ElementChoiceView } from './elementChoice'

export interface ElementPicksProps {
  choice: ElementChoiceView
  /** O item que falta da etapa: o "Resolver agora" traz o foco ao elemento. */
  pendingTarget?: boolean
  headingLevel?: 3 | 4 | 5
  /**
   * Com o título à vista e o contador (o elemento dentro de um poder escolhido), ou só o nome para o
   * leitor de tela, quando a seção em volta já diz o que se escolhe (a afinidade).
   */
  titled?: boolean
  onPick: (value: string) => void
}

/**
 * A escolha de um elemento, em pílulas com o ícone e o nome (`ElementLabel`). A seta só leva o foco:
 * marcar pode fechar a seção em volta, que se completa.
 */
export function ElementPicks({ choice, pendingTarget = false, headingLevel = 5, titled = true, onPick }: ElementPicksProps) {
  const name = titled ? { title: choice.title } : { label: choice.title }
  return (
    <div data-pending-target={pendingTarget ? '' : undefined}>
      <ChoiceGroup
        {...name}
        headingLevel={headingLevel}
        counter={choice.counter}
        needsChange={choice.needsChange}
        help={choice.help ? <Callout tone="help" title="Ajuda ligada." text={choice.help} /> : undefined}
        kind="radio"
        layout="picks"
        activation="manual"
        items={choice.items.map(item => ({
          value: item.value,
          name: item.element ? <ElementLabel element={item.element} /> : item.value,
          checked: item.checked,
          disabled: item.disabled,
          reason: item.reason,
        }))}
        onToggle={onPick}
      />
    </div>
  )
}
