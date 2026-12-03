import { normalizeMinus } from '../../utils/normalizeMinus'
import { TextField, type TextFieldProps } from './TextField'

export type NumberFieldProps = Omit<TextFieldProps, 'type' | 'end'>

/**
 * O campo de número (DESIGN.md, Campos): o teclado numérico, os algarismos tabulares e o texto com o
 * menos normalizado ("−7" e "–7" chegam como "-7"; o "+5" fica). Quem usa lê o número do texto, com
 * a regra dele (o sinal do PV, o mínimo e o máximo do rolador).
 */
export function NumberField({ onValueChange, inputMode = 'numeric', autoComplete = 'off', ...rest }: NumberFieldProps) {
  return (
    <TextField
      {...rest}
      type="text"
      inputMode={inputMode}
      autoComplete={autoComplete}
      onValueChange={text => onValueChange(normalizeMinus(text))}
    />
  )
}
