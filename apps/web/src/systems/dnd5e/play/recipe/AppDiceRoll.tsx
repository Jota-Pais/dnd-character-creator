import type { RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { Button } from '../../../../core/ui/actions/Button'
import { DiceResult, type DiceRoll } from '../../../../core/ui/content/DiceResult'
import { cx } from '../../../../core/ui/cx'
import { formatRollCopyText, type GuideRoll } from './playDice'

/** Uma rolagem dos dados do app feita na folha, com a fórmula (e o modo) que valia nela. */
export type SheetRoll = GuideRoll & { crit: boolean; formula: string }

/**
 * A rolagem da folha como o `DiceResult` a mostra: o "Crítico:" antes do total e, no ataque
 * (`autoMiss`), o 1 natural que erra automaticamente.
 */
function toDiceRoll(result: SheetRoll, entry: RollGuideEntry, isD20: boolean, autoMiss: boolean): DiceRoll {
  const { record, natural } = result
  return {
    record,
    natural: isD20 ? natural : null,
    copyText: formatRollCopyText({ label: record.label ?? entry.label, formula: result.formula, record }),
    prefix: result.crit ? 'Crítico: ' : '',
    naturalOneText: autoMiss ? '1 natural: erra automaticamente (pág. 196).' : '1 natural.',
  }
}

/** O "passou ou não", embaixo dos dados, quando a ficha conhece a CD. */
function DcOutcome({ total, entry }: { total: number; entry: RollGuideEntry }) {
  if (entry.dc === undefined || entry.autoFail.length > 0) return null
  const passed = total >= entry.dc
  return (
    <p className={cx('text-small font-semibold', passed ? 'text-success' : 'text-danger')}>
      {passed ? `Passou (CD ${entry.dc}).` : `Não passou (CD ${entry.dc}).`}
    </p>
  )
}

/**
 * Os dados do app, ligados na engrenagem do jogo: o "Rolar" rola pelo motor com o modo que resultou
 * (e o "Rolar crítico", no dano) e grava no histórico. O resultado entra numa região viva que já
 * existe antes da primeira rolagem, e cada rolagem nova entra no lugar da anterior. O TR de
 * concentração que não passou traz o "Falhei: encerrar" na própria folha.
 */
export function AppDiceRoll({ entry, result, isD20, autoMiss, critMode, failedConcentration, onRoll, onEndConcentration }: {
  entry: RollGuideEntry
  result: SheetRoll | null
  isD20: boolean
  autoMiss: boolean
  critMode: boolean
  failedConcentration: boolean
  onRoll: (asCrit: boolean) => void
  onEndConcentration: () => void
}) {
  return (
    <div className="grid gap-2 border-t border-line pt-4">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => onRoll(critMode)}>Rolar</Button>
        {entry.crit && !critMode && <Button onClick={() => onRoll(true)}>Rolar crítico</Button>}
      </div>
      <DiceResult roll={result && toDiceRoll(result, entry, isD20, autoMiss)} data-testid="roll">
        {result && <DcOutcome total={result.record.total} entry={entry} />}
      </DiceResult>
      {failedConcentration && (
        <Button className="justify-self-start" onClick={onEndConcentration}>
          Falhei: encerrar
        </Button>
      )}
    </div>
  )
}
