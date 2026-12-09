import type { RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { Button } from '../../../../core/ui/actions/Button'
import { cx } from '../../../../core/ui/cx'
import { LiveRegion } from '../../../../core/ui/layers/LiveRegion'
import { formatRollCopyText, type GuideRoll } from './playDice'
import { RollOutcome } from './RollOutcome'

/** Uma rolagem dos dados do app feita na folha, com a fórmula (e o modo) que valia nela. */
export type SheetRoll = GuideRoll & { crit: boolean; formula: string }

/** O resultado na folha: o `RollOutcome`, com o "passou ou não" quando a ficha conhece a CD. */
function RollResult({ result, entry, isD20, autoMiss }: {
  result: SheetRoll
  entry: RollGuideEntry
  isD20: boolean
  /** Ataque com 1 natural: erra automaticamente. */
  autoMiss: boolean
}) {
  const { record, natural } = result
  const passed = entry.dc !== undefined && record.total >= entry.dc
  return (
    <RollOutcome
      record={record}
      natural={isD20 ? natural : null}
      copyText={formatRollCopyText({ label: record.label ?? entry.label, formula: result.formula, record })}
      prefix={result.crit ? 'Crítico: ' : ''}
      naturalOneText={autoMiss ? '1 natural: erra automaticamente (pág. 196).' : '1 natural.'}
    >
      {entry.dc !== undefined && entry.autoFail.length === 0 && (
        <p className={cx('text-small font-semibold', passed ? 'text-success' : 'text-danger')}>
          {passed ? `Passou (CD ${entry.dc}).` : `Não passou (CD ${entry.dc}).`}
        </p>
      )}
    </RollOutcome>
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
      <LiveRegion as="div" turn={result?.record.id}>
        {result && <RollResult result={result} entry={entry} isD20={isD20} autoMiss={autoMiss} />}
      </LiveRegion>
      {failedConcentration && (
        <Button className="justify-self-start" onClick={onEndConcentration}>
          Falhei: encerrar
        </Button>
      )}
    </div>
  )
}
