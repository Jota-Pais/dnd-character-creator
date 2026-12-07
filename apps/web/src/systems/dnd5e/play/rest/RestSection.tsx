import { useRef } from 'react'
import { flushSync } from 'react-dom'
import { usePlayStore, type RestPanel } from '../../stores/playStore'
import { LongRestPanel } from './LongRestPanel'
import { ShortRestPanel } from './ShortRestPanel'
import { useBackHandler } from '../../../../core/navigation/back'
import type { PlayTabProps } from '../usePlayView'

/**
 * Os dois descansos; um painel aberto por vez, cada um com o seu "Concluir"/"Cancelar". O painel
 * fecha pelo próprio botão e some com ele: o foco volta ao botão do descanso, que fica.
 */
export function RestSection(view: PlayTabProps) {
  // No playStore, não aqui: a aba desmonta ao trocar, e o descanso em curso não pode sumir.
  const open = usePlayStore(s => s.restPanel)
  const setOpen = usePlayStore(s => s.setRestPanel)
  const toggles = useRef<Partial<Record<RestPanel, HTMLButtonElement | null>>>({})
  function close() {
    flushSync(() => setOpen(null))
    if (open) toggles.current[open]?.focus()
  }
  // O voltar do Android (core/navigation/back.ts) fecha o painel aberto, como o "Cancelar", antes
  // de sair do jogo. Com a aba fechada o painel não está à vista, e o voltar é o da tela.
  useBackHandler(open ? close : null, 'overlay')
  const tabs = [
    { id: 'short' as const, label: 'Descanso curto' },
    { id: 'long' as const, label: 'Descanso longo' },
  ]
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1.5">
        {tabs.map(t => (
          <button
            key={t.id}
            ref={el => { toggles.current[t.id] = el }}
            onClick={() => setOpen(open === t.id ? null : t.id)}
            aria-expanded={open === t.id}
            className={[
              'min-h-10 rounded-lg border px-2 text-sm transition-colors',
              open === t.id
                ? 'border-gold-500 bg-gold-900 text-gold-300'
                : 'border-parchment-800 text-parchment-300 hover:border-parchment-600',
            ].join(' ')}
          >
            {t.label}
          </button>
        ))}
      </div>
      {open === 'short' && <ShortRestPanel view={view} onClose={close} />}
      {open === 'long' && <LongRestPanel view={view} onClose={close} />}
    </div>
  )
}
