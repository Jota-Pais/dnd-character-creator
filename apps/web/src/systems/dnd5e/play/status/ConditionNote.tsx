import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import type { ConditionId } from '@rpg/rules/systems/dnd5e/types/condition'
import { CONDITION_NOTE_MAX_LENGTH } from '@rpg/rules/systems/dnd5e/types/playState'
import { setConditionNote } from '@rpg/rules/systems/dnd5e/utils/playState'
import { TextField } from '../../../../core/ui/fields/TextField'
import { registerPendingEdit } from '../../stores/playStore'
import type { PlayView } from '../usePlayView'

/**
 * A nota de duração de uma condição gravada ("até o fim do próximo turno do mago"). O app não conta
 * tempo: é só um lembrete. Grava ao sair do campo ou no Enter, para cada letra não virar um passo do
 * desfazer, e também ao trocar de aba, sair do jogo ou a página sumir (no celular, tocar num botão
 * nem sempre tira o foco do campo).
 */
export function ConditionNote({ id, name, stored, run }: {
  id: ConditionId
  name: string
  stored: string
  run: PlayView['run']
}) {
  // null = sem edição em curso: mostra o que está gravado (e acompanha o desfazer).
  const [text, setText] = useState<string | null>(null)
  const pending = useRef<string | null>(null)

  const flush = useCallback(() => {
    const typed = pending.current
    if (typed === null) return
    pending.current = null
    // Em segundo plano (não apaga o aviso da última ação). Se a condição saiu enquanto o texto
    // estava pendente, a nota vai junto com ela: nada a gravar.
    run(st => (st.conditions.includes(id) ? setConditionNote(st, id, typed) : { state: st, notices: [] }), { background: true })
  }, [id, run])

  useEffect(() => {
    const unregister = registerPendingEdit(flush)
    return () => {
      unregister()
      flush()
    }
  }, [flush])

  function handleChange(typed: string) {
    pending.current = typed
    setText(typed)
  }

  function commit() {
    flush()
    setText(null)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    commit()
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <TextField
        label={`Duração de ${name} (opcional)`}
        value={text ?? stored}
        onValueChange={handleChange}
        onBlur={commit}
        maxLength={CONDITION_NOTE_MAX_LENGTH}
        placeholder="Ex.: até o fim do próximo turno do mago"
        autoComplete="off"
      />
    </form>
  )
}
