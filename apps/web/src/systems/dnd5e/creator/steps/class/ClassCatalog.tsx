import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import { Badge } from '../../../../../core/ui/content/Badge'
import { Callout } from '../../../../../core/ui/content/Callout'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import type { ClassCatalogItem } from './useClassStepView'

export interface ClassCatalogProps {
  items: ClassCatalogItem[]
  /** A classe da ficha, marcada na lista que o "Trocar de classe" abre. */
  chosen: string | null
  help: boolean
  /** A etapa tem o que falta: a lista é o item do "Resolver agora". */
  pending: boolean
  /** A lista chegou por um toque (o "Trocar de classe"): o foco vai à classe marcada. */
  autoFocus: boolean
  onPick: (classId: string) => void
}

/**
 * A lista das classes (o protótipo, sClasse; fluxos F2, passo 3): sem selo, com a linha de onde fica
 * a Ajuda; com ela ligada, as mais simples para quem nunca jogou vêm primeiro, destacadas. Tocar numa
 * mostra só ela (`ClassFocus`), e a seta só leva o foco: marcar troca a tela.
 */
export function ClassCatalog({ items, chosen, help, pending, autoFocus, onPick }: ClassCatalogProps) {
  return (
    <>
      <StepIntro title="Escolha a classe" lead="A classe define o que você faz no grupo e como luta." />
      {help ? (
        <Callout
          tone="help"
          title="Ajuda ligada."
          text="As classes destacadas são as mais simples para quem nunca jogou. Toque numa para ver tudo o que ela faz."
        />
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
          items={items.map(item => ({
            value: item.id,
            name: item.name,
            line: item.line,
            checked: item.id === chosen,
            suggested: item.suggested,
            extra: item.suggested ? <Badge tone="suggested">Boa para começar</Badge> : undefined,
          }))}
          onToggle={onPick}
        />
      </div>
    </>
  )
}
