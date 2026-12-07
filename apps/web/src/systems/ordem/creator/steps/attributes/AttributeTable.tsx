import { Fragment } from 'react'
import type { AttributeId } from '@rpg/rules/systems/ordem/types/attribute'
import { Stepper } from '../../../../../core/ui/choice/Stepper'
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

/** O cabeçalho das colunas, só para a vista: cada célula já diz ao leitor de tela o que é. */
function TableHead({ labels }: { labels: readonly string[] }) {
  return labels.map((label, index) => (
    <span
      key={label}
      aria-hidden="true"
      className={index === labels.length - 1 && labels.length > 2 ? 'text-right text-eyebrow text-ink-faint uppercase' : 'text-eyebrow text-ink-faint uppercase'}
    >
      {label}
    </span>
  ))
}

/** O valor no NEX da ficha. O espaço depois do "final" fica fora do `span`, para o nome não colar nele. */
function FinalCell({ text }: { text: string }) {
  return (
    <p className="text-right font-semibold text-ink tabular-nums">
      <span className="sr-only">final</span> {text}
    </p>
  )
}

/** O motivo do botão apagado (ou o valor que não vale) e, com a Ajuda, a rolagem e o que soma na ficha. */
function RowLines({ row, wide }: { row: AttributeRowView; wide: boolean }) {
  if (!row.note && !row.help) return null
  return (
    <div className={wide ? 'col-span-3 -mt-1 grid gap-0.5' : 'col-span-2 -mt-1 grid gap-0.5'}>
      {row.note && <p className={row.note.tone === 'problem' ? 'text-meta text-warning' : 'text-meta text-ink-faint'}>{row.note.text}</p>}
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
 * o que sobra dos pontos, em cima, dito a cada mudança. Com um aumento alcançado, a coluna Final.
 */
export function AttributeTable({ rows, budget, showFinal, pending, onChange }: AttributeTableProps) {
  return (
    <div className="grid gap-3">
      <p className="font-semibold text-ink tabular-nums">{budget}</p>
      <ChangeAnnouncer text={budget} />
      <div
        data-pending-target={pending ? '' : undefined}
        className={
          showFinal
            ? 'grid grid-cols-[minmax(0,1fr)_auto_3.5rem] items-center gap-x-2 gap-y-2'
            : 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2'
        }
      >
        <TableHead labels={showFinal ? ['Atributo', 'Valor', 'Final'] : ['Atributo', 'Valor']} />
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
            />
            {showFinal && <FinalCell text={String(row.final)} />}
            <RowLines row={row} wide={showFinal} />
          </Fragment>
        ))}
      </div>
    </div>
  )
}
