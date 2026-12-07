import { useId, useRef, useState, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import type { SheetToggle } from '@rpg/rules/systems/dnd5e/types/session'
import { describeToggleEffects } from '@rpg/rules/systems/dnd5e/utils/activeEffects'
import { deactivateToggle, getPlaySpeed, getPlayToggles, performAction } from '@rpg/rules/systems/dnd5e/utils/playState'
import { Button } from '../../../../core/ui/actions/Button'
import { Pick } from '../../../../core/ui/choice/Pick'
import { Card } from '../../../../core/ui/content/Card'
import { describeActionCost, TIMING_LABEL } from '../actions/actionView'
import { describeReceivedEnd, togglingActions } from './effectToggles'
import type { PlayView } from '../usePlayView'

/** O botão de uma ação e, ao lado, o momento e o custo, que o descrevem para o leitor de tela. */
function ActionWithMeta({ label, meta, onClick, buttonRef, variant }: {
  label: string
  meta: string
  onClick: () => void
  buttonRef?: RefObject<HTMLButtonElement | null>
  variant?: 'secondary' | 'ghost'
}) {
  const metaId = useId()
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <Button ref={buttonRef} variant={variant} aria-describedby={metaId} onClick={onClick}>{label}</Button>
      <span id={metaId} className="text-meta text-ink-faint">{meta}</span>
    </span>
  )
}

/**
 * Um efeito na seção Efeitos ativos. O que a ficha liga (a Fúria), desligado: o botão da ação que o
 * liga, com o momento, o custo e o saldo, e a opção de ligar (o Frenesi). Ligado (também a magia
 * recebida): o que ele está fazendo ou o que o impede, o lembrete do fim prematuro, quando acaba, a
 * ação que o encerra e o "Já acabou", o fim que não é ação (`deactivateToggle`).
 *
 * Foco (as regras do CLAUDE.md): ligar troca o botão pelo "Encerrar", que recebe o foco; encerrar ou
 * o "Já acabou" levam o foco ao título da seção; recusado (sem usos, sem ações), o aviso diz por quê e
 * o foco fica onde estava.
 */
export function ToggleCard({ toggle, view, titleRef }: {
  toggle: SheetToggle
  view: PlayView
  titleRef: RefObject<HTMLHeadingElement | null>
}) {
  const { draft, state, sheet, run } = view
  const [option, setOption] = useState<string | null>(null)
  const endRef = useRef<HTMLButtonElement>(null)
  const { on, off } = togglingActions(sheet, toggle.id)
  const resolved = getPlayToggles(state, sheet).find(t => t.id === toggle.id)
  const isOn = (activeIds: { id: string }[]) => activeIds.some(a => a.id === toggle.id)

  // Síncrono (flushSync): o controle que entra no lugar já existe para receber o foco.
  function turnOn() {
    if (!on) return
    const result = flushSync(() => run((st, sh) => performAction(st, sh, on.id, { now: Date.now(), ...(option ? { option } : {}) })))
    if (result && isOn(result.state.activeEffects)) {
      setOption(null)
      endRef.current?.focus()
    }
  }

  function turnOff() {
    if (!off) return
    const result = flushSync(() => run((st, sh) => performAction(st, sh, off.id, { now: Date.now() })))
    if (result && !isOn(result.state.activeEffects)) titleRef.current?.focus()
  }

  // O fim que não é ação: a duração passou, ou o fim prematuro (a Fúria: o turno acabou sem ataque
  // nem dano, pág. 48). Sem custo e sem pedir que o personagem possa agir: Atordoado, a fúria acaba
  // do mesmo jeito, e a ação bônus do "Encerrar" seria recusada. O que a opção custa ao acabar (o
  // Frenesi) vale igual.
  function markEnded() {
    const result = flushSync(() => run((st, sh) => deactivateToggle(st, sh, toggle.id)))
    if (result && !isOn(result.state.activeEffects)) titleRef.current?.focus()
  }

  if (resolved) {
    const lines = describeToggleEffects(draft, resolved, getPlaySpeed(state, sheet), view.session)
    const notes = [
      ...(toggle.earlyEndReminder ? [toggle.earlyEndReminder] : []),
      ...describeReceivedEnd(toggle, state.activeEffects.find(a => a.id === toggle.id)),
      ...(resolved.option?.onEnd?.exhaustion ? [`${resolved.option.label}: ao terminar, você sofre um nível de exaustão.`] : []),
    ]
    return (
      <Card className="grid gap-3" data-testid={`toggle-${toggle.id}`}>
        <h3 className="font-sans text-body font-semibold text-accent">
          {resolved.label}
          {resolved.option && <span className="font-normal text-ink"> · {resolved.option.label}</span>}
        </h3>
        {resolved.blockedBy && (
          <p className="text-small text-danger">Sem os benefícios: você está de {resolved.blockedBy} (pág. {toggle.page}).</p>
        )}
        {lines.length > 0 && (
          <ul className="grid gap-1 text-body text-ink">
            {lines.map(line => <li key={line}>{line}</li>)}
          </ul>
        )}
        {notes.map(line => <p key={line} className="text-small text-ink-muted">{line}</p>)}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {off && <ActionWithMeta label={off.name} meta={TIMING_LABEL[off.timing]} onClick={turnOff} buttonRef={endRef} />}
          <ActionWithMeta label="Já acabou" meta="sem gastar ação" onClick={markEnded} variant={off ? 'ghost' : 'secondary'} />
        </div>
      </Card>
    )
  }

  return (
    <Card className="grid gap-3" data-testid={`toggle-${toggle.id}`}>
      <h3 className="font-sans text-body font-semibold text-ink">{toggle.source}</h3>
      {toggle.options.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {toggle.options.map(o => (
            <Pick key={o.id} kind="checkbox" checked={option === o.id} onToggle={() => setOption(option === o.id ? null : o.id)}>
              {o.label}{o.onEnd?.exhaustion ? ' (ao terminar, +1 nível de exaustão)' : ''}
            </Pick>
          ))}
        </div>
      )}
      {on && (
        <ActionWithMeta label={on.name} meta={[TIMING_LABEL[on.timing], ...describeActionCost(on, state, sheet)].join(' · ')} onClick={turnOn} />
      )}
    </Card>
  )
}
