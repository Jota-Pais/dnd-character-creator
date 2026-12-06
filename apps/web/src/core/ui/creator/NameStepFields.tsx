import { useEffect, useRef, type FormEvent } from 'react'
import { Stepper, type StepperProps } from '../choice/Stepper'
import { Card } from '../content/Card'
import { TextField } from '../fields/TextField'
import { StepIntro } from './StepIntro'

/** O nome mais longo que a etapa aceita (o mesmo nos dois sistemas). */
export const NAME_MAX_LENGTH = 60

/** O número ao lado do nome: o nível do D&D, o NEX do Ordem. */
export interface NameStepRank extends Omit<StepperProps, 'className'> {
  /** Uma linha embaixo do nome do número: com quanto se começa. */
  hint: string
}

export interface NameStepFieldsProps {
  /** O título da etapa: "Nome e nível", "Nome e NEX". */
  title: string
  name: string
  onNameChange: (name: string) => void
  /** Os nomes de exemplo do sistema ("Ex.: Borin, Thalindra, Grom"). */
  placeholder: string
  /** O Enter no nome é o botão de ouro do rodapé ("Continuar"). */
  onContinue: () => void
  rank: NameStepRank
}

/**
 * A primeira etapa do criador, a mesma nos dois sistemas (o protótipo, sNome): o nome e o número do
 * sistema, e nada mais. O nome chega com o foco (no celular, o teclado abre), e o Enter nele é o
 * "Continuar". Sem nome, dá para deixar para depois: a Revisão o cobra, e o campo vazio é o que o
 * "Resolver agora" da folha "Falta nesta etapa" procura (`data-pending-target`).
 */
export function NameStepFields({ title, name, onNameChange, placeholder, onContinue, rank }: NameStepFieldsProps) {
  const nameField = useRef<HTMLInputElement>(null)
  const { hint, ...stepper } = rank

  useEffect(() => {
    nameField.current?.focus({ preventScroll: true })
  }, [])

  function submit(event: FormEvent) {
    event.preventDefault()
    onContinue()
  }

  return (
    <>
      <StepIntro title={title} />
      <form noValidate onSubmit={submit}>
        <TextField
          ref={nameField}
          label="Nome"
          value={name}
          onValueChange={onNameChange}
          placeholder={placeholder}
          maxLength={NAME_MAX_LENGTH}
          autoComplete="off"
          enterKeyHint="next"
          data-pending-target={name.trim() ? undefined : ''}
        />
      </form>
      <Card className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink">{rank.label}</p>
          <p className="text-meta text-ink-faint">{hint}</p>
        </div>
        <Stepper {...stepper} />
      </Card>
    </>
  )
}
