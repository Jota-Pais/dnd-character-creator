import { Dialog } from '../layers/Dialog'
import type { ChangeAsking } from './changeQuestion'

/**
 * O diálogo da troca perguntada (`useAskedChange`), montado só enquanto ela espera a resposta: a
 * pergunta, o verbo que troca e o que mantém. Confirmada a troca que leva quem abriu o diálogo, o foco
 * vai ao `focusAway` dela.
 */
export function ChangeDialog({ asking }: { asking: Pick<ChangeAsking, 'asked' | 'confirm' | 'cancel'> }) {
  const { asked, confirm, cancel } = asking
  if (!asked) return null
  return <Dialog {...asked.question} onConfirm={confirm} onCancel={cancel} onFocusAway={asked.focusAway} />
}
