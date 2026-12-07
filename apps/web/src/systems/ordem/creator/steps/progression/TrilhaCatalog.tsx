import { BookOpen } from 'lucide-react'
import { IconButton } from '../../../../../core/ui/actions/IconButton'
import { ChoiceGroup, type ChoiceItem } from '../../../../../core/ui/choice/ChoiceGroup'
import { Callout } from '../../../../../core/ui/content/Callout'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { withPeriod } from '../common/powerOption'
import type { TrilhaOptionView, TrilhaView } from './trilhaView'

/**
 * O que a trilha dá, embaixo da linha dela (playtest F8 e F28): o requisito e cada habilidade com o
 * NEX, cortada em duas linhas. A que o NEX da ficha ainda não alcança vem mais apagada.
 */
function TrilhaGains({ option }: { option: TrilhaOptionView }) {
  return (
    <span className="grid gap-1">
      {option.requirement && <span className="text-meta text-ink-faint">Requisito: {withPeriod(option.requirement)}</span>}{' '}
      {option.features.map(feature => (
        <span
          key={feature.nex}
          data-later={feature.reached ? undefined : ''}
          className="line-clamp-2 text-small text-ink-muted data-later:text-ink-faint"
        >
          <b className="font-semibold">NEX {feature.nex}% · {feature.name}.</b> {feature.text}{' '}
        </span>
      ))}
    </span>
  )
}

export interface TrilhaOptionsProps {
  /** O nome da lista para o leitor de tela: quem está em cima já diz o que se escolhe. */
  label: string
  options: readonly TrilhaOptionView[]
  /** A lista chegou por um toque (o "Trocar de trilha"): o foco vai à marcada. */
  autoFocus: boolean
  onPick: (trilhaId: string) => void
  onRead: (trilhaId: string) => void
}

/**
 * A lista das trilhas: o nome, o que a trilha é, o requisito e as habilidades, com o "Ler" do texto
 * inteiro ao lado. A que falta o requisito fica apagada, com o motivo à vista. A seta só leva o foco:
 * marcar troca a lista pela trilha escolhida.
 */
export function TrilhaOptions({ label, options, autoFocus, onPick, onRead }: TrilhaOptionsProps) {
  const items: ChoiceItem<string>[] = options.map(option => ({
    value: option.value,
    name: option.name,
    line: option.line ? <span className="line-clamp-2">{option.line}</span> : undefined,
    extra: option.requirement || option.features.length > 0 ? <TrilhaGains option={option} /> : undefined,
    checked: option.checked,
    disabled: option.disabled,
    reason: option.reason,
    end: (
      <IconButton label={`Ler ${option.name}`} aria-haspopup="dialog" onClick={() => onRead(option.value)}>
        <BookOpen size={22} strokeWidth={1.75} />
      </IconButton>
    ),
  }))
  return <ChoiceGroup label={label} kind="radio" activation="manual" autoFocus={autoFocus} items={items} onToggle={onPick} />
}

export interface TrilhaCatalogProps {
  view: TrilhaView
  /** A trilha é o primeiro item que falta: o "Resolver agora" traz o foco à lista. */
  pendingTarget: boolean
  autoFocus: boolean
  onPick: (trilhaId: string) => void
  onRead: (trilhaId: string) => void
}

/** O catálogo das trilhas da classe, com o pedido da etapa em cima e a Ajuda ligada. */
export function TrilhaCatalog({ view, pendingTarget, autoFocus, onPick, onRead }: TrilhaCatalogProps) {
  return (
    <>
      <StepIntro title="Escolha a trilha" lead={view.lead} />
      {view.help && <Callout tone="help" title="Ajuda ligada." text={view.help} />}
      <div data-pending-target={pendingTarget ? '' : undefined}>
        <TrilhaOptions label="Trilhas" options={view.options} autoFocus={autoFocus} onPick={onPick} onRead={onRead} />
      </div>
    </>
  )
}
