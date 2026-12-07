import { useId, useRef, useState, type FormEvent, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { recordDeathSave, recordRoll } from '@rpg/rules/systems/dnd5e/utils/playState'
import type { RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { Button } from '../../../../core/ui/actions/Button'
import { TextField } from '../../../../core/ui/fields/TextField'
import { LiveRegion } from '../../../../core/ui/layers/LiveRegion'
import { usePlayStore } from '../../stores/playStore'
import { rerollNaturalOne, rollGuideEntry, type GuideRoll } from '../recipe/playDice'
import { D20_INVALID, describeInvalidDie, describeMissingDie, extraDieLabel, readDeathSave } from './deathSaveEntry'
import type { DeathSaveAct } from './useDeathSaves'

/**
 * O teste contra a morte da vez: o jogador rola o d20 e digita o natural que valeu, e o app soma o
 * resto (`guide.deathSave`: o que vale para todo teste de resistência e os dados a mais, como o d4 da
 * Bênção, que ganham um campo cada). Com os dados do app, o "Rolar" preenche os campos, e a rolagem
 * vai ao histórico junto com o teste; com o Sortudo, o 1 natural rolado pelo app pode ser jogado de
 * novo antes de registrar.
 *
 * O "Registrar" fica ao lado do último campo: o teclado numérico do iPhone não tem Enter, e o botão
 * embaixo ficaria atrás dele. É `aria-disabled` (o `Button` apagado), não `disabled`: registrar
 * esvazia o campo, e o botão desabilitado largaria o foco de quem o acionou no body. O que impede
 * registrar é dito na hora, em regiões vivas montadas vazias: o texto que não é um dado, no erro do
 * campo dele; o dado a mais que falta, embaixo dos campos.
 */
export function DeathSaveForm({ entry, appDice, act, formRef }: {
  entry: RollGuideEntry
  appDice: boolean
  act: DeathSaveAct
  formRef: RefObject<HTMLFormElement | null>
}) {
  const logRoll = usePlayStore(s => s.logRoll)
  const blockerId = useId()
  const submitRef = useRef<HTMLButtonElement>(null)
  const [text, setText] = useState('')
  const [extraText, setExtraText] = useState<string[]>([])
  // A rolagem do app que preencheu os campos: vai para o histórico junto com o teste.
  const [rolled, setRolled] = useState<GuideRoll | null>(null)
  // Já jogou de novo pelo Sortudo: o novo resultado é o que vale, sem terceira chance (pág. 28).
  const [luckUsed, setLuckUsed] = useState(false)
  const reading = readDeathSave(text, extraText, entry.extraDice ?? [], entry.modifier)
  const luckSource = entry.rerollNaturalOne?.join(', ')
  const offerLuck = Boolean(luckSource) && !luckUsed && rolled?.natural === 1 && reading.natural === 1
  const blocker = reading.missing ? describeMissingDie(reading.missing) : null

  function handleRoll() {
    const result = rollGuideEntry(entry)
    setRolled(result)
    setLuckUsed(false)
    setText(result.natural === null ? '' : String(result.natural))
    // O d20 vem primeiro na notação; os dados a mais, na ordem do guia (o termo traz o sinal).
    setExtraText(result.record.terms.slice(1).map(t => String(Math.abs(t.subtotal))))
  }

  // O "Rolar de novo" some com a própria ação: o foco vai ao "Registrar", o passo seguinte.
  function handleLuck() {
    if (!rolled) return
    // A primeira rolagem aconteceu: fica no histórico; o teste registra a nova.
    logRoll(rolled.record)
    const again = rerollNaturalOne(entry, rolled, luckSource ? { source: luckSource } : {})
    flushSync(() => {
      setRolled(again)
      setLuckUsed(true)
      setText(again.natural === null ? '' : String(again.natural))
    })
    submitRef.current?.focus()
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const { natural, total } = reading
    if (natural === null || total === null) return
    const record = rolled && rolled.natural === natural ? rolled.record : null
    act((st, sh) => {
      const result = recordDeathSave(st, sh, { natural, total })
      if (!record || result.state === st) return result
      return { state: recordRoll(result.state, record).state, notices: result.notices }
    })
    setText('')
    setExtraText([])
    setRolled(null)
    setLuckUsed(false)
  }

  const register = (
    <Button
      ref={submitRef}
      type="submit"
      variant="primary"
      disabled={reading.total === null}
      aria-describedby={blocker ? blockerId : undefined}
    >
      Registrar
    </Button>
  )
  const last = reading.extras.length - 1

  return (
    // noValidate: quem valida é o app. A validação do navegador entraria antes do onSubmit do botão
    // apagado, com o balão e o foco no campo (o teclado do celular).
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="grid gap-3">
      <div>
        <div className="grid gap-3">
          <TextField
            label="d20 que você tirou (1 a 20)"
            value={text}
            onValueChange={value => {
              setText(value)
              setRolled(null)
              setLuckUsed(false)
            }}
            inputMode="numeric"
            autoComplete="off"
            error={reading.naturalInvalid ? D20_INVALID : null}
            end={last < 0 ? register : undefined}
          />
          {reading.extras.map(({ die, invalid }, i) => (
            <TextField
              key={die.label}
              label={extraDieLabel(die)}
              value={extraText[i] ?? ''}
              onValueChange={value => {
                const next = [...extraText]
                next[i] = value
                setExtraText(next)
                setRolled(null)
              }}
              inputMode="numeric"
              autoComplete="off"
              error={invalid ? describeInvalidDie(die) : null}
              aria-describedby={reading.missing === die ? blockerId : undefined}
              end={i === last ? register : undefined}
            />
          ))}
        </div>
        <LiveRegion as="div" id={blockerId}>
          {blocker && <p className="mt-1.5 text-meta text-warning">{blocker}</p>}
        </LiveRegion>
      </div>
      {appDice && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleRoll}>
            Rolar <span className="sr-only">o teste contra a morte</span>
          </Button>
          {offerLuck && <Button onClick={handleLuck}>Rolar de novo ({luckSource})</Button>}
        </div>
      )}
    </form>
  )
}
