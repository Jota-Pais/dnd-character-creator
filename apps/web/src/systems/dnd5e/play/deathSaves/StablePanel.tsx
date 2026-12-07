import { useId, useState, type RefObject } from 'react'
import { roll } from '@rpg/rules/core/dice'
import { regainHpWhileStable } from '@rpg/rules/systems/dnd5e/utils/playState'
import { Button } from '../../../../core/ui/actions/Button'
import { Card } from '../../../../core/ui/content/Card'
import { Note } from '../../../../core/ui/content/Note'
import { Section } from '../../../../core/ui/content/Section'
import { LiveRegion } from '../../../../core/ui/layers/LiveRegion'
import { usePlayStore } from '../../stores/playStore'
import type { DeathSaveAct } from './useDeathSaves'

const describeHours = (hours: number) => (hours === 1 ? 'Recupera 1 PV em 1 hora.' : `Recupera 1 PV em ${hours} horas.`)

/**
 * Estável com 0 PV (pág. 200): sem testes contra a morte, inconsciente até recuperar PV. Se ninguém
 * curar, recupera 1 PV depois de 1d4 horas: o app não conta o tempo, e o jogador confirma. Com os
 * dados do app, o 1d4 de horas pode ser rolado (vai para o histórico), e o resultado é dito numa
 * região viva montada vazia, de novo a cada rolagem.
 */
export function StablePanel({ appDice, act, titleRef }: {
  appDice: boolean
  act: DeathSaveAct
  titleRef: RefObject<HTMLHeadingElement | null>
}) {
  const logRoll = usePlayStore(s => s.logRoll)
  const [hours, setHours] = useState<{ value: number; turn: number } | null>(null)
  const regainId = useId()

  function rollHours() {
    const record = roll('1d4', { label: 'Estável: horas até recuperar 1 PV' })
    logRoll(record)
    setHours(h => ({ value: record.total, turn: (h?.turn ?? 0) + 1 }))
  }

  return (
    <Section title="Estável, com 0 PV" headingRef={titleRef}>
      <Card className="grid gap-3">
        <p className="text-small text-ink-muted">
          Não rola mais testes contra a morte, mas continua inconsciente até recuperar PV. Se sofrer dano, volta a morrer.
        </p>
        <p id={regainId} className="text-small text-ink">Se ninguém te curar, recupera 1 PV depois de 1d4 horas (pág. 200).</p>
        {appDice && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Button onClick={rollHours}>Rolar 1d4</Button>
            <LiveRegion as="span" turn={hours?.turn} className="text-small text-ink">
              {hours && describeHours(hours.value)}
            </LiveRegion>
          </div>
        )}
        <Button className="justify-self-start" aria-describedby={regainId} onClick={() => act((st, sh) => regainHpWhileStable(st, sh))}>
          Passou o tempo: recuperei 1 PV
        </Button>
        <Note>O dano e a cura vão no − e no + do PV, no topo.</Note>
      </Card>
    </Section>
  )
}
