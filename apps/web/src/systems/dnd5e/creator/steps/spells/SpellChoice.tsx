import { useId } from 'react'
import { BookOpen } from 'lucide-react'
import { IconButton } from '../../../../../core/ui/actions/IconButton'
import { ChoiceGroup, type ChoiceItem } from '../../../../../core/ui/choice/ChoiceGroup'
import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import { describeChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import { Badge } from '../../../../../core/ui/content/Badge'
import { Callout } from '../../../../../core/ui/content/Callout'
import { SearchPicker, type SearchTexts } from '../../../../../core/ui/creator/SearchPicker'
import type { StepOption } from '../../../../../core/ui/creator/stepOption'
import type { SpellGroup } from './spellGroups'

const SEARCH_TEXTS: SearchTexts = {
  label: 'Buscar magia',
  hint: 'Pelo nome, pelo nível ("2º nível") ou pela escola ("evocação").',
  found: count => (count === 0 ? 'Nenhuma magia encontrada.' : count === 1 ? '1 magia encontrada.' : `${count} magias encontradas.`),
  more: count => `${count === 1 ? 'Mais 1 magia' : `Mais ${count} magias`}: busque pelo nome, pelo nível ou pela escola.`,
}

interface SpellOptionsProps {
  group: SpellGroup
  onToggle: (value: string) => void
  /** Abre a folha com o texto da magia. */
  onRead: (spellId: string) => void
}

/**
 * As opções para o grupo: embaixo da linha, o que a magia faz (a primeira frase do livro) e, com a
 * Ajuda, o selo; ao lado, fora do botão que marca, o "Ler", que abre o texto inteiro.
 */
function toItems(group: SpellGroup, shown: readonly StepOption[], onRead: (spellId: string) => void): ChoiceItem<string>[] {
  const byValue = new Map(group.options.map(option => [option.value, option]))
  return shown.map(item => {
    const option = byValue.get(item.value)
    const spellId = option?.spellId
    return {
      value: item.value,
      name: item.name,
      line: item.line,
      extra:
        item.note || option?.badge ? (
          <span className="grid justify-items-start gap-1">
            {item.note && <span className="line-clamp-2 text-meta text-ink-faint">{item.note}</span>}{' '}
            {option?.badge && <Badge tone="suggested">{option.badge}</Badge>}
          </span>
        ) : undefined,
      checked: item.checked,
      disabled: item.disabled,
      reason: item.reason,
      suggested: option?.suggested,
      end: spellId ? (
        <IconButton label={`Ler ${item.name}`} aria-haspopup="dialog" onClick={() => onRead(spellId)}>
          <BookOpen size={22} strokeWidth={1.75} />
        </IconButton>
      ) : undefined,
    }
  })
}

/**
 * A lista de uma escolha: com a busca quando é longa (as magias do mago), sem ela quando cabe na
 * tela. O limite do toque é o do grupo; o estado, quem mostra é o título da seção.
 */
function SpellOptions({ group, onToggle, onRead }: SpellOptionsProps) {
  const shared = {
    label: group.label,
    description: group.description ?? undefined,
    help: group.help ? <Callout tone="help" title="Ajuda ligada." text={group.help} /> : undefined,
    kind: group.kind,
    // Marcar pode fechar a seção: as setas só levam o foco, e quem marca é o toque.
    activation: 'manual' as const,
    counter: { chosen: group.chosen.length, total: group.limit },
    needsChange: group.needsChange,
    limitReason: group.limitReason,
  }
  if (group.search) {
    return (
      <SearchPicker
        {...shared}
        options={group.options}
        onToggle={onToggle}
        texts={SEARCH_TEXTS}
        limit={Infinity}
        toItems={shown => toItems(group, shown, onRead)}
      />
    )
  }
  return <ChoiceGroup {...shared} layout="list" items={toItems(group, group.options, onRead)} onToggle={onToggle} />
}

export interface SpellChoiceProps extends SpellOptionsProps {
  /** O grupo é o primeiro item que falta na etapa. */
  pendingTarget: boolean
}

/**
 * Uma escolha da etapa numa seção que abre e fecha (DESIGN.md, Escolha), com o estado e, fechada, o
 * escolhido. A que falta começa aberta, e completá-la a fecha, com o foco no botão dela.
 */
export function SpellChoice({ group, pendingTarget, onToggle, onRead }: SpellChoiceProps) {
  if (group.open) return <OpenSpellChoice group={group} pendingTarget={pendingTarget} onToggle={onToggle} onRead={onRead} />
  return (
    <CollapsibleChoice
      title={group.title}
      meta={group.meta ?? undefined}
      headingLevel={4}
      counter={group.counter}
      needsChange={group.needsChange}
      summary={group.summary}
      pendingTarget={pendingTarget}
    >
      <SpellOptions group={group} onToggle={onToggle} onRead={onRead} />
    </CollapsibleChoice>
  )
}

/**
 * As magias preparadas: a seção fica aberta, porque a primeira já basta à ficha (o mínimo é 1) e a
 * seção que fechasse nela esconderia as outras que a pessoa pode preparar. O estado fica ao lado do
 * título, como no grupo que abre e fecha.
 */
function OpenSpellChoice({ group, pendingTarget, onToggle, onRead }: SpellChoiceProps) {
  const id = useId()
  const status = describeChoiceCounter(group.counter, group.needsChange)
  return (
    <section aria-labelledby={id} data-pending-target={pendingTarget ? '' : undefined} className="grid gap-2.5 border-t border-line pt-3">
      <div className="flex items-baseline justify-between gap-2">
        <h4 id={id} className="font-sans text-body font-semibold text-ink">
          {group.title}
        </h4>
        <span data-state={status.state} className="ml-auto text-meta font-semibold whitespace-nowrap text-warning tabular-nums data-[state=done]:text-success">
          {status.text}
        </span>
      </div>
      <SpellOptions group={group} onToggle={onToggle} onRead={onRead} />
    </section>
  )
}
