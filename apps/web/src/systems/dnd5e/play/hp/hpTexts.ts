import { useSyncExternalStore } from 'react'
import type { HpAction } from './hpEntry'

/** Cada lado do "O que aplicar": o nome, o rótulo do campo com ele escolhido e a ajuda do campo. */
export const HP_ACTIONS: readonly { id: HpAction; label: string; field: string; help: string }[] = [
  {
    id: 'damage', label: 'Dano', field: 'Quanto de dano',
    help: 'O dano total que você sofreu (quem atacou diz o valor). Os PV temporários são gastos primeiro.',
  },
  {
    id: 'heal', label: 'Cura', field: 'Quanto de cura',
    help: 'Quanto você recuperou. Não passa do seu máximo; o que sobrar se perde.',
  },
  {
    id: 'temp', label: 'PV temporários', field: 'Quantos PV temporários',
    help: 'Uma reserva que some antes dos seus PV. Não se soma a outra: se já tiver, você escolhe com qual ficar.',
  },
]

/**
 * O que o campo ensina sem lado escolhido. No computador, o atalho com sinal ("−7", "+5"); no
 * celular e no tablet (ponteiro grosso) o teclado numérico do iPhone não tem sinal, e o texto leva
 * ao "O que aplicar". O atalho com sinal vale nos dois.
 */
const ENTRY_TEXT = {
  fine: {
    label: 'Dano ou cura (−7 é dano, +5 é cura)',
    placeholder: '−7 ou +5',
    hint: 'Escolha Dano ou Cura, ou digite com o sinal: −7 é dano, +5 é cura.',
    invalid: 'Digite só o número, com − na frente para dano ou + para cura.',
  },
  coarse: {
    label: 'Dano ou cura',
    placeholder: '0',
    hint: 'Escolha Dano, Cura ou PV temporários e digite o valor.',
    invalid: 'Digite só o número.',
  },
}

export type EntryTexts = (typeof ENTRY_TEXT)['fine']

const COARSE_POINTER = '(pointer: coarse)'
const isCoarsePointer = () => window.matchMedia?.(COARSE_POINTER).matches ?? false
function subscribeCoarsePointer(onChange: () => void) {
  const query = window.matchMedia?.(COARSE_POINTER)
  query?.addEventListener?.('change', onChange)
  return () => query?.removeEventListener?.('change', onChange)
}

/** Os textos do campo para o ponteiro de agora, acompanhando a troca (o tablet com teclado e mouse). */
export function useEntryTexts(): EntryTexts {
  return useSyncExternalStore(subscribeCoarsePointer, isCoarsePointer) ? ENTRY_TEXT.coarse : ENTRY_TEXT.fine
}
