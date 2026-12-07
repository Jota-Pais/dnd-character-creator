import { useId, useState, type FormEvent, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import type { PlayResult } from '@rpg/rules/systems/dnd5e/types/playState'
import {
  applyDamage, applyHealing, getPlayDamageDefenses, grantTempHp, isAtZeroHp, suggestTempHpChoice,
} from '@rpg/rules/systems/dnd5e/utils/playState'
import { Button } from '../../../../core/ui/actions/Button'
import { SegmentedControl } from '../../../../core/ui/fields/SegmentedControl'
import { TextField } from '../../../../core/ui/fields/TextField'
import { LiveRegion } from '../../../../core/ui/layers/LiveRegion'
import { DamageOptions } from './DamageOptions'
import { buildDamageInput, NO_DAMAGE_CHOICES, readDamageForm, type DamageChoices } from './damageForm'
import { parseHpEntry, resolveHpAction, stripHpSign, type HpAction } from './hpEntry'
import { HP_ACTIONS, useEntryTexts } from './hpTexts'
import type { PlayView } from '../usePlayView'

const wasRefused = (result: PlayResult | null) => !result || result.notices.some(n => n.kind === 'refused')

/** Nenhum lado escolhido no "O que aplicar" (o número sem sinal fica esperando). */
const NO_ACTION = ''
const ACTION_OPTIONS = HP_ACTIONS.map(a => ({ value: a.id, label: a.label }))

/**
 * O dano, a cura e os PV temporários, com o número digitado pelo jogador (o dano vem do inimigo:
 * nada de rolar aqui, mesmo com os dados do app). Na frente, o campo e o "Aplicar", no lado que o
 * "−" ou o "+" do topo escolheu; embaixo, o "O que aplicar" troca o lado, e o atalho "−7" / "+5"
 * vale sem tocar nele (`hpEntry.ts`). O teclado do celular é o numérico, que no iPhone não tem
 * sinal nem Enter: por isso o "Aplicar" fica ao lado do campo e, com ponteiro grosso, o campo
 * ensina o "O que aplicar" em vez do sinal (`useEntryTexts`).
 *
 * O que impede o "Aplicar" é dito na hora, em regiões vivas montadas vazias: o texto que não é número,
 * no erro do campo dele; o número sem lado escolhido e a 2ª parcela vazia, na região embaixo do
 * campo, que também faz a pergunta dos PV temporários que não se somam.
 *
 * As regras ficam nas funções puras de `utils/playState.ts`; os avisos (resistência, concentração,
 * queda a 0 PV) saem pelo playStore.
 */
export function HpEntryForm({ view, initialAction, inputRef, onApplied }: {
  view: PlayView
  initialAction: HpAction | null
  inputRef: RefObject<HTMLInputElement | null>
  onApplied: () => void
}) {
  const { state, sheet, run } = view
  const texts = useEntryTexts()
  const blockerId = useId()
  // O lado escolhido; o que vale é `action`, em que o sinal digitado manda.
  const [selected, setSelected] = useState<HpAction | null>(initialAction)
  const [text, setText] = useState('')
  const [choices, setChoices] = useState<DamageChoices>(NO_DAMAGE_CHOICES)
  const atZero = isAtZeroHp(state)
  // Nocaute (pág. 200): só faz sentido para quem ainda está de pé — é o golpe que levaria a 0 PV.
  const canBeKnockedOut = state.lifeState === 'conscious'
  const entry = parseHpEntry(text)
  const action = resolveHpAction(entry, selected)
  const amount = entry?.amount ?? null
  const current = HP_ACTIONS.find(a => a.id === action)
  // PV temporários já presentes: o jogador escolhe manter ou trocar (pág. 200).
  const askTempChoice = action === 'temp' && state.tempHp > 0 && amount !== null && amount > 0
  const suggested = askTempChoice ? suggestTempHpChoice(state, amount) : null
  const damage = action === 'damage' ? readDamageForm(choices, getPlayDamageDefenses(state, sheet)) : null
  const second = damage?.second ?? null

  // O texto que não é número vai ao erro do campo dele. O número sem lado (no iPhone, o teclado
  // numérico não tem sinal, e o caminho é o "O que aplicar") e a 2ª parcela vazia com o valor
  // principal digitado (quem a abriu por engano não sabe que precisa tirá-la) vão à região embaixo
  // do campo, que descreve o campo do impedimento.
  const mainInvalid = !entry
  const unchosen = amount !== null && action === null
  const secondInvalid = !!second && second.text.trim() !== '' && damage?.secondAmount === null
  const secondMissing = !!second && second.text.trim() === '' && amount !== null
  const blocker = unchosen
    ? `Para aplicar o ${amount}, escolha Dano, Cura ou PV temporários.`
    : secondMissing ? 'Digite a 2ª parcela ou toque em "Tirar a 2ª parcela".' : null
  const canApply = amount !== null && action !== null && (!second || damage?.secondAmount != null)

  function reset() {
    setSelected(null)
    setText('')
    setChoices(NO_DAMAGE_CHOICES)
  }

  function choose(next: HpAction) {
    // Tocar de novo no lado que já vale (sem sinal digitado) desliga a escolha e limpa o campo.
    if (next === selected && next === action && !entry?.sign) return reset()
    if (next !== action) setChoices(NO_DAMAGE_CHOICES)
    setSelected(next)
    // O lado vence o sinal digitado: o número fica e segue o lado.
    setText(t => stripHpSign(t))
    inputRef.current?.focus()
  }

  // Aplicado, a folha fecha e devolve o foco a quem a abriu (o "−" ou o "+" do topo; morto, a tela
  // diz para onde). Recusado, nada some: a folha fica, e o foco também.
  function apply(choice?: 'keep' | 'replace') {
    if (!canApply || amount === null) return
    const result = flushSync(() => {
      let r: PlayResult | null = null
      if (action === 'heal') {
        r = run((st, sh) => applyHealing(st, sh, amount))
      } else if (action === 'temp') {
        r = run(st => grantTempHp(st, amount, choice))
      } else if (damage) {
        const input = buildDamageInput(amount, choices, damage, { atZero, canBeKnockedOut })
        r = run((st, sh) => applyDamage(st, sh, input))
      }
      if (!wasRefused(r)) reset()
      return r
    })
    if (!wasRefused(result)) onApplied()
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!askTempChoice) apply()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5">
      <div>
        {/* Texto, não number: o type number recusa o sinal digitado; o inputMode mantém o teclado
            numérico. O "Aplicar" é `aria-disabled` (o `Button` apagado): aplicar esvazia o campo, e o
            botão desabilitado largaria o foco de quem o acionou no body. */}
        <TextField
          ref={inputRef}
          label={current?.field ?? texts.label}
          value={text}
          onValueChange={setText}
          inputMode="numeric"
          autoComplete="off"
          placeholder={current ? '0' : texts.placeholder}
          hint={mainInvalid || unchosen ? undefined : current?.help ?? texts.hint}
          error={mainInvalid ? texts.invalid : null}
          aria-describedby={unchosen ? blockerId : undefined}
          end={askTempChoice ? undefined : (
            <Button type="submit" variant="primary" disabled={!canApply}>Aplicar</Button>
          )}
        />
        <LiveRegion as="div" id={blockerId}>
          {blocker && <p className="mt-1.5 text-meta text-warning">{blocker}</p>}
          {askTempChoice && (
            <p className="mt-3 text-small text-ink">
              Você já tem {state.tempHp} PV temporários. Eles não se somam: com quais fica?
            </p>
          )}
        </LiveRegion>
        {askTempChoice && suggested && (
          // A sugestão (o maior) é o botão dourado; a escolha é do jogador.
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant={suggested === 'keep' ? 'primary' : 'secondary'} onClick={() => apply('keep')}>
              Manter {state.tempHp}{state.tempHp > amount ? ' (maior)' : ''}
            </Button>
            <Button variant={suggested === 'replace' ? 'primary' : 'secondary'} onClick={() => apply('replace')}>
              Ficar com {amount}{amount > state.tempHp ? ' (maior)' : ''}
            </Button>
          </div>
        )}
      </div>

      <SegmentedControl<HpAction | typeof NO_ACTION>
        label="O que aplicar"
        options={ACTION_OPTIONS}
        value={action ?? NO_ACTION}
        onValueChange={next => {
          if (next !== NO_ACTION) choose(next)
        }}
      />

      {damage && (
        <DamageOptions
          form={damage}
          choices={choices}
          onChange={setChoices}
          atZero={atZero}
          canBeKnockedOut={canBeKnockedOut}
          secondError={secondInvalid ? 'Na 2ª parcela, digite só o número.' : null}
          secondDescribedBy={secondMissing ? blockerId : undefined}
        />
      )}
    </form>
  )
}
