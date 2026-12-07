import { useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Condition, ConditionId } from '@rpg/rules/systems/dnd5e/types/condition'
import type { PlaySheet, PlayState } from '@rpg/rules/systems/dnd5e/types/playState'
import { addCondition, getPlayEffects, isAtZeroHp, removeCondition, standUp } from '@rpg/rules/systems/dnd5e/utils/playState'
import { CONDITIONS, getCondition, isConditionSuspended, type EffectiveCondition } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { Button } from '../../../../core/ui/actions/Button'
import { Badge } from '../../../../core/ui/content/Badge'
import { Card } from '../../../../core/ui/content/Card'
import { Switch } from '../../../../core/ui/fields/Switch'
import { HelpButton } from '../../../../core/ui/navigation/HelpButton'
import { ConditionNote } from './ConditionNote'
import type { PlayView } from '../usePlayView'

export type ConditionsListProps = { state: PlayState; sheet: PlaySheet; run: PlayView['run'] }

const names = (ids: ConditionId[]) => ids.map(id => getCondition(id)?.name ?? id).join(', ')

/**
 * A linha embaixo do nome: por que a condição vale sem ter sido ligada (a derivada, a dos 0 PV) e por
 * que ela não faz nada agora (a suspensa por outra condição ou pela imunidade).
 */
function describeWhy(effect: EffectiveCondition | undefined, recorded: boolean, fromZeroHp: boolean): string | undefined {
  const because = fromZeroHp
    ? 'por causa dos 0 PV'
    : effect && effect.impliedBy.length > 0 ? `${recorded ? 'também ' : ''}por causa de ${names(effect.impliedBy)}` : null
  if (!because && !(effect && isConditionSuspended(effect))) return undefined
  return [
    because,
    effect?.suspendedBy && `suspensa enquanto durar ${names(effect.suspendedBy)}`,
    // A imunidade de agora (em fúria, Fúria Inconsciente; Pureza Corporal) também suspende.
    effect?.immuneBy && `suspensa: você está imune (${effect.immuneBy.join(', ')})`,
  ].filter(Boolean).join(' · ')
}

/**
 * A condição que vale só por causa de outra (o Incapacitado do Paralisado): sem chave, porque sai
 * junto com a origem. No lugar da chave, o selo diz que ela vale (ou que está suspensa).
 */
function DerivedCondition({ name, why, suspended }: { name: string; why?: string; suspended: boolean }) {
  return (
    <div className="flex min-h-12 min-w-0 flex-1 items-center justify-between gap-3">
      <div className="min-w-0 py-2">
        <p className="text-body text-ink">{name}</p>
        {why && <p className="text-meta text-ink-faint">{why}</p>}
      </div>
      <Badge>{suspended ? 'suspensa' : 'ativa'}</Badge>
    </div>
  )
}

/**
 * Uma condição: a chave, o "?" com a regra, e, ligada, a nota de duração (e o "Levantar" do Caído).
 * O foco não cai no body: a chave que some (a condição que fica só derivada) passa o foco ao "?", e o
 * "Levantar", que some com o Caído, à chave. A chave é a do `core/ui`, achada na linha.
 */
