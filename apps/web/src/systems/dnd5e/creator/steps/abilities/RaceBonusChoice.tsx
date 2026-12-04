import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import { Callout } from '../../../../../core/ui/content/Callout'
import type { RaceBonusView } from './useAbilitiesStepView'

/**
 * O bônus de atributo à escolha da raça (o meio-elfo, o humano variante), em pílulas, com o contador.
 * Com a Ajuda, os atributos que a Construção Rápida da classe põe em primeiro e em segundo ficam em
 * destaque.
 */
export function RaceBonusChoice({ bonus, pending, onToggle }: { bonus: RaceBonusView; pending: boolean; onToggle: (ability: AbilityScore) => void }) {
  return (
    <div data-pending-target={pending ? '' : undefined}>
      <ChoiceGroup
        title={bonus.title}
        counter={bonus.counter}
        kind={bonus.kind}
        layout="picks"
        limitReason={bonus.kind === 'checkbox' ? `Já são ${bonus.count}: desmarque um para trocar.` : undefined}
        help={bonus.help ? <Callout tone="help" title="Ajuda ligada." text={bonus.help} /> : undefined}
        items={bonus.items}
        onToggle={onToggle}
      />
    </div>
  )
}
