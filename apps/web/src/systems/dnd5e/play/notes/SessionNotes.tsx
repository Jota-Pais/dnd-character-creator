import { useCallback, useEffect, useRef, useState } from 'react'
import { setNote } from '@rpg/rules/systems/dnd5e/utils/playState'
import { Section } from '../../../../core/ui/content/Section'
import { TextAreaField } from '../../../../core/ui/fields/TextAreaField'
import { registerPendingEdit } from '../../stores/playStore'
import { FreeRoller } from './FreeRoller'
import { RollHistory } from './RollHistory'
import type { PlayTabProps } from '../usePlayView'

/** Quanto esperar sem digitar antes de gravar a nota: cada pausa vira um passo do desfazer. */
const NOTE_SAVE_DELAY_MS = 800

/**
 * As notas da sessão, na folha do "⋯" do topo: a anotação livre, gravada sozinha numa pausa da
 * digitação (e ao sair do campo), sem travar quem digita; e, só com os dados do app ligados, o
 * rolador livre e o histórico curto das rolagens, com o "Nova sessão".
 */
export function SessionNotes({ state, appDice, run }: PlayTabProps) {
  // O texto em edição ainda não gravado; null mostra o do estado (e acompanha o desfazer).
  const [pending, setPending] = useState<string | null>(null)
  const latest = useRef<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const flush = useCallback(() => {
    if (timer.current !== null) {
      clearTimeout(timer.current)
      timer.current = null
    }
    const text = latest.current
    if (text === null) return
    latest.current = null
    // Em segundo plano: o autosave não apaga o aviso da última ação (a CD da concentração).
    run(st => setNote(st, text), { background: true })
    setPending(p => (p === text ? null : p))
  }, [run])

  // Fechar a folha, sair do jogo ou esconder a página não perde o que foi digitado: o playStore
  // chama o flush ao fechar e ao a tela sumir; o desmontar grava o que restar.
  useEffect(() => {
    const unregister = registerPendingEdit(flush)
    return () => {
      unregister()
      flush()
    }
  }, [flush])

  function handleChange(text: string) {
    setPending(text)
    latest.current = text
    if (timer.current !== null) clearTimeout(timer.current)
    timer.current = setTimeout(flush, NOTE_SAVE_DELAY_MS)
  }

  return (
    <div className="grid gap-6">
      <TextAreaField
        id="play-note"
        label="Anotações"
        value={pending ?? state.note}
        onValueChange={handleChange}
        onBlur={flush}
        placeholder="O nome da taverna, a dívida com o anão…"
        hint="Grava sozinha enquanto você escreve."
      />
      {appDice && (
        <Section title="Rolador livre" level={3}>
          <FreeRoller />
        </Section>
      )}
      {appDice && <RollHistory rolls={state.rolls} />}
    </div>
  )
}
