import type { ReactNode } from 'react'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { ATTRIBUTE_ABBREV, formatDicePool } from '@rpg/rules/systems/ordem/utils/attributeUtils'
import { getSheetWeaponAttacks, type OrdemWeaponAttack } from '@rpg/rules/systems/ordem/utils/ordemWeaponUtils'
import { getExtraDamageDiceNotes } from '@rpg/rules/systems/ordem/utils/sheetEffects'
import { PrintEntry, PrintNote, PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintTable, type PrintColumn } from '../../../../core/ui/print/PrintLists'
import { blankRows, formatBonus } from '../printRows'

const COLUMNS: readonly PrintColumn[] = [{ label: 'Arma' }, { label: 'Teste' }, { label: 'Dano' }, { label: 'Crítico' }, { label: 'Alcance' }]

/** A tabela tem pelo menos três linhas: as que faltam ficam em branco, para anotar na mesa. */
const MIN_ROWS = 3

/** A linha de um ataque: o teste com a perícia, o atributo, os dados e o bônus, e o porquê de o pool ter caído. */
function attackRow(attack: OrdemWeaponAttack): ReactNode[] {
  return [
    <strong className="font-semibold">{attack.name}</strong>,
    <>
      {attack.skill} ({ATTRIBUTE_ABBREV[attack.attributeUsed]}) {formatDicePool({ dice: attack.rollDice, mode: attack.rollMode })}{' '}
      <strong className="font-semibold">{formatBonus(attack.attackBonus)}</strong>
      {attack.dicePenaltyNotes.length > 0 && (
        <span className="text-sheet-small leading-none text-print-muted"> ({attack.dicePenaltyNotes.join(', ')})</span>
      )}
    </>,
    attack.damage,
    attack.critical,
    attack.range,
  ]
}

/**
 * Os ataques: uma linha por arma (e pelo arremesso da que tem alcance), a coronhada e o desarmado,
 * com as linhas em branco. Em cima, o dano extra do NEX (o Ataque Furtivo); embaixo, as regras
 * próprias de cada arma, pelo nome dela.
 */
export function AttacksSection({ draft }: { draft: OrdemCharacterDraft }) {
  const attacks = getSheetWeaponAttacks(draft)
  const extraDice = getExtraDamageDiceNotes(draft)
  return (
    <PrintSection title="Ataques">
      {extraDice.length > 0 && (
        <div className="mb-1">
          {extraDice.map(extra => (
            <PrintEntry key={extra.source} term={`${extra.source}:`}>
              +{extra.dice} de dano no seu NEX (condições em Habilidades).
            </PrintEntry>
          ))}
        </div>
      )}
      {/* A entrelinha justa das perícias: as duas tabelas da página 1 com o mesmo passo. */}
      <PrintTable
        className="leading-tight"
        columns={COLUMNS}
        rows={[...attacks.map(attackRow), ...blankRows(MIN_ROWS - attacks.length, COLUMNS.length)]}
      />
      {attacks
        .filter(attack => attack.notes.length > 0)
        .map((attack, i) => (
          <PrintNote key={i} className="mt-0.5">
            <strong className="font-semibold text-print-ink">{attack.name}.</strong> {attack.notes.join(' ')}
          </PrintNote>
        ))}
    </PrintSection>
  )
}
