import type { ComponentProps, ReactNode } from 'react'
import { cx } from '../cx'
import { Field, type FieldFrameProps } from './Field'
import { INPUT_BOX } from './fieldStyles'

type InputProps = Omit<ComponentProps<'input'>, 'type' | 'value' | 'onChange' | 'id' | 'children' | 'className' | 'aria-describedby'>

export interface TextFieldProps extends InputProps, FieldFrameProps {
  value: string
  onValueChange: (value: string) => void
  type?: 'text' | 'email' | 'password' | 'url' | 'tel'
  /** O que vem ao lado da caixa, como o "Mostrar" da senha. */
  end?: ReactNode
}

/** O campo de texto (DESIGN.md, Campos): 48 px, o rótulo à vista, a dica e o erro na moldura. */
export function TextField({
  value,
  onValueChange,
  type = 'text',
  end,
  label,
  hint,
  error,
  errorKey,
  id,
  'aria-describedby': describedBy,
  className,
  ...rest
}: TextFieldProps) {
  return (
    <Field label={label} hint={hint} error={error} errorKey={errorKey} id={id} aria-describedby={describedBy} className={className}>
      {control => {
        const input = (
          <input
            {...rest}
            {...control}
            type={type}
            value={value}
            onChange={event => onValueChange(event.target.value)}
            className={cx(INPUT_BOX, 'px-3.5', end != null && 'min-w-0 flex-1')}
          />
        )
        return end != null ? (
          <div className="flex gap-2">
            {input}
            {end}
          </div>
        ) : (
          input
        )
      }}
    </Field>
  )
}
