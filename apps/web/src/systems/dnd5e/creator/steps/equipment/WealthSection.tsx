import { useState } from 'react'
import { Button } from '../../../../../core/ui/actions/Button'
import { NumberField } from '../../../../../core/ui/fields/NumberField'
import { LiveRegion } from '../../../../../core/ui/layers/LiveRegion'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import { describeSumRange, describeWealthRoll, readDiceSum, rollWealth, type WealthView } from './wealth'

export interface WealthSectionProps {
  wealth: WealthView
  /** O ouro é o primeiro item que falta na etapa. */
  pendingTarget: boolean
  onGold: (gold: number | null) => void
}

/**
 * O ouro inicial da classe (a tabela da p. 145): a soma dos dados que a pessoa rolou, digitada, ou o
 * sorteio do app, que diz as faces. A soma que ainda pode chegar ao intervalo ("1" a caminho de "12")
 * espera o próximo algarismo; a que não chega diz o intervalo na hora, e o ouro gravado fica como
 * estava. Apagar a soma apaga o ouro. Rolar de novo não pergunta: nada se perde, as compras ficam.
 */
export function WealthSection({ wealth, pendingTarget, onGold }: WealthSectionProps) {
  const [text, setText] = useState(wealth.sum !== null ? String(wealth.sum) : '')
  const [error, setError] = useState<string | null>(null)
  const [said, setSaid] = useState({ text: '', turn: 0 })
  const { notation, multiplier } = wealth

  function type(next: string) {
    setText(next)
    // A soma digitada passa a valer: as faces do último sorteio saem da tela.
    setSaid(previous => ({ ...previous, text: '' }))
    const entry = readDiceSum(next, wealth)
    setError('error' in entry ? entry.error : null)
    if ('value' in entry) onGold(entry.value * multiplier)
    else if ('empty' in entry) onGold(null)
  }

  function leave() {
    // Fora do campo, o número curto não vai ganhar o outro algarismo: o intervalo aparece.
    if ('wait' in readDiceSum(text, wealth)) setError(describeSumRange(wealth))
  }

  function roll() {
    const { faces, sum } = rollWealth(notation)
    setText(String(sum))
    setError(null)
    onGold(sum * multiplier)
    setSaid(previous => ({ text: describeWealthRoll(faces, sum, multiplier), turn: previous.turn + 1 }))
  }

  return (
    <StepSection title="Ouro inicial">
      <div data-pending-target={pendingTarget ? '' : undefined} className="grid gap-3">
        <NumberField
          label={`Soma dos ${notation}`}
          hint={`Role os dados e digite a soma, de ${wealth.count} a ${wealth.count * wealth.sides}. O ouro é a soma${multiplier > 1 ? ` × ${multiplier}` : ''}, em po.`}
          value={text}
          onValueChange={type}
          onBlur={leave}
          error={error}
        />
        <div>
          <Button onClick={roll}>{wealth.gold === null ? `Rolar ${notation} pelo app` : 'Rolar de novo pelo app'}</Button>
        </div>
      </div>
      {/* As faces, ditas ao leitor de tela a cada sorteio (o mesmo resultado também), e à vista depois dele. */}
      <LiveRegion hidden turn={said.turn}>
        {said.text}
      </LiveRegion>
      {said.text && <p className="text-small text-ink-muted">{said.text}</p>}
      {wealth.gold !== null && (
        <p className="text-body text-ink">
          Ouro inicial: <strong className="font-semibold">{wealth.gold} po</strong>
        </p>
      )}
    </StepSection>
  )
}
