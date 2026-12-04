import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Stepper } from '../../../../../core/ui/choice/Stepper'
import { Card } from '../../../../../core/ui/content/Card'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { TextField } from '../../../../../core/ui/fields/TextField'
import { Dialog } from '../../../../../core/ui/layers/Dialog'
import { useCharacterStore } from '../../../stores/characterStore'
import type { StepBodyProps } from '../types'
import { NAME_MAX_LENGTH, describeLevelChange, useNameStepView } from './useNameStepView'

/**
 * A primeira etapa (o protótipo, sNome): o nome e o nível, e nada mais. O nome chega com o foco (no
 * celular, o teclado abre), e o Enter nele é o "Continuar". Sem nome, dá para deixar para depois: a
 * Revisão o cobra. Mudar o nível apaga o que depende dele (o `setLevel` da store), então, quando há o
 * que perder, a troca pergunta antes.
 */
export function NameStep({ onContinue }: StepBodyProps) {
  const view = useNameStepView()
  const setName = useCharacterStore(state => state.setName)
  const setLevel = useCharacterStore(state => state.setLevel)
  const nameField = useRef<HTMLInputElement>(null)
  // O nível pedido enquanto o diálogo pergunta.
  const [askedLevel, setAskedLevel] = useState<number | null>(null)

  useEffect(() => {
    nameField.current?.focus({ preventScroll: true })
  }, [])

  function requestLevel(level: number) {
    if (view.levelLosses.length > 0) setAskedLevel(level)
    else setLevel(level)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    onContinue()
  }

  const question = askedLevel === null ? null : describeLevelChange(view.level, askedLevel, view.levelLosses)
  return (
    <>
      <StepIntro title="Nome e nível" />
      <form noValidate onSubmit={submit}>
        <TextField
          ref={nameField}
          label="Nome"
          value={view.name}
          onValueChange={setName}
          placeholder="Ex.: Borin, Thalindra, Grom"
          maxLength={NAME_MAX_LENGTH}
          autoComplete="off"
          enterKeyHint="next"
          // O "Resolver agora" da folha "Falta nesta etapa" traz o foco para cá.
          data-pending-target={view.name.trim() ? undefined : ''}
        />
      </form>
      <Card className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink">Nível</p>
          <p className="text-meta text-ink-faint">Personagem novo começa no 1º, a menos que o Mestre diga outro.</p>
        </div>
        <Stepper
          label="Nível"
          value={view.level}
          min={1}
          max={20}
          onValueChange={requestLevel}
          decreaseLabel="Diminuir o nível"
          increaseLabel="Aumentar o nível"
        />
      </Card>
      {question && askedLevel !== null && (
        <Dialog
          {...question}
          onConfirm={() => {
            setLevel(askedLevel)
            setAskedLevel(null)
          }}
          onCancel={() => setAskedLevel(null)}
        />
      )}
    </>
  )
}
