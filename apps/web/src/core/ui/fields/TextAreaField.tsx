import type { ComponentProps } from 'react'
import { cx } from '../cx'
import { Field, type FieldFrameProps } from './Field'
import { FIELD_BOX } from './fieldStyles'

type TextAreaProps = Omit<ComponentProps<'textarea'>, 'value' | 'onChange' | 'id' | 'children' | 'className' | 'aria-describedby'>

export interface TextAreaFieldProps extends TextAreaProps, FieldFrameProps {
  value: string
  onValueChange: (value: string) => void
}

/** O texto longo (as notas da sessão, os toques finais): a mesma moldura, com 140 px de altura que crescem. */
export function TextAreaField({
  value,
  onValueChange,
  label,
  hint,
  error,
  errorKey,
  id,
  'aria-describedby': describedBy,
  className,
  ...rest
}: TextAreaFieldProps) {
  return (
    <Field label={label} hint={hint} error={error} errorKey={errorKey} id={id} aria-describedby={describedBy} className={className}>
      {control => (
        <textarea
          {...rest}
          {...control}
          value={value}
          onChange={event => onValueChange(event.target.value)}
          className={cx(FIELD_BOX, 'min-h-35 resize-y px-3.5 py-3')}
        />
      )}
    </Field>
  )
}
