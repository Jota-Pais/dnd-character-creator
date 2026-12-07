import { Button } from '../../../../../core/ui/actions/Button'
import { ChoiceFocus } from '../../../../../core/ui/choice/ChoiceFocus'
import { Callout } from '../../../../../core/ui/content/Callout'
import { Note } from '../../../../../core/ui/content/Note'
import { ElementPicks } from '../common/ElementPicks'
import { PowerPicker, type PickerOption } from '../common/PowerPicker'
import { powerReading, withPeriod, type PowerOptionView } from '../common/powerOption'
import type { ReadingView } from '../common/reading'
import { CLASS_POWER_SEARCH } from '../common/powerSearch'
import type { PowerSlotView } from './powerView'

/** A opção para o seletor: o pré-requisito do livro embaixo do texto. */
function toPickerOption(option: PowerOptionView): PickerOption {
  return { ...option, extra: option.note ? <span className="text-meta text-ink-faint">{option.note}</span> : undefined }
}

export interface PowerChoiceProps {
  view: PowerSlotView
  /** O nome da lista para o leitor de tela ("Poderes de Combatente do NEX 15%"). */
  label: string
  /** O "Trocar de poder" voltou à lista. */
  browsing: boolean
  /** A lista e o escolhido trocaram de lugar por um toque: o foco vai ao que entrou. */
  moved: boolean
  /** O espaço é o item que falta: o "Resolver agora" vai ao ponto exato dele. */
  pendingTarget: boolean
  onBrowse: () => void
  onPick: (powerId: string) => void
  onElement: (value: string) => void
  onRead: (reading: ReadingView) => void
}

/**
 * O poder de classe de um espaço (ou da Versatilidade): a lista dos poderes da classe, com a busca, o
 * motivo de cada bloqueio à vista e o "Ler"; escolhido, só ele (o protótipo: "escolheu, vê só o
 * escolhido"), com o texto inteiro, o "Trocar de poder", o aviso de quando ele não vale aqui, o
 * elemento que ele pede e onde fica a escolha que ele abre em outra etapa.
 */
export function PowerChoice({ view, label, browsing, moved, pendingTarget, onBrowse, onPick, onElement, onRead }: PowerChoiceProps) {
  const { chosen } = view
  if (!chosen || browsing) {
    const read = (powerId: string) => {
      const option = view.options.find(item => item.value === powerId)
      if (option) onRead(powerReading(option.name, option.text, option.prerequisite))
    }
    return (
      <div className="grid gap-3">
        {view.help && <Callout tone="help" title="Ajuda ligada." text={view.help} />}
        <PowerPicker
          label={label}
          options={view.options.map(toPickerOption)}
          texts={CLASS_POWER_SEARCH}
          pendingTarget={pendingTarget}
          autoFocus={browsing && moved}
          onPick={onPick}
          onRead={read}
        />
      </div>
    )
  }

  const target = pendingTarget ? view.pending : null
  return (
    <ChoiceFocus name={chosen.name} changeLabel="Trocar de poder" onChange={onBrowse} headingLevel={5} size="heading" autoFocus={moved}>
      {chosen.issue && (
        <div data-pending-target={target === 'issue' ? '' : undefined}>
          <Callout title="Este poder não vale aqui." text={chosen.issue}>
            <div>
              <Button onClick={onBrowse}>Escolher outro poder</Button>
            </div>
          </Callout>
        </div>
      )}
      {chosen.prerequisite && <p className="font-sans text-meta text-ink-faint">Pré-requisito: {withPeriod(chosen.prerequisite)}</p>}
      <p className="font-sans text-small text-ink-muted">{chosen.text}</p>
      {view.help && <Callout tone="help" title="Ajuda ligada." text={view.help} />}
      {chosen.element && <ElementPicks choice={chosen.element} pendingTarget={target === 'element'} onPick={onElement} />}
      {chosen.elsewhere && <Note>{chosen.elsewhere}</Note>}
    </ChoiceFocus>
  )
}
