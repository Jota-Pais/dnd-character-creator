import { PrintGrid, PrintNote } from '../../../../core/ui/print/PrintBlocks'
import { PrintStat } from '../../../../core/ui/print/PrintNumbers'
import { getRace, getSubrace, getEffectiveDarkvision } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils'
import { getHitDicePool } from '@rpg/rules/systems/dnd5e/utils/multiclassUtils'
import { calculateModifier, formatModifier, formatMeters } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { formatArmorClassBreakdown } from '@rpg/rules/systems/dnd5e/utils/armorClassUtils'
import { getSkillChecks, getPassiveScore } from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'
import {
  getInitiativeBonusTotal, getSheetSpeed, describeSpeedBonuses, getConditionalAcBonuses, getSheetArmorClass,
  getDamageDefenses, describeDamageDefenses,
} from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { LabeledLine } from '../sheetParts'
import type { PrintSheet } from '../printSheet'

/**
 * Os números de combate em caixa e, embaixo, o que os explica: a conta da CA, o deslocamento que o
 * equipamento muda (somado ou não, com o motivo), as defesas e a CA que vale só numa situação (fora
 * do número, com a condição, para valer na mesa sem inflar a ficha).
 */
export function CombatBlock({ sheet }: { sheet: PrintSheet }) {
  const { draft, finalScores, level, hp } = sheet
  const race = draft.race ? getRace(draft.race) : undefined
  const subrace = race && draft.subrace ? getSubrace(race, draft.subrace) ?? null : null
  const cls = draft.class ? getClass(draft.class) : undefined

  const armorClass = getSheetArmorClass(draft, finalScores)
  const speed = getSheetSpeed(draft, finalScores)
  const speedLines = describeSpeedBonuses(draft, finalScores)
  const initiative = calculateModifier(finalScores.DEX) + getInitiativeBonusTotal(draft)
  const darkvision = race ? getEffectiveDarkvision(race, subrace) : 0
  const passivePerception = getPassiveScore(draft, 'perception', getSkillChecks(draft, finalScores))
  const defenseLines = describeDamageDefenses(getDamageDefenses(draft))
  const conditionalAc = getConditionalAcBonuses(draft)

  return (
    <div className="grid gap-1.5">
      <PrintGrid cols={4}>
        <PrintStat label="Classe de Armadura" value={armorClass.value} />
        <PrintStat label="Iniciativa" value={formatModifier(initiative)} />
        <PrintStat label="Pontos de Vida" value={hp ?? '—'} />
        <PrintStat label="Dados de Vida" value={cls ? getHitDicePool(draft).map(p => `${p.count}d${p.die}`).join(' + ') : '—'} />
        <PrintStat label="Deslocamento" value={speed !== null ? formatMeters(speed) : '—'} />
        <PrintStat label="Percepção Passiva" value={passivePerception} />
        <PrintStat label="Visão no Escuro" value={darkvision > 0 ? formatMeters(darkvision) : '—'} />
        <PrintStat label="Nível" value={level} />
      </PrintGrid>
      <div>
        <PrintNote>
          CA {armorClass.value} = {formatArmorClassBreakdown(armorClass)}
          {armorClass.stealthDisadvantage && ' · armadura impõe desvantagem em Furtividade'}
        </PrintNote>
        {speedLines.length > 0 && <PrintNote>{speedLines.join(' · ')}</PrintNote>}
        {defenseLines.length > 0 && <LabeledLine label="Defesas">{defenseLines.join(' · ')}</LabeledLine>}
        {conditionalAc.length > 0 && (
          <p>{conditionalAc.map(bonus => `+${bonus.value} de CA ${bonus.condition} (${bonus.source})`).join(' · ')}</p>
        )}
      </div>
    </div>
  )
}
