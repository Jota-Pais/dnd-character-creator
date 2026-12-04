import { Fragment } from 'react'
import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import { Stepper } from '../../../../../core/ui/choice/Stepper'
import { Note } from '../../../../../core/ui/content/Note'
import { ChangeAnnouncer } from '../../../../../core/ui/layers/ChangeAnnouncer'
import { FinalCell, TableHead } from './abilityTable'
import type { AbilityRowView } from './useAbilitiesStepView'

export interface SpendTableProps {
  rows: readonly AbilityRowView[]
  /** Na compra: "Sobram 12 pontos de 27." */
  budget: string | null
  /** O custo de cada valor, ou a faixa do livre. */
  note: string | null
  /** Falta acertar os valores: a tabela é o item do "Resolver agora". */
  pending: boolean
  onChange: (ability: AbilityScore, value: number) => void
}

/**
 * A compra de pontos e o modo livre: o "−" e o "+" de cada atributo, com o final ao lado. Na compra, o
 * "+" só vai até onde os pontos pagam, e cada linha diz o custo do valor; o que sobra fica em cima e é
 * dito a cada mudança.
 */
export function SpendTable({ rows, budget, note, pending, onChange }: SpendTableProps) {
  return (
    <div className="grid gap-3">
      {budget && (
        <>
          <p className="font-semibold text-ink tabular-nums">{budget}</p>
          <ChangeAnnouncer text={budget} />
        </>
      )}
      <div data-pending-target={pending ? '' : undefined} className="grid grid-cols-[minmax(0,1fr)_auto_3.5rem] items-center gap-x-2 gap-y-2">
        <TableHead labels={['Atributo', 'Valor', 'Final']} />
        {rows.map(row => {
          const range = row.range ?? { min: 3, max: 18 }
          return (
            <Fragment key={row.ability}>
              <div className="min-w-0">
                <p className="font-medium text-ink">{row.name}</p>
                {row.cost && <p className="text-meta text-ink-faint">{row.cost}</p>}
              </div>
              <Stepper
                label={row.name}
                value={row.base ?? range.min}
                min={range.min}
                max={range.max}
                onValueChange={value => onChange(row.ability, value)}
                decreaseLabel={`Diminuir ${row.name}`}
                increaseLabel={`Aumentar ${row.name}`}
              />
              <FinalCell text={row.finalText} />
            </Fragment>
          )
        })}
      </div>
      {note && <Note>{note}</Note>}
    </div>
  )
}
