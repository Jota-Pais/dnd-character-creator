import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import { Callout } from '../../../../../core/ui/content/Callout'
import { toChoiceItems } from '../../../../../core/ui/creator/choiceItems'
import { SpellPicker } from '../common/SpellPicker'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import { isBlockPending, type ClassChoiceBlock } from './classChoiceBlocks'

export interface ClassChoicesProps {
  layout: 'flat' | 'levels'
  /** O título das escolhas por nível: "Escolhas por nível" ou, na multiclasse, de qual classe são. */
  title: string
  blocks: ClassChoiceBlock[]
  onPick: (block: ClassChoiceBlock, value: string) => void
}

/** A faixa da Ajuda ligada de uma escolha (o Estilo de Luta: o livro não sugere). */
function helpOf(block: ClassChoiceBlock) {
  return block.help ? <Callout tone="help" title="Ajuda ligada." text={block.help} /> : undefined
}

/**
 * Uma escolha: o grupo de escolha ou, na lista longa das magias, o mesmo grupo com a busca. Com
 * `title`, o título e o contador à vista; com `label`, só o nome, porque a seção que abre já os diz.
 */
function BlockChoice({ block, name, onPick }: {
  block: ClassChoiceBlock
  name: { title: string } | { label: string }
  onPick: ClassChoicesProps['onPick']
}) {
  const group = {
    ...name,
    counter: block.counter,
    needsChange: block.needsChange,
    description: block.description,
    help: helpOf(block),
    kind: block.kind,
    activation: 'manual' as const,
    limitReason: block.limitReason,
    onToggle: (value: string) => onPick(block, value),
  }
  return block.picker === 'spells' ? (
    <SpellPicker {...group} options={block.options} />
  ) : (
    <ChoiceGroup {...group} items={toChoiceItems(block.options)} />
  )
}

/**
 * As escolhas que uma classe da ficha abre (fluxos F2 e F3). No 1º nível de uma classe só, cada uma
 * com o título à vista, como no protótipo. Acima disso, "Escolhas por nível" (na multiclasse, uma
 * lista por classe, com o nome dela no título): uma seção que abre e fecha por escolha, com o nível,
 * o contador e o escolhido; a que falta começa aberta, e a que se completa fecha sozinha. As setas só
 * levam o foco: marcar fecha a seção, ou pergunta antes de apagar.
 */
export function ClassChoices({ layout, title, blocks, onPick }: ClassChoicesProps) {
  if (blocks.length === 0) return null
  // O "Resolver agora" da folha "Falta nesta etapa" leva o foco à primeira que falta.
  const firstPending = blocks.find(isBlockPending)?.key

  if (layout === 'flat') {
    return blocks.map(block => (
      <div key={block.key} data-pending-target={block.key === firstPending ? '' : undefined}>
        <BlockChoice block={block} name={{ title: block.title }} onPick={onPick} />
      </div>
    ))
  }

  return (
    <StepSection title={title}>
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
          <BlockChoice block={block} name={{ label: block.title }} onPick={onPick} />
        </CollapsibleChoice>
      ))}
    </StepSection>
  )
}
