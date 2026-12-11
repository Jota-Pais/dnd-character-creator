import { Fragment, useState, type ReactNode } from 'react'
import { Sparkle } from 'lucide-react'
import type { RollRecord } from '@rpg/rules/core/dice'
import { formatSigned } from '../../utils/formatSigned'
import { Button } from '../actions/Button'
import { cx } from '../cx'

/** Uma rolagem dos dados do app, pronta para mostrar. */
export interface DiceRoll {
  record: RollRecord
  /** O d20 natural que valeu; null quando a rolagem não é de um d20. */
  natural: number | null
  /** O texto do "Copiar resultado", para colar na conversa da mesa. */
  copyText: string
  /** Antes do "Total" ("Crítico: "). */
  prefix?: string
  /** A frase do 1 natural, quando a jogada dá sentido a ele ("erra automaticamente"). */
  naturalOneText?: string
}

/** O clipboard do navegador, quando a página pode escrever nele (só em contexto seguro); senão null. */
function getClipboard(): Clipboard | null {
  const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
  return typeof clipboard?.writeText === 'function' ? clipboard : null
}

/** "Copiar resultado". Sem clipboard (http pela rede, navegador antigo), o botão não aparece. */
function CopyResult({ text }: { text: string }) {
  const [status, setStatus] = useState<'copied' | 'failed' | null>(null)
  const clipboard = getClipboard()
  if (!clipboard) return null
  const copy = async () => {
    try {
      await clipboard.writeText(text)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }
  return (
    <div className="mt-1 flex flex-wrap items-center gap-2">
      <Button onClick={copy}>Copiar resultado</Button>
      {status === 'copied' && <span className="text-meta text-success">Copiado.</span>}
      {status === 'failed' && <span className="text-meta text-danger">Não deu para copiar.</span>}
    </div>
  )
}

const SPARK = 'motion-safe:animate-nat20-spark'

function Outcome({ roll, children, totalTestId }: { roll: DiceRoll; children?: ReactNode; totalTestId?: string }) {
  const { record, natural, copyText, prefix = '', naturalOneText = '1 natural.' } = roll
  const faces = record.terms.flatMap(term => term.dice)
  return (
    <div className="mt-3 grid gap-1 font-sans motion-safe:animate-roll-in">
      <p className="text-small text-ink-muted">
        {prefix}Total{' '}
        <span
          data-testid={totalTestId}
          data-natural={natural === 20 || natural === 1 ? natural : undefined}
          className={cx(
            'inline-block font-title text-display font-semibold text-ink tabular-nums lining-nums',
            'data-[natural=20]:text-accent motion-safe:data-[natural=20]:animate-nat20',
            'data-[natural=1]:text-danger motion-safe:data-[natural=1]:animate-nat1',
          )}
        >
          {record.total}
        </span>
      </p>
      <p className="text-meta text-ink-faint tabular-nums lining-nums">
        Dados:{' '}
        {faces.map((die, index) => (
          <Fragment key={index}>
            {index > 0 && ', '}
            <span data-kept={die.kept || undefined} className="line-through data-kept:text-ink-muted data-kept:no-underline">
              {die.value}
            </span>
          </Fragment>
        ))}
        {record.modifierTotal !== 0 && <> ({formatSigned(record.modifierTotal)})</>}
      </p>
      {natural === 20 && (
        <p className="flex items-center gap-1.5 text-small font-semibold text-accent">
          <Sparkle size={14} className={SPARK} />
          <span>20 natural!</span>
          <Sparkle size={14} className={SPARK} />
        </p>
      )}
      {natural === 1 && <p className="text-small font-semibold text-danger">{naturalOneText}</p>}
      {children}
      <CopyResult text={copyText} />
    </div>
  )
}

/**
 * O resultado dos dados do app (DESIGN.md, Conteúdo): o total em destaque e as faces, com a descartada
 * riscada. A região viva é dele e existe antes da primeira rolagem, e cada rolagem nova entra no lugar
 * da anterior, com o pulo curto. O 20 natural brilha, e o 1 fica vermelho e treme: só no visual, nunca
 * sucesso ou falha que a jogada não diz. Com movimento reduzido, fica só a cor. `children` são as linhas
 * da jogada, embaixo dos dados ("Passou na CD 13"). A rolagem nova é um nó novo (`key` do registro), e
 * o pulo e o "Copiado." recomeçam. Com `data-testid`, a região o leva, e o total o leva com `-total` no
 * fim.
 */
export function DiceResult({ roll, children, className, 'data-testid': testId }: {
  roll: DiceRoll | null
  children?: ReactNode
  className?: string
  'data-testid'?: string
}) {
  return (
    <div aria-live="polite" data-testid={testId} className={className}>
      {roll && (
        <Outcome key={roll.record.id} roll={roll} totalTestId={testId ? `${testId}-total` : undefined}>
          {children}
        </Outcome>
      )}
    </div>
  )
}
