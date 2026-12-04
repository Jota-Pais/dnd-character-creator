import { ChoiceGroup, type ChoiceItem } from '../../../../../core/ui/choice/ChoiceGroup'
import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import { Callout } from '../../../../../core/ui/content/Callout'
import { StepSection } from '../common/StepSection'
import { isBlockPending, type ClassChoiceBlock } from './classChoiceBlocks'

export interface ClassChoicesProps {
  layout: 'flat' | 'levels'
  blocks: ClassChoiceBlock[]
  onPick: (block: ClassChoiceBlock, value: string) => void
}

/** As opções de uma escolha, com o que a subclasse dá e o pré-requisito embaixo da linha. */
function toItems(block: ClassChoiceBlock): ChoiceItem<string>[] {
  return block.options.map(option => ({
    value: option.value,
    name: option.name,
    line: option.line,
    extra: option.note ? <span className="text-meta text-ink-faint">{option.note}</span> : undefined,
    checked: option.checked,
    disabled: option.disabled,
    reason: option.reason,
  }))
}

/** A faixa da Ajuda ligada de uma escolha (o Estilo de Luta: o livro não sugere). */
function helpOf(block: ClassChoiceBlock) {
  return block.help ? <Callout tone="help" title="Ajuda ligada." text={block.help} /> : undefined
}

/**
 * As escolhas que a classe abre (fluxos F2 e F3). No 1º nível de uma classe só, cada uma com o título
 * à vista, como no protótipo. Acima disso, "Escolhas por nível": uma seção que abre e fecha por
 * escolha, com o nível, o contador e o escolhido; a que falta começa aberta, e a que se completa
 * fecha sozinha. As setas só levam o foco: marcar fecha a seção, ou pergunta antes de apagar.
 */
export function ClassChoices({ layout, blocks, onPick }: ClassChoicesProps) {
  if (blocks.length === 0) return null
  // O "Resolver agora" da folha "Falta nesta etapa" leva o foco à primeira que falta.
  const firstPending = blocks.find(isBlockPending)?.key

  if (layout === 'flat') {
    return blocks.map(block => (
      <div key={block.key} data-pending-target={block.key === firstPending ? '' : undefined}>
        <ChoiceGroup
          title={block.title}
          counter={block.counter}
          needsChange={block.needsChange}
          description={block.description}
          help={helpOf(block)}
          kind={block.kind}
          activation="manual"
          limitReason={block.limitReason}
          items={toItems(block)}
          onToggle={value => onPick(block, value)}
        />
      </div>
    ))
  }

  return (
    <StepSection title="Escolhas por nível">
      {blocks.map(block => (
        <CollapsibleChoice
          key={block.key}
          title={block.title}
          meta={`${block.level}º nível`}
          headingLevel={4}
          counter={block.counter}
          needsChange={block.needsChange}
          summary={block.summary}
          pendingTarget={block.key === firstPending}
        >
          <ChoiceGroup
            label={block.title}
            counter={block.counter}
            description={block.description}
            help={helpOf(block)}
            kind={block.kind}
            activation="manual"
            limitReason={block.limitReason}
            items={toItems(block)}
            onToggle={value => onPick(block, value)}
          />
        </CollapsibleChoice>
      ))}
    </StepSection>
  )
}
