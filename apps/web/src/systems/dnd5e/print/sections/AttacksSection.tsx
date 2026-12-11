import { PrintNote, PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintTable, type PrintColumn, type PrintTableRow } from '../../../../core/ui/print/PrintLists'
import { ABILITY_LABELS } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getSheetAttacks, type SheetAttack } from '@rpg/rules/systems/dnd5e/utils/attackUtils'
import { describeAttacksPerAction } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { getSpellSaveDC, formatSpellAttackBonus, describeCastingAids } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { formatAttackDamage } from '@rpg/rules/systems/dnd5e/utils/weaponFormat'
import type { PrintSheet } from '../printSheet'

const ATTACK_COLUMNS: readonly PrintColumn[] = [
  { label: 'Ataque' },
  { label: 'Bônus', align: 'right', cellClassName: 'font-semibold' },
  { label: 'Dano' },
  { label: 'Atributo', cellClassName: 'text-print-muted' },
  { label: 'Propriedades', cellClassName: 'text-sheet-small text-print-muted' },
]

/**
 * A linha de um ataque: o "2×" do Ataque Extra, o nome e a falta de proficiência, o bônus, o dano, o
 * atributo e as propriedades. A nota (o que depende da situação: o Dano de Fúria, o Duelismo) vai
 * embaixo dele, de ponta a ponta.
 */
function attackRow(attack: SheetAttack): PrintTableRow {
  return {
    cells: [
      <>
        {attack.attacksPerAction > 1 && <span className="font-semibold text-print-muted">{attack.attacksPerAction}× </span>}
        {attack.name}
        {!attack.proficient && <span className="text-sheet-small text-print-muted"> (sem proficiência)</span>}
      </>,
      attack.attackBonus,
      formatAttackDamage(attack),
      attack.ability,
      attack.properties || '—',
    ],
    note: attack.notes.length > 0 ? attack.notes.join(' · ') : undefined,
  }
}

/**
 * Os ataques e a conjuração. Uma linha por arma carregada e o golpe desarmado, com o Estilo de Luta e
 * as Artes Marciais já no número (attackUtils); o que depende da situação vai na nota do ataque. O
 * Ataque Extra e a Lâmina Sedenta (com a condição, fora do número) vêm embaixo, e depois a CD, o
 * ataque e o atributo de cada classe que conjura, com o foco e os rituais.
 */
export function AttacksSection({ sheet }: { sheet: PrintSheet }) {
  const { draft, finalScores, level, casters, isMulticlass } = sheet
  return (
    <PrintSection title="Ataques & Conjuração">
      <PrintTable columns={ATTACK_COLUMNS} rows={getSheetAttacks(draft, finalScores).map(attackRow)} />
      {describeAttacksPerAction(draft).map(line => (
        <PrintNote key={line} className="mt-1">{line}</PrintNote>
      ))}
      {casters.map(({ cls, casting }) => {
        const sc = casting.spellcasting
        const aids = describeCastingAids(sc)
        // A conjuração da subclasse (o Cavaleiro e o Trapaceiro Arcanos) diz de quem é, mesmo sem multiclasse.
        const showLabel = isMulticlass || casting.casterId !== cls.id
        return (
          <div key={cls.id} className="mt-1.5">
            <p>
              {showLabel && <strong className="font-semibold">{casting.label} — </strong>}
              Magia · CD: <strong className="font-semibold">{getSpellSaveDC(sc, finalScores, level)}</strong>
              {' · '}Ataque: <strong className="font-semibold">{formatSpellAttackBonus(sc, finalScores, level)}</strong>
              {' · '}Atributo: {ABILITY_LABELS[sc.ability].short}
            </p>
            {aids.focus && <PrintNote>{aids.focus}</PrintNote>}
            {aids.ritual && <PrintNote>{aids.ritual}</PrintNote>}
          </div>
        )
      })}
    </PrintSection>
  )
}
