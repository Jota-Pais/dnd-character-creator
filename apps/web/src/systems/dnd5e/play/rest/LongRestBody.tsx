import { useId, useState } from 'react'
import { completeLongRest, formatHpAdjustment, getHitDiceAvailable, previewLongRest } from '@rpg/rules/systems/dnd5e/utils/playState'
import { countLabel } from '@rpg/rules/systems/dnd5e/utils/textUtils'
import { Button } from '../../../../core/ui/actions/Button'
import { Stepper } from '../../../../core/ui/choice/Stepper'
import { Callout } from '../../../../core/ui/content/Callout'
import { Section } from '../../../../core/ui/content/Section'
import { Switch } from '../../../../core/ui/fields/Switch'
import { ChangeAnnouncer } from '../../../../core/ui/layers/ChangeAnnouncer'
import { RestEffectsEnding } from './RestEffectsEnding'
import { fitHitDiceChoice, getLongRestGains } from './longRest'
import type { PlayTabProps } from '../usePlayView'

/**
 * O descanso longo (pág. 188), no passo de dentro da folha do descanso: a prévia do que volta
 * (`previewLongRest`) e o "Concluir" (`completeLongRest`). A chave "Comeu e bebeu" vem ligada
 * (decisão 14); na multiclasse, o jogador escolhe quais tipos de Dado de Vida voltam, com os maiores
 * sugeridos (decisão 2). O efeito ligado que acaba no descanso (a Fúria) vem antes, com o que custa
 * ao acabar. O "Concluir" e o "Cancelar" fecham a folha, e o foco volta a quem a abriu.
 */
export function LongRestBody({ view, onClose }: { view: PlayTabProps; onClose: () => void }) {
  const { state, sheet, run } = view
  const [ateAndDrank, setAteAndDrank] = useState(true)
  // null = a sugestão do app (os maiores primeiro).
  const [choice, setChoice] = useState<Record<number, number> | null>(null)
  const blockedId = useId()

  const preview = previewLongRest(state, sheet, { ateAndDrank })
  const pool = getHitDiceAvailable(state, sheet)
  const { recoverable } = preview.hitDice
  // A escolha é refeita contra o estado a cada desenho: um desfazer com a folha aberta pode baixar os
  // gastos (ou o que volta), e a escolha antiga seria recusada no "Concluir".
  const hitDice = choice === null ? preview.hitDice.suggestion : fitHitDiceChoice(choice, pool, recoverable)
  const chosen = Object.values(hitDice).reduce((s, n) => s + n, 0)
  const pickTypes = pool.length > 1 && recoverable > 0
  const { exhaustion } = preview

  function conclude() {
    const result = run((st, sh) => completeLongRest(st, sh, { ateAndDrank, hitDice, now: Date.now() }))
    if (result && !result.notices.some(n => n.kind === 'refused')) onClose()
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-1">
        {preview.notices.map(n => (
          <p key={n.text} className="text-small text-ink-muted">
            {n.text}
          </p>
        ))}
      </div>

      <RestEffectsEnding lines={preview.effectsEnding} />

      {preview.blocked ? (
        <div id={blockedId}>
          <Callout title="Sem benefícios agora." text={preview.blockReason} />
        </div>
      ) : (
        <>
          <Section level={3} title="Ao concluir, voltam">
            <ul className="grid list-disc gap-1 pl-5 text-body text-ink" data-testid="long-rest-preview">
              {getLongRestGains(preview, pickTypes).map(item => <li key={item}>{item}</li>)}
            </ul>
            {preview.tempHpLost > 0 && <p className="text-small text-ink-muted">Os {preview.tempHpLost} PV temporários acabam.</p>}
            {preview.maxHpAdjustmentEnds !== 0 && (
              <p className="text-small text-ink-muted">
                O ajuste do PV máximo ({formatHpAdjustment(preview.maxHpAdjustmentEnds)}) acaba.
              </p>
            )}
          </Section>

          {pickTypes && (
            <Section level={3} title="Dados de Vida">
              <p className="text-body text-ink-muted">
                Dados de Vida que voltam: {chosen} de até {recoverable}. Escolha os tipos.
              </p>
              <ul className="divide-y divide-line">
                {pool.filter(p => p.spent > 0).map(p => {
                  const count = hitDice[p.die] ?? 0
                  return (
                    <li key={p.die} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
                      <span className="text-body text-ink">
                        d{p.die} <span className="text-small text-ink-muted">· {countLabel(p.spent, 'gasto', 'gastos')}</span>
                      </span>
                      {/* No limite, o "−" ou o "+" se apaga e fica no lugar, com o foco nele. */}
                      <Stepper
                        label={`d${p.die} que voltam`}
                        value={count}
                        min={0}
                        max={Math.min(p.spent, count + recoverable - chosen)}
                        onValueChange={next => setChoice({ ...hitDice, [p.die]: next })}
                        decreaseLabel={`Um d${p.die} a menos`}
                        increaseLabel={`Um d${p.die} a mais`}
                      />
                    </li>
                  )
                })}
              </ul>
            </Section>
          )}

          {exhaustion.before > 0 && (
            <Section level={3} title="Exaustão">
              <Switch label="Comeu e bebeu" description="Tira 1 nível de exaustão." checked={ateAndDrank} onCheckedChange={setAteAndDrank} />
              {/* A chave diz se ligou; o nível de depois, que muda com ela, vai ao leitor de tela. */}
              <ChangeAnnouncer text={`Exaustão ${exhaustion.before} → ${exhaustion.after}.`} />
              <p className="text-body text-ink">
                Exaustão {exhaustion.before} → {exhaustion.after}
              </p>
            </Section>
          )}
        </>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          disabled={preview.blocked}
          aria-describedby={preview.blocked ? blockedId : undefined}
          onClick={conclude}
        >
          Concluir descanso longo
        </Button>
        <Button onClick={onClose}>Cancelar</Button>
      </div>
    </div>
  )
}
