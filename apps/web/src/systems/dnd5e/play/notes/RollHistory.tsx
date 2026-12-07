import { useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { keptFaces, type RollRecord } from '@rpg/rules/core/dice'
import { formatModifier } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { Button } from '../../../../core/ui/actions/Button'
import { LinkButton } from '../../../../core/ui/actions/LinkButton'
import { Badge } from '../../../../core/ui/content/Badge'
import { Card } from '../../../../core/ui/content/Card'
import { Section } from '../../../../core/ui/content/Section'
import { usePlayStore } from '../../stores/playStore'

/** Quantas rolagens o histórico mostra (o estado guarda até 100). */
const HISTORY_SHOWN = 30

/**
 * O d20 natural de uma rolagem de d20 (o que ficou, na vantagem), ou null. Vários d20 que valem
 * todos (o 3d20 do rolador livre) não têm um natural.
 */
function d20Natural(record: RollRecord): number | null {
  const first = record.terms[0]
  if (!first || first.term.sides !== 20) return null
  const kept = keptFaces(first)
  return kept.length === 1 ? kept[0] : null
}

/** As rolagens do app, das mais recentes para as mais antigas, com o 20 e o 1 naturais num selo. */
function RollList({ rolls }: { rolls: RollRecord[] }) {
  const recent = [...rolls].reverse().slice(0, HISTORY_SHOWN)
  if (recent.length === 0) {
    return <p className="text-small text-ink-faint">Nenhuma rolagem ainda. Use o "Rolar" da receita de uma jogada ou o rolador livre.</p>
  }
  return (
    <Card list>
      <ul className="divide-y divide-line" data-testid="roll-history">
        {recent.map(r => {
          const natural = d20Natural(r)
          const faces = r.terms.flatMap(t => t.dice)
          return (
            <li key={r.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-body text-ink">{r.label ?? r.notation}</p>
                <p className="text-meta text-ink-faint tabular-nums">
                  {faces.map((d, i) => (
                    <span key={i} className={d.kept ? undefined : 'line-through'}>{i > 0 ? ', ' : ''}{d.value}</span>
                  ))}
                  {r.modifierTotal !== 0 && <> ({formatModifier(r.modifierTotal)})</>}
                  {' · '}
                  {new Date(r.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              {natural === 20 && <Badge tone="suggested">20 natural</Badge>}
              {natural === 1 && <Badge tone="warning">1 natural</Badge>}
              <span className="w-10 text-right text-stat font-semibold text-ink tabular-nums lining-nums">{r.total}</span>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

/**
 * O histórico com o "Nova sessão" (decisão 10.2.20), que esvazia o histórico e zera o checklist do
 * turno (`clearRollHistory`); o resto da sessão fica.
 * O histórico fica fora do desfazer (`clearRolls`), então apagar pede confirmação ali mesmo, no
 * padrão dos descansos. O foco nunca cai no body: abrir a pergunta leva ao "Cancelar" (a saída
 * segura), cancelar volta ao "Nova sessão" e apagar vai ao título, porque o botão some com as
 * rolagens.
 */
export function RollHistory({ rolls }: { rolls: RollRecord[] }) {
  const clearRolls = usePlayStore(s => s.clearRolls)
  const [asking, setAsking] = useState(false)
  const questionId = useId()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const newSessionRef = useRef<HTMLButtonElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const count = rolls.length

  function ask() {
    flushSync(() => setAsking(true))
    cancelRef.current?.focus()
  }
  function cancel() {
    flushSync(() => setAsking(false))
    newSessionRef.current?.focus()
  }
  function confirm() {
    flushSync(() => {
      clearRolls()
      setAsking(false)
    })
    titleRef.current?.focus()
  }

  return (
    <Section
      title="Rolagens recentes"
      level={3}
      headingRef={titleRef}
      action={count > 0 && !asking ? <LinkButton ref={newSessionRef} onClick={ask}>Nova sessão</LinkButton> : undefined}
    >
      {asking && (
        <Card role="group" aria-labelledby={questionId} className="grid gap-3">
          <p id={questionId} className="text-small text-ink">
            Começar uma nova sessão apaga {count === 1 ? 'a rolagem' : `as ${count} rolagens`} do histórico e limpa o
            turno marcado. PV, espaços, condições, efeitos ligados e anotações ficam como estão.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" onClick={confirm}>Apagar o histórico</Button>
            <Button ref={cancelRef} variant="ghost" onClick={cancel}>Cancelar</Button>
          </div>
        </Card>
      )}
      <RollList rolls={rolls} />
    </Section>
  )
}
