import { useRef } from 'react'
import { getPlayDamageDefenses } from '@rpg/rules/systems/dnd5e/utils/playState'
import { describeDamageDefenses } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { Card } from '../../../../core/ui/content/Card'
import { Section } from '../../../../core/ui/content/Section'
import { ACTIVE_EFFECTS_SECTION_ID, ActiveEffectsSection } from './ActiveEffectsSection'
import { ConcentrationSection } from './ConcentrationSection'
import { ConditionsList } from './ConditionsList'
import { ExhaustionSection } from './ExhaustionSection'
import { WORN_EQUIPMENT_SECTION_ID, WornEquipmentSection } from '../gear/WornEquipmentSection'
import { BAG_SECTION_ID, BagSection } from '../gear/BagSection'
import { ResourcesSection } from '../resources/ResourcesSection'
import { RestSection } from '../rest/RestSection'
import type { PlayTabProps } from '../usePlayView'

/** A seção dos descansos: o "Descanso" dos chips do topo leva até ela. */
export const REST_SECTION_ID = 'play-rests'

/** As seções a que os chips do topo levam: a condição, a exaustão e a concentração. */
export const CONDITIONS_SECTION_ID = 'play-conditions'
export const EXHAUSTION_SECTION_ID = 'play-exhaustion'
export const CONCENTRATION_SECTION_ID = 'play-concentration'

/**
 * As defesas contra dano em vigor, só leitura: as da ficha e as das condições (o Petrificado), com o
 * mesmo texto da Revisão e do PDF. A folha de PV as aplica quando o jogador toca o tipo do dano.
 */
function DefensesList({ lines }: { lines: string[] }) {
  return (
    <Card list>
      <ul className="divide-y divide-line" data-testid="damage-defenses">
        {lines.map(line => (
          <li key={line} className="py-3 text-body text-ink">{line}</li>
        ))}
      </ul>
    </Card>
  )
}

/**
 * Aba "Estado", na ordem da arquitetura do redesenho: os efeitos ativos (a Fúria de quem a tem, as
 * magias recebidas e o "Recebeu uma magia?"), as condições, a exaustão, a concentração, as defesas
 * contra dano (só quem tem), os descansos, o equipamento vestido (só quem carrega armadura ou escudo),
 * a bolsa e os recursos (só quem tem: a Fúria, o Chi). Cada seção tem o título de `core/ui`; o das que
 * os chips do topo abrem (`id`) e o das que têm um controle que some (`headingRef`) recebe o foco.
 */
export function StatusTab(view: PlayTabProps) {
  const effectsTitle = useRef<HTMLHeadingElement>(null)
  const concentrationTitle = useRef<HTMLHeadingElement>(null)
  const wornTitle = useRef<HTMLHeadingElement>(null)
  const bagTitle = useRef<HTMLHeadingElement>(null)
  const defenseLines = describeDamageDefenses(getPlayDamageDefenses(view.state, view.sheet))
  return (
    <div className="grid gap-6">
      <Section title="Efeitos ativos" id={ACTIVE_EFFECTS_SECTION_ID} headingRef={effectsTitle}>
        <ActiveEffectsSection {...view} titleRef={effectsTitle} />
      </Section>
      <Section title="Condições" id={CONDITIONS_SECTION_ID}>
        <ConditionsList {...view} columns />
      </Section>
      <Section title="Exaustão" id={EXHAUSTION_SECTION_ID}>
        <ExhaustionSection {...view} />
      </Section>
      <Section title="Concentração" id={CONCENTRATION_SECTION_ID} headingRef={concentrationTitle}>
        <ConcentrationSection {...view} titleRef={concentrationTitle} />
      </Section>
      {defenseLines.length > 0 && (
        <Section title="Defesas">
          <DefensesList lines={defenseLines} />
        </Section>
      )}
      <Section title="Descansos" id={REST_SECTION_ID}>
        <RestSection {...view} />
      </Section>
      {view.sheet.carriedArmor.length > 0 && (
        <Section title="Equipamento vestido" id={WORN_EQUIPMENT_SECTION_ID} headingRef={wornTitle}>
          <WornEquipmentSection {...view} titleRef={wornTitle} />
        </Section>
      )}
      <Section title="Bolsa" id={BAG_SECTION_ID} headingRef={bagTitle}>
        <BagSection {...view} titleRef={bagTitle} />
      </Section>
      {view.sheet.resources.length > 0 && (
        <Section title="Recursos">
          <ResourcesSection {...view} />
        </Section>
      )}
    </div>
  )
}
