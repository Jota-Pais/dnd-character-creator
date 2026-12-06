import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import { Callout } from '../../../../../core/ui/content/Callout'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { toMarkedItems } from '../../../../../core/ui/creator/markedItems'
import type { BackgroundCatalogView } from './useBackgroundStepView'

export interface BackgroundCatalogProps {
  catalog: BackgroundCatalogView
  /** O antecedente da ficha, marcado na lista que o "Trocar de antecedente" abre. */
  chosen: string | null
  /** A etapa tem o que falta: a lista é o item do "Resolver agora". */
  pending: boolean
  /** A lista chegou por um toque (o "Trocar de antecedente"): o foco vai ao antecedente marcado. */
  autoFocus: boolean
  onPick: (backgroundId: string) => void
}

/**
 * A lista dos antecedentes (o protótipo, sAntecedente; fluxos F2, passo 5), cada um com as perícias
 * que dá. Com a Ajuda ligada e a classe, o que o livro sugere para ela vem primeiro, com o selo.
 * Tocar num mostra só ele; a seta só leva o foco.
 */
export function BackgroundCatalog({ catalog, chosen, pending, autoFocus, onPick }: BackgroundCatalogProps) {
  return (
    <>
      <StepIntro
        title="Escolha o antecedente"
        lead="O que você fazia antes da aventura: dá perícias, ferramentas ou idiomas e uma característica."
      />
      {catalog.help && <Callout tone="help" title="Ajuda ligada." text={catalog.help} />}
      {/* O "Resolver agora" da folha "Falta nesta etapa" traz o foco para cá. */}
      <div data-pending-target={pending ? '' : undefined}>
        <ChoiceGroup
          label="Antecedentes"
          kind="radio"
          activation="manual"
          autoFocus={autoFocus}
          items={toMarkedItems(catalog.items.map(item => ({ ...item, value: item.id, checked: item.id === chosen, fit: null })))}
          onToggle={onPick}
        />
      </div>
    </>
  )
}
