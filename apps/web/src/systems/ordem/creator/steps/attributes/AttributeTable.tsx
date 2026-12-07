import { Fragment, useId } from 'react'
import type { AttributeId } from '@rpg/rules/systems/ordem/types/attribute'
import { Stepper } from '../../../../../core/ui/choice/Stepper'
import { FinalCell, TableHead, type LimitReason } from '../../../../../core/ui/creator/scoreTable'
import { ChangeAnnouncer } from '../../../../../core/ui/layers/ChangeAnnouncer'
import type { AttributeRowView } from './useAttributesStepView'

export interface AttributeTableProps {
  rows: readonly AttributeRowView[]
  /** "Sobram 4 pontos.": em cima da tabela, dito a cada mudança. */
  budget: string
  /** A coluna Final, com um aumento de atributo alcançado. */
  showFinal: boolean
  /** Falta acertar os valores: a tabela é o item do "Resolver agora". */
  pending: boolean
  onChange: (attribute: AttributeId, value: number) => void
}

/** O motivo do botão apagado (ou o valor que não vale) e, com a Ajuda, a rolagem e o que soma na ficha. */
function RowLines({ row, wide, noteId }: { row: AttributeRowView; wide: boolean; noteId: string }) {
  if (!row.note && !row.help) return null
  return (
    <div className={wide ? 'col-span-3 -mt-1 grid gap-0.5' : 'col-span-2 -mt-1 grid gap-0.5'}>
      {row.note && (
        <p id={noteId} className={row.note.tone === 'problem' ? 'text-meta text-warning' : 'text-meta text-ink-faint'}>{row.note.text}</p>
      )}
      {row.help && (
        <>
          <p className="text-small font-medium text-accent">{row.help.roll}</p>
          <p className="text-small font-medium text-accent">{row.help.sheet}</p>
        </>
      )}
    </div>
  )
}

/**
 * Os cinco atributos com o "−" e o "+" (DESIGN.md, Escolha): o "+" só vai até o máximo ou até onde os
 * pontos pagam, e o "−" não deixa dois atributos em 0. O motivo do botão apagado fica embaixo da linha;
 * o que sobra dos pontos, em cima, dito a cada mudança; e o botão apagado diz o seu ao leitor de tela.
 * Com um aumento alcançado, a coluna Final.
 */
export function AttributeTable({ rows, budget, showFinal, pending, onChange }: AttributeTableProps) {
  const id = useId()
  const budgetId = `${id}-budget`
  const noteId = (row: AttributeRowView) => `${id}-${row.id}`
  const reasonId = (row: AttributeRowView, reason: LimitReason | null) =>
    reason === 'budget' ? budgetId : reason === 'note' && row.note ? noteId(row) : undefined
  return (
    <div className="grid gap-3">
      <p id={budgetId} className="font-semibold text-ink tabular-nums">{budget}</p>
      <ChangeAnnouncer text={budget} />
      <div
        data-pending-target={pending ? '' : undefined}
        className={
          showFinal
            ? 'grid grid-cols-[minmax(0,1fr)_auto_3.5rem] items-center gap-x-2 gap-y-2'
            : 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2'
        }
      >
        <TableHead labels={showFinal ? ['Atributo', 'Valor', 'Final'] : ['Atributo', 'Valor']} finalColumn={showFinal} />
        {rows.map(row => (
          <Fragment key={row.id}>
            <p className="min-w-0 font-medium text-ink">{row.name}</p>
            <Stepper
              label={row.name}
              value={row.value}
              min={row.min}
              max={row.max}
              onValueChange={value => onChange(row.id, value)}
              decreaseLabel={`Diminuir ${row.name}`}
              increaseLabel={`Aumentar ${row.name}`}
              decreaseDescribedBy={reasonId(row, row.reasons.decrease)}
              increaseDescribedBy={reasonId(row, row.reasons.increase)}
            />
            {showFinal && <FinalCell text={String(row.final)} />}
            <RowLines row={row} wide={showFinal} noteId={noteId(row)} />
          </Fragment>
        ))}
      </div>
    </div>
  )
}
