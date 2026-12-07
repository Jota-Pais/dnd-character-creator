import { Fragment, useId } from 'react'
import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import { LinkButton } from '../../../../../core/ui/actions/LinkButton'
import { ToggleRow } from '../../../../../core/ui/choice/ToggleRow'
import { FinalCell, TableHead } from '../../../../../core/ui/creator/scoreTable'
import type { AbilityRowView, AssignView } from './useAbilitiesStepView'

export interface AssignTableProps {
  assign: AssignView
  rows: readonly AbilityRowView[]
  /** Falta distribuir: o primeiro atributo sem valor é o item do "Resolver agora". */
  pending: boolean
  onTap: (ability: AbilityScore) => void
  onReset: () => void
}

/**
 * A distribuição por toque (o protótipo, sAtributos): os valores do conjunto, com os usados riscados,
 * e uma linha por atributo, com o valor à direita e o final ao lado. Cada toque dá o maior valor que
 * sobrou; o toque de novo o devolve. O "Recomeçar" fica no lugar e se apaga sem nada a recomeçar, para
 * o foco não cair no vazio.
 */
export function AssignTable({ assign, rows, pending, onTap, onReset }: AssignTableProps) {
  const id = useId()
  const target = pending ? (rows.find(row => row.base === null) ?? rows[0])?.ability : null
  return (
    <div className="grid gap-3">
      <p className="text-small text-ink-muted">Toque nos atributos do mais importante para o menos: cada toque dá o maior valor que sobrou.</p>
      {/* O que sobra o leitor de tela ouve na frase embaixo; os números riscados são só para a vista. */}
      <div aria-hidden="true" className="flex flex-wrap gap-1.5">
        {assign.pool.map((item, index) => (
          <span
            key={index}
            data-used={item.used || undefined}
            className="min-w-9 rounded-chip bg-raised px-1.5 py-1 text-center font-semibold text-ink tabular-nums data-used:font-normal data-used:text-ink-faint data-used:line-through"
          >
            {item.value}
          </span>
        ))}
      </div>
      <p className="sr-only">{assign.remaining}</p>
      <div className="grid grid-cols-[minmax(0,1fr)_3.5rem] items-center gap-x-2 gap-y-2">
        <TableHead labels={['Atributo', 'Final']} />
        {rows.map(row => (
          <Fragment key={row.ability}>
            <div data-pending-target={row.ability === target ? '' : undefined}>
              <ToggleRow
                name={row.name}
                meta={row.base ?? 'tocar'}
                pressed={row.base !== null}
                onPressedChange={() => onTap(row.ability)}
                describedBy={`${id}-${row.ability}`}
              />
            </div>
            <FinalCell id={`${id}-${row.ability}`} text={row.finalText} />
          </Fragment>
        ))}
      </div>
      <LinkButton className="justify-self-start" disabled={!assign.canReset} onClick={onReset}>
        Recomeçar a distribuição
      </LinkButton>
    </div>
  )
}
