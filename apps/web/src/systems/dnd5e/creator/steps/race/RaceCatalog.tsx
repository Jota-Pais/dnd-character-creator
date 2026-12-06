import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import { Callout } from '../../../../../core/ui/content/Callout'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { toMarkedItems } from '../../../../../core/ui/creator/markedItems'
import type { RaceCatalogView } from './useRaceStepView'

export interface RaceCatalogProps {
  catalog: RaceCatalogView
  /** A raça da ficha, marcada na lista que o "Trocar de raça" abre. */
  chosen: string | null
  /** A etapa tem o que falta: a lista é o item do "Resolver agora". */
  pending: boolean
  /** A lista chegou por um toque (o "Trocar de raça"): o foco vai à raça marcada. */
  autoFocus: boolean
  onPick: (raceId: string) => void
}

/**
 * A lista das raças (o protótipo, sRaca; fluxos F2, passo 4). Com a Ajuda ligada, a faixa diz o
 * critério, e cada raça, o que soma nos atributos da classe (ou, sem a classe, as mais simples para
 * começar vêm primeiro, com o selo). Tocar numa mostra só ela; a seta só leva o foco.
 */
export function RaceCatalog({ catalog, chosen, pending, autoFocus, onPick }: RaceCatalogProps) {
  return (
    <>
      <StepIntro title="Escolha a raça" lead="A raça dá bônus de atributo, deslocamento e traços de nascença." />
      {catalog.help && <Callout tone="help" title="Ajuda ligada." text={catalog.help} />}
      {/* O "Resolver agora" da folha "Falta nesta etapa" traz o foco para cá. */}
      <div data-pending-target={pending ? '' : undefined}>
        <ChoiceGroup
          label="Raças"
          kind="radio"
          activation="manual"
          autoFocus={autoFocus}
          items={toMarkedItems(catalog.items.map(item => ({ ...item, value: item.id, checked: item.id === chosen })))}
          onToggle={onPick}
        />
      </div>
    </>
  )
}
