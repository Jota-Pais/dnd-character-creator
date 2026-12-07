import { useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { RollRecord } from '@rpg/rules/core/dice'
import { getHitDiceAvailable, getShortRestSlotRecovery } from '@rpg/rules/systems/dnd5e/utils/playState'
import { Button } from '../../../../core/ui/actions/Button'
import { LinkButton } from '../../../../core/ui/actions/LinkButton'
import { Callout } from '../../../../core/ui/content/Callout'
import { Card } from '../../../../core/ui/content/Card'
import { Note } from '../../../../core/ui/content/Note'
import { Section } from '../../../../core/ui/content/Section'
import { ChangeAnnouncer } from '../../../../core/ui/layers/ChangeAnnouncer'
import { LiveRegion } from '../../../../core/ui/layers/LiveRegion'
import { usePlayStore } from '../../stores/playStore'
import { HitDieInput } from './HitDieInput'
import { RestEffectsEnding } from './RestEffectsEnding'
import { completeShortRestDraft, getShortRestDraft, isRefused, simulateSpends } from './shortRest'
import type { PlayTabProps } from '../usePlayView'

/**
 * O descanso curto (pág. 188), no passo de dentro da folha do descanso, num rascunho, como pede
 * `regras-descanso.md` (6.2): o jogador gasta os Dados de Vida um a um, vê a conta e o PV parcial,
 * pode desfazer o último dado, e nada é gravado até o "Concluir" — que aplica tudo (dados, Pacto,
 * recursos de recarga curta) numa operação só, com um passo só no desfazer geral. O "Cancelar" fecha
 * a folha e descarta o rascunho. O rascunho mora no playStore (`shortRestDraft`). O efeito ligado
 * que acaba no descanso (a Fúria) termina no começo dele, antes dos dados, e o passo o diz.
 *
 * Foco: o "Gastar dN" do último dado do tipo e o "Desfazer o último dado" que esvazia o rascunho
 * somem com o toque e levam o foco à linha do dado; o "Concluir" e o "Cancelar" fecham a folha, e o
 * foco volta a quem a abriu.
 */
export function ShortRestBody({ view, onClose }: { view: PlayTabProps; onClose: () => void }) {
  const { state, sheet, guide, appDice, run } = view
  const spends = usePlayStore(s => s.shortRestDraft)
  const setSpends = usePlayStore(s => s.setShortRestDraft)
  // A recusa de um dado; `turn` muda a cada toque, para a mesma frase ser dita de novo.
  const [error, setError] = useState<{ text: string; turn: number } | null>(null)
  const errorId = useId()
  const blockedId = useId()
  const draft = getShortRestDraft(state, sheet, spends)
  const { simulation: sim, preview, diceBlocked, hp } = draft
  // Recuperação Arcana (e afins) com uso: só o lembrete; a escolha é nas bolinhas da aba Magia.
  const slotRecovery = getShortRestSlotRecovery(state, sheet)
  const pool = getHitDiceAvailable(sim.state, sheet)
  const refusal = error?.text ?? sim.refused
  const cannotConclude = sim.refused !== null || preview.blockReason !== undefined

  // A linha de cada tipo de dado ("d12: 0 disponíveis"): o foco vai a ela quando o controle em que
  // estava some. Síncrono (flushSync): a tela já sem ele.
  const dieLines = useRef(new Map<number, HTMLParagraphElement | null>())

  function add(die: number, value: number, record: RollRecord | null): boolean {
    const next = [...spends, { die, value, record }]
    const trial = simulateSpends(draft.start, sheet, next)
    if (trial.refused) {
      setError({ text: trial.refused, turn: (error?.turn ?? 0) + 1 })
      return false
    }
    flushSync(() => {
      setSpends(next)
      setError(null)
    })
    // O último dado do tipo: o campo e o "Gastar" somem.
    if (getHitDiceAvailable(trial.state, sheet).find(p => p.die === die)?.available === 0) dieLines.current.get(die)?.focus()
    return true
  }

  // O rascunho de um dado só: desfazê-lo tira o bloco do rascunho, com o botão. O foco vai à linha
  // do dado que voltou.
  function undoLastDie() {
    const last = spends.at(-1)
    flushSync(() => {
      setSpends(spends.slice(0, -1))
      setError(null)
    })
    if (last && spends.length === 1) dieLines.current.get(last.die)?.focus()
  }

  function conclude() {
    const result = run(completeShortRestDraft(spends))
    if (result && !isRefused(result.notices)) onClose()
  }

  return (
    <div className="grid gap-5">
      <p className="text-small text-ink-muted">
        Pelo menos 1 hora sem atividade extenuante (pág. 188). Gaste os Dados de Vida que quiser, um de cada vez, e conclua quando o
        descanso terminar.
      </p>

      <RestEffectsEnding lines={preview.effectsEnding} />

      {/* O fim de um efeito levaria à exaustão 6: o descanso não vale, e nada mais importa aqui. */}
      {preview.blockReason ? (
        <div id={blockedId}>
          <Callout title="Sem benefícios agora." text={preview.blockReason} />
        </div>
      ) : (
        <>
          <Section level={3} title="Dados de Vida">
            {diceBlocked ? (
              <Note>{diceBlocked}</Note>
            ) : (
              <ul className="divide-y divide-line">
                {pool.map(p => (
                  <HitDieInput
                    key={p.die}
                    die={p.die}
                    available={p.available}
                    entry={guide.hitDice.find(e => e.id === `hit-die:${p.die}`)}
                    appDice={appDice}
                    onAdd={(value, record) => add(p.die, value, record)}
                    lineRef={el => {
                      dieLines.current.set(p.die, el)
                    }}
                  />
                ))}
              </ul>
            )}

            <LiveRegion id={errorId} turn={error?.turn} className="text-small text-danger">
              {refusal}
            </LiveRegion>

            {/* O rascunho não grava nada (nem aviso): a conta do último dado e o PV parcial são anunciados. */}
            <ChangeAnnouncer text={spends.length > 0 ? `${sim.lines.at(-1) ?? ''} PV: ${hp.before} → ${hp.after} de ${hp.max}.` : ''} />
            {spends.length > 0 && (
              <Card className="grid gap-1" data-testid="short-rest-draft">
                <ul className="grid gap-0.5 text-body text-ink">
                  {sim.lines.map((line, i) => <li key={i}>{line}</li>)}
                </ul>
                {sim.warnings.map(warning => <Note key={warning}>{warning}</Note>)}
                <p className="text-body text-ink-muted">
                  PV: {hp.before} → <span className="font-semibold text-ink tabular-nums">{hp.after}</span> de {hp.max}
                </p>
                <LinkButton onClick={undoLastDie} className="justify-self-start">
                  Desfazer o último dado
                </LinkButton>
              </Card>
            )}
          </Section>

          <Section level={3} title="Ao concluir, voltam">
            {draft.comesBack.length > 0 ? (
              <ul className="grid list-disc gap-1 pl-5 text-body text-ink">
                {draft.comesBack.map(item => <li key={item}>{item}</li>)}
              </ul>
            ) : (
              <p className="text-body text-ink-muted">Nada além do que os Dados de Vida curarem.</p>
            )}
            {slotRecovery.map(r => (
              <div key={r.id} data-testid="slot-recovery">
                <Note>{r.text}</Note>
              </div>
            ))}
          </Section>
        </>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          disabled={cannotConclude}
          aria-describedby={cannotConclude ? (preview.blockReason ? blockedId : errorId) : undefined}
          onClick={conclude}
        >
          Concluir descanso curto
        </Button>
        <Button onClick={onClose}>Cancelar</Button>
      </div>
    </div>
  )
}
