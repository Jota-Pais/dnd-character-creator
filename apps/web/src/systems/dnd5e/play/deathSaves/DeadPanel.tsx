import type { RefObject } from 'react'
import { revive } from '@rpg/rules/systems/dnd5e/utils/playState'
import { Button } from '../../../../core/ui/actions/Button'
import { Card } from '../../../../core/ui/content/Card'
import { Section } from '../../../../core/ui/content/Section'
import type { DeathSaveAct } from './useDeathSaves'

/**
 * Morto: cura comum não traz de volta, e o "−" e o "+" do topo saem. Só o "Fui revivido" vale, para
 * quando uma magia ou o Mestre trouxer o personagem de volta (consciente, com 1 PV).
 */
export function DeadPanel({ act, titleRef }: { act: DeathSaveAct; titleRef: RefObject<HTMLHeadingElement | null> }) {
  return (
    <Section title="Morto" headingRef={titleRef}>
      <Card className="grid gap-3">
        <p className="text-small text-ink-muted">
          Cura comum não traz de volta. Se uma magia ou o Mestre trouxer o personagem de volta, toque abaixo.
        </p>
        <Button className="justify-self-start" onClick={() => act((st, sh) => revive(st, sh))}>Fui revivido</Button>
      </Card>
    </Section>
  )
}
