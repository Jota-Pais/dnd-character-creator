import { useId, useState, type ReactNode, type Ref } from 'react'
import { blockWhenDisabled } from '../actions/disabledClick'
import { cx } from '../cx'
import { ChoiceMarker, type ChoiceKind } from './ChoiceMarker'

export interface OptionProps {
  kind: ChoiceKind
  checked: boolean
  /** O toque: quem usa decide o que ele faz (marcar, trocar a marcada, desmarcar), pelo `toggleChoice`. */
  onToggle: () => void
  /** O nome da opção, e só ele: é o nome que o leitor de tela diz. */
  name: ReactNode
  /** A linha embaixo do nome: o que a opção é. Vai na descrição. */
  line?: ReactNode
  /** O que vem depois da linha (a dica da Ajuda, um selo). Vai na descrição. */
  extra?: ReactNode
  /** Bloqueada: focável, anunciada e sem efeito. O motivo vai em `reason`. */
  disabled?: boolean
  /** O motivo do bloqueio, ou o aviso da escolha, à vista embaixo da opção e na descrição dela. */
  reason?: ReactNode
  /** O id de um texto de fora que também descreve a opção (a linha do limite, no `ChoiceGroup`). */
  describedBy?: string
  /**
   * O que fica ao lado, fora do botão: o botão de ícone que abre o texto inteiro da opção (o "Ler"
   * de cada magia, na etapa Magias). Não entra no nome nem na descrição da opção, e o toque nele não
   * marca nada.
   */
  end?: ReactNode
  /** A opção que a Ajuda sugere: a borda de 2 px e o fundo dourado. Só com a Ajuda ligada. */
  suggested?: boolean
  /** O do grupo de rádio (só o marcado recebe o Tab); quem passa é o `ChoiceGroup`. */
  tabIndex?: number
  buttonRef?: Ref<HTMLButtonElement>
}

/**
 * A opção (DESIGN.md, Escolha): a linha inteira é o controle, `role="radio"` ou `role="checkbox"`,
 * com o marcador, o nome e uma linha. O motivo do bloqueio fica fora do botão, que se apaga: lido
 * por cima de um botão apagado, ele perderia o contraste. O que fica ao lado (`end`) também fica
 * fora: botão dentro de botão não é controle que o leitor de tela alcance.
 */
export function Option({
  kind,
  checked,
  onToggle,
  name,
  line,
  extra,
  disabled = false,
  reason,
  describedBy: outside,
  end,
  suggested = false,
  tabIndex,
  buttonRef,
}: OptionProps) {
  const id = useId()
  const [lit, setLit] = useState(false)
  const describedBy = [line != null && `${id}-linha`, extra != null && `${id}-extra`, reason != null && `${id}-motivo`, outside].filter(Boolean).join(' ')
  const control = (
    <button
      ref={buttonRef}
      type="button"
      role={kind}
      aria-checked={checked}
      aria-labelledby={`${id}-nome`}
      aria-describedby={describedBy || undefined}
      aria-disabled={disabled || undefined}
      data-suggested={suggested || undefined}
      data-lit={lit || undefined}
      tabIndex={tabIndex}
      onClick={blockWhenDisabled(disabled, () => {
        if (!checked) setLit(true)
        onToggle()
      })}
      onAnimationEnd={() => setLit(false)}
      className={cx(
        'group/choice flex w-full items-start gap-3 rounded-card border border-line bg-surface px-3.5 py-3 text-left font-sans text-body text-ink',
        'not-aria-disabled:not-aria-checked:hover:border-line-strong aria-checked:border-accent',
        'data-suggested:border-2 data-suggested:border-accent',
        'data-suggested:bg-[image:linear-gradient(var(--color-accent-soft),var(--color-accent-soft))]',
        'aria-disabled:cursor-default aria-disabled:opacity-50',
        // Com o botão ao lado, a opção divide a linha com ele e encolhe.
        end != null && 'min-w-0 flex-1',
      )}
    >
      <ChoiceMarker kind={kind} className="mt-0.5" />
      <span className="grid min-w-0 gap-0.5">
        <span id={`${id}-nome`} className="font-semibold">
          {name}
        </span>
        {line != null && (
          <span id={`${id}-linha`} className="text-small text-ink-muted">
            {line}
          </span>
        )}
        {extra != null && (
          <span id={`${id}-extra`} className="justify-self-start">
            {extra}
          </span>
        )}
      </span>
    </button>
  )
  return (
    <div className="grid gap-1">
      {end != null ? (
        <div className="flex items-center gap-1">
          {control}
          {end}
        </div>
      ) : (
        control
      )}
      {reason != null && (
        <p id={`${id}-motivo`} className="px-3.5 font-sans text-meta text-ink-muted">
          {reason}
        </p>
      )}
    </div>
  )
}
