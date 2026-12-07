import { useId, useState, type RefObject } from 'react'
import type { PlaySheet, PlayState } from '@rpg/rules/systems/dnd5e/types/playState'
import { getPlayToggles } from '@rpg/rules/systems/dnd5e/utils/playState'
import { Button } from '../../../../core/ui/actions/Button'
import { ChangeAnnouncer } from '../../../../core/ui/layers/ChangeAnnouncer'
import { describeActionCost } from '../actions/actionView'
import { getReceivableToggles, getShownToggles, togglingActions } from './effectToggles'
import { ReceivedEffectSheet } from './ReceivedEffectSheet'
import { ToggleCard } from './ToggleCard'
import type { PlayView } from '../usePlayView'

/** A seção dos efeitos ativos na aba Estado: o chip dos vitais leva até ela. */
export const ACTIVE_EFFECTS_SECTION_ID = 'play-active-effects'

/** O que muda só no número (ligado, o saldo de usos) para o leitor de tela, sem falar ao montar. */
function describeForAnnouncement(state: PlayState, sheet: PlaySheet): string {
  const on = getPlayToggles(state, sheet)
  const status = on.length > 0
    ? `Ligado: ${on.map(t => (t.option ? `${t.label} (${t.option.label})` : t.label)).join(', ')}.`
    : 'Nenhum efeito ligado.'
  const costs = sheet.toggles.flatMap(t => {
    const action = togglingActions(sheet, t.id).on
    return action ? describeActionCost(action, state, sheet).map(c => c.replace(/^gasta \d+ /, '')) : []
  })
  return [status, ...costs].join(' ')
}

/**
 * Efeitos ativos: os efeitos que a ficha liga em jogo (`sheet.toggles`: a Fúria), cada um com o botão
 * que roda a ação que o liga ou o encerra (`performAction`), e as magias recebidas ligadas; no fim, o
 * "Recebeu uma magia?", que abre o catálogo (`ReceivedEffectSheet`). Ligado, o efeito muda os números
 * das outras abas (o dano das armas, a vantagem em Força, a CA, as defesas da folha de PV); o chip
 * dos vitais traz até aqui.
 */
export function ActiveEffectsSection({ titleRef, ...view }: PlayView & { titleRef: RefObject<HTMLHeadingElement | null> }) {
  const [receiving, setReceiving] = useState(false)
  const hintId = useId()
  return (
    <div className="grid gap-3">
      <ChangeAnnouncer text={describeForAnnouncement(view.state, view.sheet)} />
      {getShownToggles(view.state, view.sheet).map(t => <ToggleCard key={t.id} toggle={t} view={view} titleRef={titleRef} />)}
      {getReceivableToggles(view.sheet).length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Button aria-describedby={hintId} onClick={() => setReceiving(true)}>Recebeu uma magia?</Button>
          <span id={hintId} className="text-meta text-ink-faint">Bênção, Escudo da Fé…: marque e os números mudam.</span>
        </div>
      )}
      {receiving && <ReceivedEffectSheet view={view} onClose={() => setReceiving(false)} />}
    </div>
  )
}
