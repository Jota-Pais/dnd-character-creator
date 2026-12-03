import { useRef } from 'react'
import { Search, X } from 'lucide-react'
import { IconButton } from '../actions/IconButton'
import { cx } from '../cx'
import { Field } from './Field'
import { INPUT_BOX } from './fieldStyles'
import type { TextFieldProps } from './TextField'

export interface SearchFieldProps extends Omit<TextFieldProps, 'type' | 'end'> {
  /** O nome do botão que limpa a busca. */
  clearLabel?: string
}

/**
 * O campo de busca (DESIGN.md, Campos): a lupa dentro da caixa e, com texto, o botão que limpa. Limpar
 * devolve o foco à caixa, para a busca seguinte: quem tocou no ✕ estava buscando. O ✕ do navegador
 * some, para não haver dois.
 */
export function SearchField({
  value,
  onValueChange,
  clearLabel = 'Limpar a busca',
  label,
  hint,
  error,
  errorKey,
  id,
  'aria-describedby': describedBy,
  className,
  ...rest
}: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <Field label={label} hint={hint} error={error} errorKey={errorKey} id={id} aria-describedby={describedBy} className={className}>
      {control => (
        <div className="relative">
          <Search
            size={20}
            strokeWidth={1.75}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-faint"
          />
          <input
            {...rest}
            {...control}
            ref={input}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={value}
            onChange={event => onValueChange(event.target.value)}
            className={cx(INPUT_BOX, 'pl-11 [&::-webkit-search-cancel-button]:appearance-none', value ? 'pr-12' : 'pr-3.5')}
          />
          {value && (
            <IconButton
              label={clearLabel}
              className="absolute top-0.5 right-0.5"
              onClick={() => {
                onValueChange('')
                input.current?.focus()
              }}
            >
              <X size={20} strokeWidth={1.75} />
            </IconButton>
          )}
        </div>
      )}
    </Field>
  )
}
