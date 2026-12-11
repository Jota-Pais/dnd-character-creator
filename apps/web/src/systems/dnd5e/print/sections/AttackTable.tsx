import { cx } from '../../../../core/ui/cx'
import { formatAttackDamage } from '@rpg/rules/systems/dnd5e/utils/weaponFormat'
import type { SheetAttack } from '@rpg/rules/systems/dnd5e/utils/attackUtils'

const COLUMNS = [
  { label: 'Ataque', align: 'text-left' },
  { label: 'Bônus', align: 'text-right' },
  { label: 'Dano', align: 'text-left' },
  { label: 'Atributo', align: 'text-left' },
  { label: 'Propriedades', align: 'text-left' },
] as const

const CELL = 'py-0.5 pr-2 align-baseline tabular-nums first:pl-1 last:pr-1'

/**
 * A tabela de ataques, no desenho da `PrintTable` do núcleo, com o que ela ainda não tem: a nota do
 * ataque (o que depende da situação: o Dano de Fúria, o Duelismo) numa linha embaixo dele, de ponta a
 * ponta. Cada ataque é um grupo de linhas (`tbody`), com o filete embaixo, que não se parte entre
 * duas folhas: a nota não fica longe do ataque. O cabeçalho tem o mesmo recuo das células (sem ele, o
 * "Bônus", à direita, encostava no "Dano"), e a célula alinha pela linha de base: as propriedades,
 * em letra miúda, não sobem.
 */
export function AttackTable({ attacks }: { attacks: readonly SheetAttack[] }) {
  return (
    <table className="w-full border-collapse text-sheet-body">
      <thead>
        <tr>
          {COLUMNS.map(column => (
            <th
              key={column.label}
              scope="col"
              className={cx('border-b border-print-ink py-0.5 pr-2 text-sheet-label font-semibold uppercase text-print-ink first:pl-1 last:pr-1', column.align)}
            >
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      {attacks.map(attack => (
        <tbody key={attack.key} className="break-inside-avoid border-b border-print-line/60 last:border-b-0 odd:bg-print-line/20">
          <tr>
            <td className={CELL}>
              {attack.attacksPerAction > 1 && <span className="font-semibold text-print-muted">{attack.attacksPerAction}× </span>}
              {attack.name}
              {!attack.proficient && <span className="text-sheet-small text-print-muted"> (sem proficiência)</span>}
            </td>
            <td className={cx(CELL, 'text-right font-semibold')}>{attack.attackBonus}</td>
            <td className={CELL}>{formatAttackDamage(attack)}</td>
            <td className={cx(CELL, 'text-print-muted')}>{attack.ability}</td>
            <td className={cx(CELL, 'text-sheet-small text-print-muted')}>{attack.properties || '—'}</td>
          </tr>
          {attack.notes.length > 0 && (
            <tr>
              <td colSpan={COLUMNS.length} className="pr-1 pb-0.5 pl-4 text-sheet-small text-print-muted">
                {attack.notes.join(' · ')}
              </td>
            </tr>
          )}
        </tbody>
      ))}
    </table>
  )
}
