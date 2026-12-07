import { useState, type FormEvent, type Ref } from 'react'
import type { RollRecord } from '@rpg/rules/core/dice'
import type { RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { pluralize } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import { Button } from '../../../../core/ui/actions/Button'
import { NumberField } from '../../../../core/ui/fields/NumberField'
import { rollGuideEntry } from '../recipe/playDice'

/**
 * Um tipo de Dado de Vida no descanso curto: quantos restam, quanto cada um cura e o campo da face
 * tirada (digitada, ou rolada com os dados do app). A linha do dado (`lineRef`, tabIndex -1) recebe
 * o foco quando o campo e o "Gastar" somem com o último dado do tipo.
 */
export function HitDieInput({ die, available, entry, appDice, onAdd, lineRef }: {
  die: number
  available: number
  /** A receita do Dado de Vida no guia de rolagens: a fórmula e as notas. */
  entry: RollGuideEntry | undefined
  appDice: boolean
  /** Põe o dado no rascunho; false quando a regra recusa, e o campo fica como está. */
  onAdd: (value: number, record: RollRecord | null) => boolean
  lineRef: Ref<HTMLParagraphElement>
}) {
  const [text, setText] = useState('')
  const [rolled, setRolled] = useState<RollRecord | null>(null)
  const value = /^\d+$/.test(text.trim()) ? Number(text.trim()) : null
  const valid = value !== null && value >= 1 && value <= die
  const invalid = text.trim() !== '' && !valid

  function handleRoll() {
    if (!entry) return
    const { record } = rollGuideEntry(entry)
    setRolled(record)
    setText(String(record.terms[0]?.dice[0]?.value ?? ''))
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    // A rolagem do app só vai ao histórico com a face que ela tirou: digitada outra, é da mesa.
    const record = rolled && rolled.terms[0]?.dice[0]?.value === value ? rolled : null
    if (onAdd(value, record)) {
      setText('')
      setRolled(null)
    }
  }

  return (
    <li className="grid gap-2 py-3 first:pt-0">
      <p ref={lineRef} tabIndex={-1} className="text-body text-ink">
        d{die}: <span className="font-semibold tabular-nums">{available}</span> {pluralize(available, 'disponível', 'disponíveis')}
        {entry && <span className="text-small text-ink-muted"> · cada um cura {entry.formula}</span>}
      </p>
      {entry?.notes.map(note => <p key={note} className="text-meta text-ink-faint">{note}</p>)}
      {available > 0 && (
        // noValidate: quem valida é o app (o erro do campo). A validação do navegador entraria antes
        // do onSubmit do botão apagado, com o balão e o foco no campo (o teclado do celular).
        <form noValidate onSubmit={handleSubmit} className="grid gap-2">
          <NumberField
            label={`Quanto tirou no d${die}`}
            placeholder={`d${die}`}
            value={text}
            onValueChange={next => {
              setText(next)
              setRolled(null)
            }}
            error={invalid ? `Digite só o que saiu no d${die} (1 a ${die}); o app soma o modificador de Constituição.` : null}
          />
          <div className="flex flex-wrap gap-2">
            {appDice && entry && <Button onClick={handleRoll}>Rolar o d{die}</Button>}
            {/* Apagado, não `disabled`: gastar esvazia o campo, e o botão desabilitado largaria no
                body o foco de quem o acionou. Sem face válida, o envio não faz nada. */}
            <Button type="submit" disabled={!valid}>
              Gastar d{die}
            </Button>
          </div>
        </form>
      )}
    </li>
  )
}
