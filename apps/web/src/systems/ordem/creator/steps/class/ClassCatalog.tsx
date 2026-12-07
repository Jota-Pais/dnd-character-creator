import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import { Callout } from '../../../../../core/ui/content/Callout'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { toMarkedItems } from '../../../../../core/ui/creator/markedItems'
import type { ClassCatalogView } from './useClassStepView'

export interface ClassCatalogProps {
  catalog: ClassCatalogView
  /** A classe da ficha, marcada na lista que o "Trocar de classe" abre. */
  chosen: string | null
  /** A etapa tem o que falta: a lista é o item do "Resolver agora". */
  pending: boolean
  /** A lista chegou por um toque (o "Trocar de classe"): o foco vai à classe marcada. */
  autoFocus: boolean
  onPick: (classId: string) => void
}

/**
 * A lista das três classes, cada uma com o papel dela, sem selo. Com a Ajuda desligada, a linha de onde
 * ela fica (só nesta etapa); ligada, os PV e os PE de cada classe pelos atributos da ficha. Tocar numa
 * mostra só ela, e a seta só leva o foco.
 */
export function ClassCatalog({ catalog, chosen, pending, autoFocus, onPick }: ClassCatalogProps) {
  return (
    <>
      <StepIntro title="Escolha a classe" lead="A classe define o seu treinamento na Ordem: os PV, os PE, a Sanidade e as habilidades." />
      {catalog.unknown && (
        <Callout title="Classe desconhecida." text={`A ficha guarda a classe "${catalog.unknown}", que este app não conhece: escolha uma da lista.`} />
      )}
      {catalog.help ? (
        <Callout tone="help" title="Ajuda ligada." text={catalog.help} />
      ) : (
        <p className="text-meta text-ink-faint">Primeira vez jogando? Toque em Ajuda, no topo.</p>
      )}
      {/* O "Resolver agora" da folha "Falta nesta etapa" traz o foco para cá. */}
      <div data-pending-target={pending ? '' : undefined}>
        <ChoiceGroup
          label="Classes"
          kind="radio"
          activation="manual"
          autoFocus={autoFocus}
          items={toMarkedItems(
            catalog.items.map(item => ({
              value: item.id,
              name: item.name,
              line: item.line,
              checked: item.id === chosen,
              suggested: false,
              badge: null,
              fit: item.fit,
            })),
          )}
          onToggle={onPick}
        />
      </div>
    </>
  )
}
