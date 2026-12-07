import { useState } from 'react'
import { MAX_DICE } from '@rpg/rules/core/dice'
import { Button } from '../../../../core/ui/actions/Button'
import { ToggleButton } from '../../../../core/ui/actions/ToggleButton'
import { Card } from '../../../../core/ui/content/Card'
import { NumberStepperField } from '../../../../core/ui/fields/NumberStepperField'
import { LiveRegion } from '../../../../core/ui/layers/LiveRegion'
import { usePlayStore } from '../../stores/playStore'
import {
  FREE_ROLL_DICE, FREE_ROLL_MAX_MODIFIER, formatFreeRoll, formatRollCopyText, readFreeRollNumber, rollFree,
  type GuideRoll,
} from '../recipe/playDice'
import { RollOutcome } from '../recipe/RollOutcome'

/**
 * O rolador livre (Fase 1): d4 a d100, quantidade e modificador, para a jogada que a ficha não tem
 * (o d4 da Bênção, uma poção, a tabela do Mestre). Só existe com os dados do app ligados; cada
 * rolagem vai ao histórico como as outras do app (`logRoll`: fora do desfazer), e o resultado é o
 * mesmo das receitas, com o "Copiar resultado".
 */
export function FreeRoller() {
  const logRoll = usePlayStore(s => s.logRoll)
  const [sides, setSides] = useState<number>(20)
  const [countText, setCountText] = useState('1')
  const [modifierText, setModifierText] = useState('0')
  const [result, setResult] = useState<(GuideRoll & { formula: string }) | null>(null)
  const free = {
    count: readFreeRollNumber(countText, 1, MAX_DICE, 1),
    sides,
    modifier: readFreeRollNumber(modifierText, -FREE_ROLL_MAX_MODIFIER, FREE_ROLL_MAX_MODIFIER, 0),
  }
  const formula = formatFreeRoll(free)

  function rollIt() {
    const rolled = rollFree(free)
    logRoll(rolled.record)
    setResult({ ...rolled, formula })
    // O campo mostra o que foi rolado: "0" virou 1, "500" virou o teto.
    setCountText(String(free.count))
    setModifierText(String(free.modifier))
  }

  return (
    <Card className="grid gap-3">
      {/* No celular, duas linhas (4 + 3): os sete numa só, dentro do cartão, ficariam abaixo do alvo
          de toque de 44 px. */}
      <div className="grid grid-cols-4 gap-1 sm:grid-cols-7" role="group" aria-label="Dado">
        {FREE_ROLL_DICE.map(d => (
          <ToggleButton key={d} pressed={sides === d} onPressedChange={() => setSides(d)} className="justify-center">
            d{d}
          </ToggleButton>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <NumberStepperField
          id="free-roll-count"
          label="Quantidade"
          text={countText}
          onTextChange={setCountText}
          value={free.count}
          min={1}
          max={MAX_DICE}
          decreaseLabel="Diminuir quantidade"
          increaseLabel="Aumentar quantidade"
        />
        <NumberStepperField
          id="free-roll-modifier"
          label="Modificador"
          text={modifierText}
          onTextChange={setModifierText}
          value={free.modifier}
          min={-FREE_ROLL_MAX_MODIFIER}
          max={FREE_ROLL_MAX_MODIFIER}
          decreaseLabel="Diminuir modificador"
          increaseLabel="Aumentar modificador"
        />
      </div>
      <Button block onClick={rollIt}>
        Rolar {formula}
      </Button>
      {/* A região viva existe antes da primeira rolagem: o leitor de tela anuncia cada resultado. */}
      <LiveRegion as="div" turn={result?.record.id}>
        {result ? (
          <RollOutcome
            record={result.record}
            natural={result.natural}
            copyText={formatRollCopyText({ label: 'Rolagem livre', formula: result.formula, record: result.record })}
          />
        ) : null}
      </LiveRegion>
    </Card>
  )
}
