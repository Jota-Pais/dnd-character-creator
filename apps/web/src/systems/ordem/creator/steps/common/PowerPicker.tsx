import type { ReactNode } from 'react'
import { BookOpen } from 'lucide-react'
import { IconButton } from '../../../../../core/ui/actions/IconButton'
import type { ChoiceCounter } from '../../../../../core/ui/choice/choiceCounter'
import type { ChoiceItem } from '../../../../../core/ui/choice/ChoiceGroup'
import { SearchPicker, type SearchTexts } from '../../../../../core/ui/creator/SearchPicker'
import type { StepOption } from '../../../../../core/ui/creator/stepOption'

/** Uma opção da lista de poderes: a `line` é o que a busca procura; a tela mostra o texto cortado. */
export interface PickerOption extends StepOption {
  /** O texto do poder, em duas linhas na lista; o "Ler" mostra o inteiro. */
  text: string
  /** O que vem embaixo do texto: o elemento, a classe, o pré-requisito, a 2ª escolha. */
  extra?: ReactNode
}

/** O título à vista, com o contador, quando nada em cima diz o que a lista escolhe. */
export interface PickerHeading {
  title: string
  counter: ChoiceCounter
  /** A marcada não vale (o poder que o app não conhece, o da própria classe): o contador diz "trocar". */
  needsChange?: boolean
  level: 4 | 5
}

export interface PowerPickerProps {
  /** O nome do grupo para o leitor de tela: quem está em cima (a seção, o título) já diz o que se escolhe. */
  label: string
  /** O título à vista no lugar do nome só para o leitor de tela (o poder de outra classe, dentro da Expansão). */
  heading?: PickerHeading
  options: readonly PickerOption[]
  texts: SearchTexts
  /** O item que falta da etapa: o "Resolver agora" traz o foco às opções. */
  pendingTarget: boolean
  /** A lista chegou por um toque (o "Trocar de poder"): o foco vai à marcada. */
  autoFocus: boolean
  onPick: (value: string) => void
  onRead: (value: string) => void
}

/**
 * A escolha de um poder numa lista longa (os poderes de classe, os paranormais, os de outra classe):
 * a busca em cima, o texto em duas linhas, o motivo do bloqueio à vista e o "Ler", que abre o texto
 * inteiro numa folha. A seta só leva o foco: marcar troca a tela pelo escolhido.
 */
export function PowerPicker({ label, heading, options, texts, pendingTarget, autoFocus, onPick, onRead }: PowerPickerProps) {
  const byValue = new Map(options.map(option => [option.value, option]))
  const toItems = (shown: readonly StepOption[]): ChoiceItem<string>[] =>
    shown.flatMap(item => {
      const option = byValue.get(item.value)
      if (!option) return []
      return [{
        value: option.value,
        name: option.name,
        line: option.text ? <span className="line-clamp-2">{option.text}</span> : undefined,
        extra: option.extra,
        checked: option.checked,
        disabled: option.disabled,
        reason: option.reason,
        end: option.text ? (
          <IconButton label={`Ler ${option.name}`} aria-haspopup="dialog" onClick={() => onRead(option.value)}>
            <BookOpen size={22} strokeWidth={1.75} />
          </IconButton>
        ) : undefined,
      }]
    })
  const name = heading
    ? { title: heading.title, headingLevel: heading.level, counter: heading.counter, needsChange: heading.needsChange }
    : { label }

  return (
    <div data-pending-target={pendingTarget ? '' : undefined}>
      <SearchPicker
        {...name}
        kind="radio"
        activation="manual"
        autoFocus={autoFocus}
        limit={Infinity}
        options={options}
        texts={texts}
        toItems={toItems}
        onToggle={onPick}
      />
    </div>
  )
}
