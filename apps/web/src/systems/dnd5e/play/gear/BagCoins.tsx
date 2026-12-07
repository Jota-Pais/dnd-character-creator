import { useState, type FormEvent } from 'react'
import type { CoinId } from '@rpg/rules/systems/dnd5e/types/playState'
import { COINS } from '@rpg/rules/systems/dnd5e/utils/inventoryPlay'
import { adjustCoins } from '@rpg/rules/systems/dnd5e/utils/playState'
import { Button } from '../../../../core/ui/actions/Button'
import { ChoiceGroup } from '../../../../core/ui/choice/ChoiceGroup'
import { Section } from '../../../../core/ui/content/Section'
import { NumberField } from '../../../../core/ui/fields/NumberField'
import { refused } from './bagText'
import type { PlayTabProps } from '../usePlayView'

/**
 * As moedas da bolsa: o que há e o ganhar ou gastar de um tipo numa conta só (15 po de uma vez, e
 * não 15 toques). O tipo é uma escolha de pílulas, e a quantidade, um campo; o "Gastar" é o envio do
 * formulário. Abaixo de 0, o motor recusa (o troco é da mesa), e o número digitado fica.
 */
export function BagCoins({ view, purse }: { view: PlayTabProps; purse: string }) {
  const [amount, setAmount] = useState('')
  const [coin, setCoin] = useState<CoinId>('gp')
  const value = /^\d+$/.test(amount.trim()) ? Number(amount.trim()) : 0
  const valid = value > 0

  function submit(sign: 1 | -1) {
    if (!valid) return
    const change = sign * value
    const result = view.run((st, sh) => adjustCoins(st, sh, coin, change))
    if (!refused(result)) setAmount('')
  }
  function onSubmit(e: FormEvent) {
    e.preventDefault()
    submit(-1)
  }

  return (
    <Section level={3} title="Moedas">
      <p className="text-body text-ink tabular-nums" data-testid="bag-coins">
        {purse}
      </p>
      {/* noValidate: quem valida é o app; o botão apagado não envia nada. */}
      <form noValidate onSubmit={onSubmit} aria-label="Moedas" className="grid gap-3">
        <ChoiceGroup
          kind="radio"
          layout="picks"
          label="Tipo de moeda"
          items={COINS.map(c => ({ value: c.id, name: `${c.abbr} (${c.name})`, checked: c.id === coin }))}
          onToggle={setCoin}
        />
        <div className="flex flex-wrap items-end gap-2">
          <NumberField label="Quantas moedas" value={amount} onValueChange={setAmount} className="w-32" />
          <Button type="submit" disabled={!valid}>
            Gastar
          </Button>
          <Button disabled={!valid} onClick={() => submit(1)}>
            Receber
          </Button>
        </div>
      </form>
    </Section>
  )
}