function ConditionRow({ condition, effect, ruleOpen, onRuleToggle, state, run, columns }: Omit<ConditionsListProps, 'sheet'> & {
  condition: Condition
  effect: EffectiveCondition | undefined
  ruleOpen: boolean
  onRuleToggle: () => void
  columns: boolean
}) {
  const row = useRef<HTMLLIElement>(null)
  const ruleButton = useRef<HTMLButtonElement>(null)
  const ruleId = useId()
  const recorded = state.conditions.includes(condition.id)
  const fromZeroHp = condition.id === 'unconscious' && isAtZeroHp(state) && !recorded
  const why = describeWhy(effect, recorded, fromZeroHp)
  const switchHere = () => row.current?.querySelector<HTMLElement>('[role="switch"]') ?? null

  // Síncrono (flushSync): a linha já sem a chave, quando a condição fica só derivada (o Incapacitado
  // com o Paralisado ligado). Recusada (a imunidade), a chave fica, com o foco.
  function toggle(on: boolean) {
    flushSync(() => run((st, sh) => (on ? addCondition(st, sh, condition.id) : removeCondition(st, condition.id))))
    if (!switchHere()) ruleButton.current?.focus()
  }

  // Recusado (o deslocamento 0: o aviso diz por quê), o foco fica no "Levantar".
  function stand() {
    const result = flushSync(() => run((st, sh) => standUp(st, sh)))
    if (result && !result.state.conditions.includes(condition.id)) (switchHere() ?? ruleButton.current)?.focus()
  }

  return (
    <li
      ref={row}
      data-testid={`condition-${condition.id}`}
      className={`border-b border-line last:border-b-0${columns ? ' md:nth-7:border-b-0' : ''}`}
    >
      <div className="flex items-center gap-1">
        {!recorded && effect ? (
          <DerivedCondition name={condition.name} why={why} suspended={isConditionSuspended(effect)} />
        ) : (
          <Switch className="min-w-0 flex-1" label={condition.name} description={why} checked={recorded} onCheckedChange={toggle} />
        )}
        <HelpButton
          ref={ruleButton}
          label={`Regra de ${condition.name}`}
          aria-expanded={ruleOpen}
          aria-controls={ruleOpen ? ruleId : undefined}
          onClick={onRuleToggle}
        />
      </div>
      {(ruleOpen || recorded) && (
        <div className="grid gap-3 pb-3">
          {ruleOpen && (
            <div id={ruleId} className="grid gap-1.5 rounded-control bg-sunken px-3 py-2.5">
              <ul className="list-disc space-y-1 pl-5 text-small text-ink marker:text-ink-faint">
                {condition.text.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
              <p className="text-meta text-ink-faint">PHB, pág. {condition.page}</p>
            </div>
          )}
          {recorded && condition.id === 'prone' && (
            <Button className="justify-self-start" onClick={stand}>Levantar</Button>
          )}
          {recorded && (
            <ConditionNote id={condition.id} name={condition.name} stored={state.conditionNotes?.[condition.id] ?? ''} run={run} />
          )}
        </div>
      )}
    </li>
  )
}

/**
 * As 14 condições do Apêndice A, cada uma com a chave, a regra a um toque (uma aberta por vez) e,
 * ligada, a nota de duração opcional. As derivadas (o Incapacitado do Paralisado, o Inconsciente dos
 * 0 PV) aparecem "por causa de X", sem chave própria; o Caído tem o "Levantar" (que confere o
 * deslocamento, págs. 192-193). É a lista da seção Condições da aba Estado e da `ConditionsSheet`.
 *
 * `columns`: do md para cima, duas colunas lidas de cima para baixo, em grade (não `columns` do CSS):
 * abrir a regra de uma condição só estica a linha dela, sem mandar condições de uma coluna para a
 * outra. As 14 condições dão 7 linhas, e a 7ª fecha a primeira coluna, sem o filete.
 */
export function ConditionsList({ state, sheet, run, columns = false }: ConditionsListProps & { columns?: boolean }) {
  const [openRule, setOpenRule] = useState<ConditionId | null>(null)
  const effective = getPlayEffects(state, sheet).conditions
  return (
    <Card list>
      <ul className={columns ? 'md:grid md:grid-flow-col md:grid-cols-2 md:grid-rows-[repeat(7,auto)] md:gap-x-6' : undefined}>
        {CONDITIONS.map(condition => (
          <ConditionRow
            key={condition.id}
            condition={condition}
            effect={effective.find(c => c.id === condition.id)}
            ruleOpen={openRule === condition.id}
            onRuleToggle={() => setOpenRule(open => (open === condition.id ? null : condition.id))}
            state={state}
            run={run}
            columns={columns}
          />
        ))}
      </ul>
    </Card>
  )
}
