import { useId, useMemo, useRef, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import type { PlayResult } from '@rpg/rules/systems/dnd5e/types/playState'
import { getTurnExtraActions, performAction } from '@rpg/rules/systems/dnd5e/utils/playState'
import { usePlayStore } from '../../stores/playStore'
import { Button } from '../../../../core/ui/actions/Button'
import { Note } from '../../../../core/ui/content/Note'
import { Section } from '../../../../core/ui/content/Section'
import { cx } from '../../../../core/ui/cx'
import { LiveRegion } from '../../../../core/ui/layers/LiveRegion'
import {
  ATTACK_ACTION_ID, describeAttackHint, describeAttackTap, describeExtraAttack, describeMarkedAttack, previewAttack,
  type AttackResponse,
} from './attackAction'

/**
 * "Neste turno", na receita do ataque com arma e do golpe desarmado: o "Atacar" marca a ação Atacar
 * do turno (`performAction`, num passo do desfazer), sem gastar munição — a munição sai pelo "−1" do
 * cartão da arma — e sem rolar nada.
 *
 * O turno diz o que a folha mostra (`TurnState.used`): antes, o "Atacar"; com a ação já marcada, a
 * frase que o diz — com o Ataque Extra, os outros ataques são da mesma ação (pág. 194), e o segundo
 * toque não pode marcar outra. Só a ação a mais do turno (o Surto de Ação, a Velocidade:
 * `getTurnExtraActions`) faz outra ação Atacar, pelo botão que diz isso.
 *
 * O que o toque daria (a ação já usada, a recusa de quem não pode agir) vem antes, em texto comum que
 * o botão descreve; a resposta do toque sai na região viva daqui, porque o aviso do pé fica atrás da
 * folha. O botão tocado que some leva o foco ao título da seção; recusado, o foco fica.
 */
export function AttackTurn({ attacksPerAction }: { attacksPerAction: number }) {
  const state = usePlayStore(s => s.state)
  const sheet = usePlayStore(s => s.sheet)
  const run = usePlayStore(s => s.run)
  const [response, setResponse] = useState<(AttackResponse & { turn: number }) | null>(null)
  const taps = useRef(0)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const hintId = useId()
  const previewId = useId()
  const preview = useMemo(() => (state && sheet ? previewAttack(state, sheet) : null), [state, sheet])
  if (!state || !sheet || !preview) return null

  const marked = state.turn.used.includes(ATTACK_ACTION_ID)
  const extra = getTurnExtraActions(state, sheet)
  const showsButton = !marked || extra > 0
  // A linha da prévia que o toque repetiu sai dela: fica só na região viva, sem o texto duas vezes.
  const answered = new Set(response?.lines ?? [])
  const previewLines = (preview.refused ? [preview.refused] : preview.warnings).filter(line => !answered.has(line))

  function attack(event: MouseEvent<HTMLButtonElement>) {
    const button = event.currentTarget
    const before = usePlayStore.getState().state
    taps.current += 1
    const turn = taps.current
    flushSync(() => {
      const result: PlayResult | null = run((st, sh) => performAction(st, sh, ATTACK_ACTION_ID, { now: Date.now() }))
      const current = usePlayStore.getState().sheet
      if (result && before && current) setResponse({ ...describeAttackTap(before, current, result), turn })
    })
    // O "Atacar" sai com a ação marcada, e o "com a ação a mais" sai com a última delas.
    if (!button.isConnected) headingRef.current?.focus()
  }

  return (
    <Section title="Neste turno" level={3} headingRef={headingRef}>
      {marked && <p className="text-body text-ink">{describeMarkedAttack(attacksPerAction)}</p>}
      {showsButton && (
        <Button
          key={marked ? 'extra' : 'first'}
          variant={marked ? 'secondary' : 'primary'}
          block
          onClick={attack}
          aria-describedby={previewLines.length > 0 ? `${hintId} ${previewId}` : hintId}
        >
          {marked ? 'Atacar com a ação a mais' : 'Atacar'}
        </Button>
      )}
      <p id={hintId} className="text-meta text-ink-faint">
        {marked ? describeExtraAttack(extra) : describeAttackHint(attacksPerAction)}
      </p>
      {showsButton && previewLines.length > 0 && (
        <div id={previewId} className="grid gap-1.5">
          {previewLines.map(line =>
            preview.refused ? (
              <p key={line} className="border-l-2 border-danger py-0.5 pl-2.5 text-small text-danger">{line}</p>
            ) : (
              <Note key={line}>{line}</Note>
            ),
          )}
        </div>
      )}
      {/* Montada vazia, só com a resposta do toque: o que entra nela é anunciado. */}
      <LiveRegion as="div" turn={response?.turn}>
        {response && (
          <div className="grid gap-1">
            {response.lines.map(line => (
              <p key={line} className={cx('text-small', response.refused ? 'text-danger' : 'text-ink')}>{line}</p>
            ))}
          </div>
        )}
      </LiveRegion>
    </Section>
  )
}
