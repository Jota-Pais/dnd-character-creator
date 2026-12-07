import { useId, type RefObject } from 'react'
import { stabilize } from '@rpg/rules/systems/dnd5e/utils/playState'
import { describeRollGuide } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { Button } from '../../../../core/ui/actions/Button'
import { Card } from '../../../../core/ui/content/Card'
import { Note } from '../../../../core/ui/content/Note'
import { Section } from '../../../../core/ui/content/Section'
import { DeathSaveForm } from './DeathSaveForm'
import { DeathSaveMarks } from './DeathSaveMarks'
import type { DeathSaveAct } from './useDeathSaves'
import type { PlayView } from '../usePlayView'

/**
 * Morrendo, a 0 PV (pág. 199): a regra do teste, as marcas, o d20 e o "Estabilizar". O cartão é o que
 * a queda traz ao meio da tela (`panelRef`), com o formulário acima do aviso do pé (`formRef`). O
 * dano e a cura continuam no "−" e no "+" do topo, e a nota do fim diz o que eles fazem aqui.
 */
export function DyingPanel({ view, act, panelRef, formRef }: {
  view: PlayView
  act: DeathSaveAct
  panelRef: RefObject<HTMLDivElement | null>
  formRef: RefObject<HTMLFormElement | null>
}) {
  const { state, guide, appDice } = view
  const entry = guide.deathSave
  const helpId = useId()
  return (
    <div ref={panelRef}>
      <Section title="Morrendo: testes contra a morte">
        <Card className="grid gap-4">
          <div className="grid gap-2">
            <p className="text-small text-ink">
              No início de cada turno, role {describeRollGuide(entry)}. 10 ou mais é sucesso; 1 conta dois fracassos; 20 recupera 1 PV e acorda.
            </p>
            {/* A 1ª nota do guia é a regra que a linha acima já explica; as demais (Inspiração, Sortudo) seguem. */}
            {entry.notes.slice(1).map((n, i) => (
              <Note key={i}>{n}</Note>
            ))}
          </div>
          <DeathSaveMarks successes={state.deathSaves.successes} failures={state.deathSaves.failures} />
          <DeathSaveForm entry={entry} appDice={appDice} act={act} formRef={formRef} />
          <div className="grid justify-items-start gap-1.5">
            <Button aria-describedby={helpId} onClick={() => act(st => stabilize(st))}>Estabilizar</Button>
            {/* "Estabilizando uma criatura" começa na pág. 199, com a Medicina CD 10; o estável é da 200. */}
            <p id={helpId} className="text-meta text-ink-faint">
              Use quando alguém te estabilizar: um aliado com teste de Sabedoria (Medicina) CD 10, um Kit de Primeiros Socorros ou uma magia (pág. 199).
            </p>
          </div>
          <Note>
            Dano a 0 PV conta um fracasso (o crítico, dois), e qualquer cura te acorda: registre no − e no + do PV, no topo (pág. 199).
          </Note>
        </Card>
      </Section>
    </div>
  )
}
