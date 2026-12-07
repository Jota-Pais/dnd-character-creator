import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { normalizeMinus } from '../../utils/normalizeMinus'
import { Button } from '../actions/Button'
import { cx } from '../cx'
import { LiveRegion } from '../layers/LiveRegion'
import { Field, type FieldFrameProps } from './Field'
import { INPUT_BOX } from './fieldStyles'

export interface NumberStepperFieldProps extends FieldFrameProps {
  /** O texto da caixa, como foi digitado. */
  text: string
  /** O texto novo: o digitado, com o menos normalizado, ou o número que o "−" e o "+" deixam. */
  onTextChange: (text: string) => void
  /** O número que vale agora: o texto lido e preso entre `min` e `max` por quem usa. */
  value: number
  min: number
  max: number
  /** O nome do "−" e o do "+" ("Diminuir quantidade", "Aumentar quantidade"). */
  decreaseLabel: string
  increaseLabel: string
}

/**
 * O número que se digita ou se acerta de um em um (DESIGN.md, Campos): o "−", a caixa e o "+". A
 * caixa aceita o que se digita, com o teclado numérico e o menos normalizado, e quem usa lê o número
 * com a regra dele (o rolador livre volta ao limite ao rolar). No limite, o botão se apaga e fica no
 * lugar, com o foco, e o toque não faz nada.
 *
 * O número que o "−" e o "+" deixam é dito numa região viva montada vazia ("Quantidade: 2"): o foco
 * está no botão, e a caixa muda longe dele. O digitado não é dito, para não repetir cada tecla.
 */
export function NumberStepperField({
  text,
  onTextChange,
  value,
  min,
  max,
  decreaseLabel,
  increaseLabel,
  ...frame
}: NumberStepperFieldProps) {
  const [said, setSaid] = useState({ text: '', turn: 0 })

  function step(next: number) {
    onTextChange(String(next))
    setSaid(previous => ({ text: `${frame.label}: ${next}`, turn: previous.turn + 1 }))
  }

  return (
    <Field {...frame}>
      {control => (
        <div className="flex gap-1">
          <Button aria-label={decreaseLabel} disabled={value <= min} onClick={() => step(value - 1)}>
            <Minus size={18} strokeWidth={1.75} />
          </Button>
          <input
            {...control}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={text}
            onChange={event => onTextChange(normalizeMinus(event.target.value))}
            className={cx(INPUT_BOX, 'min-w-0 flex-1 px-2 text-center')}
          />
          <Button aria-label={increaseLabel} disabled={value >= max} onClick={() => step(value + 1)}>
            <Plus size={18} strokeWidth={1.75} />
          </Button>
          <LiveRegion as="span" hidden turn={said.turn}>
            {said.text}
          </LiveRegion>
        </div>
      )}
    </Field>
  )
}
