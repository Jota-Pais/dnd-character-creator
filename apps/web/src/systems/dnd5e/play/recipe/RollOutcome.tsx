import { Fragment, useState, type ReactNode } from 'react'
import { Sparkle } from 'lucide-react'
import type { RollRecord } from '@rpg/rules/core/dice'
import { formatModifier } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { Button } from '../../../../core/ui/actions/Button'
import { cx } from '../../../../core/ui/cx'

/** O clipboard do navegador, quando a página pode escrever nele (só em contexto seguro); senão null. */
function getClipboard(): Clipboard | null {
  const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
  return typeof clipboard?.writeText === 'function' ? clipboard : null
}

/**
 * "Copiar resultado": o texto pronto da rolagem para colar na conversa da mesa. Sem clipboard
 * disponível (http fora do localhost, navegador antigo), o botão não aparece. O "Copiado." fica na
 * região viva de quem envolve o resultado, e o leitor de tela o anuncia.
 */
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

/** As estrelas da celebração do 20 natural: enfeite, fora do leitor de tela (o Lucide as esconde). */
const SPARK = 'motion-safe:animate-nat20-spark'

/**
 * O resultado de uma rolagem dos dados do app, no visual do `DiceResult` do Grimório: o total em
 * destaque e as faces, com a descartada riscada. Entra com um pulo curto (`animate-roll-in`); o 20
 * natural ganha uma celebração discreta (o total cresce e brilha, duas estrelas piscam) e o 1, o
 * vermelho e um tremor — só visual, sem sucesso nem falha automáticos fora do que a jogada diz. Com
 * prefers-reduced-motion, fica só a cor (`motion-safe:`).
 *
 * Não é região viva: quem o usa (a folha da receita, o rolador livre) o põe dentro de uma que já
 * existe antes da primeira rolagem, e dá a ele uma chave nova a cada rolagem (`key={record.id}`, ou o
 * `turn` da `LiveRegion`), para a animação e o "Copiado." recomeçarem.
 */
export function RollOutcome({ record, natural, copyText, prefix = '', naturalOneText = '1 natural.', children }: {
  record: RollRecord
  /** O d20 natural que valeu; null quando a rolagem não é de um d20. */
  natural: number | null
  /** O texto do "Copiar resultado" (`formatRollCopyText`). */
  copyText: string
  /** Antes do "Total" ("Crítico: "). */
  prefix?: string
  /** A frase do 1 natural, quando a jogada dá sentido a ele (o ataque erra, pág. 196). */
  naturalOneText?: string
  /** Linhas da jogada, abaixo dos dados (passou ou não na CD). */
  children?: ReactNode
}) {
  const faces = record.terms.flatMap(t => t.dice)
  return (
    <div className="mt-3 grid gap-1 font-sans motion-safe:animate-roll-in">
      <p className="text-small text-ink-muted">
        {prefix}Total{' '}
        <span
          data-testid="roll-total"
          data-natural={natural === 20 || natural === 1 ? natural : undefined}
          className={cx(
            'inline-block text-display font-semibold text-ink tabular-nums lining-nums',
            'data-[natural=20]:text-accent motion-safe:data-[natural=20]:animate-nat20',
            'data-[natural=1]:text-danger motion-safe:data-[natural=1]:animate-nat1',
          )}
        >
          {record.total}
        </span>
      </p>
      <p className="text-meta text-ink-faint tabular-nums lining-nums">
        Dados:{' '}
        {faces.map((d, i) => (
          <Fragment key={i}>
            {i > 0 && ', '}
            <span data-kept={d.kept || undefined} className="line-through data-kept:text-ink-muted data-kept:no-underline">
              {d.value}
            </span>
          </Fragment>
        ))}
        {record.modifierTotal !== 0 && <> ({formatModifier(record.modifierTotal)})</>}
      </p>
      {natural === 20 && (
        <p className="flex items-center gap-1.5 text-small font-semibold text-accent" data-testid="nat20">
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
