import { useRef, useState, type FormEvent, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { endConcentration, startConcentration } from '@rpg/rules/systems/dnd5e/utils/playState'
import { Button } from '../../../../core/ui/actions/Button'
import { Card } from '../../../../core/ui/content/Card'
import { Note } from '../../../../core/ui/content/Note'
import { TextField } from '../../../../core/ui/fields/TextField'
import type { PlayView } from '../usePlayView'

/**
 * A restrição de conjuração (em fúria não se concentra, pág. 48), nos dois estados da seção: a que
 * está em vigor (a fúria ligada), em vermelho, como a caixa da aba Magia; a que pode valer, como
 * observação.
 */
function Restrictions({ guide }: Pick<PlayView, 'guide'>) {
  return (
    <>
      {guide.activeCastingRestrictions.map(r => (
        <p key={r} className="text-small text-danger">{r}</p>
      ))}
      {guide.castingRestrictions.map(r => (
        <Note key={r}>{r}</Note>
      ))}
    </>
  )
}

/**
 * Concentração: começar com o nome da magia (texto livre) e encerrar. Uma por vez (pág. 205).
 * Começar e encerrar trocam o campo pelo botão (e vice-versa): o foco vai ao "Encerrar" que aparece,
 * ou ao título da seção (`titleRef`), e não cai no body. Ao encerrar, o título e não o campo: o foco
 * no campo abriria o teclado do celular a cada toque. O campo vazio não apaga o "Concentrar": o
 * toque traz a recusa do motor ("Informe a magia da concentração."), como as outras recusas daqui.
 */
export function ConcentrationSection({ state, guide, run, titleRef }: Pick<PlayView, 'state' | 'guide' | 'run'> & {
  titleRef: RefObject<HTMLHeadingElement | null>
}) {
  const [label, setLabel] = useState('')
  const endRef = useRef<HTMLButtonElement>(null)

  // Síncrono (flushSync): o controle que entra no lugar já existe para receber o foco. Recusado (o
  // aviso diz por quê), o foco fica onde estava.
  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const result = flushSync(() => run((st, sh) => startConcentration(st, sh, { label }, Date.now())))
    if (result && result.state.concentration?.label === label.trim()) {
      setLabel('')
      endRef.current?.focus()
    }
  }

  function end() {
    const result = flushSync(() => run((st, sh) => endConcentration(st, sh)))
    if (result && !result.state.concentration) titleRef.current?.focus()
  }

  if (state.concentration) {
    return (
      <div className="grid gap-2">
        <Card className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="text-body text-ink">
            Concentrado em <span className="font-semibold">{state.concentration.label}</span>
          </p>
          <Button ref={endRef} onClick={end}>Encerrar concentração</Button>
        </Card>
        <Restrictions guide={guide} />
      </div>
    )
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="grid gap-2">
      <TextField
        label="Magia em que vai se concentrar"
        value={label}
        onValueChange={setLabel}
        placeholder="Ex.: Bênção"
        autoComplete="off"
        hint="Ao sofrer dano, o app lembra do teste de Constituição para manter a concentração."
        end={<Button type="submit">Concentrar</Button>}
      />
      <Restrictions guide={guide} />
    </form>
  )
}
