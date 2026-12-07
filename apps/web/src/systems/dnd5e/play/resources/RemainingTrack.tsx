import { useState, type FormEvent } from 'react'
import { Button } from '../../../../core/ui/actions/Button'
import { NumberField } from '../../../../core/ui/fields/NumberField'
import { ChangeAnnouncer } from '../../../../core/ui/layers/ChangeAnnouncer'

/**
 * O poço grande (o Chi do monge alto, a Cura pelas Mãos em PV): "Restam X de Y", com o −1 e o +1 e,
 * quando o gasto vem em quantidades (`amountInput`), o campo para gastar várias de uma vez. Os botões
 * se apagam no limite e ficam no lugar, com o foco: o −1 que zera, o +1 que enche e o "Gastar" que
 * esvazia o campo. Apagados, não fazem nada.
 */
export function RemainingTrack({ label, unitLabel, total, available, amountInput, onSpend, onRecover }: {
  /** O nome do recurso: "Cura pelas Mãos". */
  label: string
  /** "PV", "pontos". */
  unitLabel: string
  total: number
  available: number
  amountInput?: boolean
  onSpend: (amount: number) => void
  onRecover: (amount: number) => void
}) {
  const [text, setText] = useState('')
  const amount = /^\d+$/.test(text.trim()) ? Number(text.trim()) : null
  const valid = amount !== null && amount >= 1

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    onSpend(amount)
    setText('')
  }

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-body text-ink" data-testid={`remaining-${label}`}>
          Restam <span className="font-semibold tabular-nums">{available}</span> de {total} {unitLabel}
        </p>
        {/* O número muda sem aviso: o leitor de tela ouve a contagem nova. */}
        <ChangeAnnouncer text={`${label}: restam ${available} de ${total} ${unitLabel}`} />
        <Button aria-label={`Gastar 1: ${label}`} disabled={available <= 0} onClick={() => onSpend(1)}>
          −1
        </Button>
        <Button aria-label={`Recuperar 1: ${label}`} disabled={available >= total} onClick={() => onRecover(1)}>
          +1
        </Button>
      </div>
      {amountInput && (
        // noValidate: o "Gastar" apagado não faz nada; a validação do navegador entraria antes do
        // onSubmit, com o balão e o foco no campo (o teclado do celular).
        <form noValidate onSubmit={handleSubmit} className="flex items-end gap-2">
          <NumberField label={`Quanto gastar: ${label}`} placeholder="Quanto" value={text} onValueChange={setText} className="min-w-0 flex-1" />
          <Button type="submit" disabled={!valid}>
            Gastar
          </Button>
        </form>
      )}
    </div>
  )
}
