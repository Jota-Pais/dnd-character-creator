import { Fragment } from 'react'
import { ChoiceGroup, type ChoiceItem } from '../../../../../core/ui/choice/ChoiceGroup'
import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import type { ClassChoiceView, OptionView, PickerView } from './classChoices'

/** Uma linha embaixo do nome da opção, com o tom dela. */
interface Line {
  text: string
  tone: 'detail' | 'help' | 'warning'
}

const TONE: Record<Line['tone'], string> = {
  detail: 'text-small text-ink-muted',
  // A conta da Ajuda em dourado, como a do catálogo, e sem destaque: o livro não sugere equipamento.
  help: 'text-small font-medium text-accent',
  warning: 'text-small text-warning',
}

/**
 * As linhas, uma embaixo da outra. O espaço entre elas as separa na descrição que o leitor de tela lê;
 * na grade, o espaço sozinho não aparece.
 */
function Lines({ lines }: { lines: readonly Line[] }) {
  return (
    <span className="grid justify-items-start gap-0.5">
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className={TONE[line.tone]}>{line.text}</span>
        </Fragment>
      ))}
    </span>
  )
}

const tone = (texts: readonly string[], kind: Line['tone']): Line[] => texts.map(text => ({ text, tone: kind }))

function optionItems(options: readonly OptionView[]): ChoiceItem<string>[] {
  return options.map(option => {
    // O item "se for proficiente" sem a proficiência (p. 64): a opção escolhida fica marcada, com o aviso,
    // até a troca; a outra fica travada, com o motivo.
    const stale = option.unavailable !== undefined && option.checked
    const extra = [...tone(option.help, 'help'), ...tone(stale ? [`${option.unavailable} — escolha outra opção`] : [], 'warning')]
    return {
      value: option.value,
      name: option.name,
      line: option.details.length > 0 ? <Lines lines={tone(option.details, 'detail')} /> : undefined,
      extra: extra.length > 0 ? <Lines lines={extra} /> : undefined,
      checked: option.checked,
      disabled: option.unavailable !== undefined && !option.checked,
      reason: option.checked ? undefined : option.unavailable,
    }
  })
}

function pickerItems(picker: PickerView): ChoiceItem<string>[] {
  return picker.items.map(item => {
    const extra = [...tone(item.help ? [item.help] : [], 'help'), ...tone(item.warning ? [item.warning] : [], 'warning')]
    return {
      value: item.value,
      // Na pílula, o "sem proficiência" vem ao lado do nome, e a frase inteira é o nome dela.
      name: item.meta ? (
        <span>
          {item.name} <span className="text-ink-faint">· {item.meta}</span>
        </span>
      ) : (
        item.name
      ),
      line: item.line,
      extra: extra.length > 0 ? <Lines lines={extra} /> : undefined,
      checked: item.checked,
    }
  })
}

export interface ClassChoiceSectionProps {
  choice: ClassChoiceView
  /** A escolha é o primeiro item que falta na etapa. */
  pendingTarget: boolean
  onOption: (choice: ClassChoiceView, value: string) => void
  onPick: (choice: ClassChoiceView, value: string) => void
}

/**
 * Uma escolha do equipamento inicial da classe numa seção que abre e fecha (DESIGN.md, Escolha): as
 * opções, com o que cada uma dá, e, na opção que pede, o que se escolhe dentro dela (a arma "à
 * escolha", o instrumento, o símbolo sagrado). Completa, a seção fecha com o escolhido no botão. As
 * setas só levam o foco: marcar pode fechar a seção.
 */
export function ClassChoiceSection({ choice, pendingTarget, onOption, onPick }: ClassChoiceSectionProps) {
  const { picker } = choice
  const mark = (part: 'option' | 'pick') => (pendingTarget && choice.missing === part ? '' : undefined)
  return (
    <CollapsibleChoice
      title={choice.title}
      headingLevel={4}
      counter={choice.counter}
      needsChange={choice.needsChange}
      summary={choice.summary}
      pendingTarget={pendingTarget}
      pendingInside
    >
      <div className="grid gap-4">
        {choice.options && (
          <div data-pending-target={mark('option')}>
            <ChoiceGroup
              label={choice.title}
              kind="radio"
              activation="manual"
              items={optionItems(choice.options)}
              onToggle={value => onOption(choice, value)}
            />
          </div>
        )}
        {picker && (
          <div data-pending-target={mark('pick')}>
            <ChoiceGroup
              title={picker.title}
              headingLevel={5}
              kind={picker.kind}
              layout={picker.layout}
              activation="manual"
              // O contador só na de N: na de 1, o do botão da seção já diz o que falta.
              counter={picker.kind === 'checkbox' ? picker.counter : undefined}
              // A nota vem antes da lista, que pode ser longa: por que as de duas mãos ficaram no fim.
              description={picker.note}
              limitReason={picker.limitReason}
              items={pickerItems(picker)}
              onToggle={value => onPick(choice, value)}
            />
          </div>
        )}
      </div>
    </CollapsibleChoice>
  )
}
