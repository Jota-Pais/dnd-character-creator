import { useId } from 'react'
import type { TurnSlot } from '@rpg/rules/systems/dnd5e/types/playState'
import { formatMeters } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { describeTurnExtraAction, getTurnExtraActions, getTurnMovement, markTurn, newTurn } from '@rpg/rules/systems/dnd5e/utils/playState'
import { LinkButton } from '../../../../core/ui/actions/LinkButton'
import { SlotToggle } from '../../../../core/ui/actions/SlotToggle'
import { Section } from '../../../../core/ui/content/Section'
import type { PlayTabProps } from '../usePlayView'

/** As casas na ordem do turno, com o rótulo curto (cabe em 360 px) e o nome inteiro, o do leitor de tela. */
const SLOTS: { slot: TurnSlot; label: string; name: string }[] = [
  { slot: 'action', label: 'Ação', name: 'Ação' },
  { slot: 'bonusAction', label: 'Bônus', name: 'Ação bônus' },
  { slot: 'movement', label: 'Movimento', name: 'Movimento' },
  { slot: 'reaction', label: 'Reação', name: 'Reação' },
]

/**
 * O checklist leve do turno (decisão 10.2.10), no topo da aba Ações, logo depois dos Favoritos: as
 * quatro casas, que se riscam ao usar (`SlotToggle`) — a ação, a ação bônus, o movimento (com o que
 * resta do deslocamento do turno: a Disparada somada, o levantar-se descontado, `getTurnMovement`) e
 * a reação —, e o Novo turno. O "Usar" das ações marca a casa sozinho, e o toque na casa corrige
 * (`markTurn`); nada aqui impede de jogar. O Novo turno (`newTurn`) zera as casas e encerra o que
 * dura até o início do seu turno — o aviso do pé da tela diz o que mudou, com o "Desfazer". A ação a
 * mais da Velocidade só serve para algumas ações, e com Atacar dá um ataque com arma, apenas (pág.
 * 289): enquanto não usada, a linha embaixo das casas diz isso (`describeTurnExtraAction`) e descreve a
 * casa da ação.
 *
 * Nenhum controle some com o próprio toque: o foco fica nele.
 */
export function TurnChecklist({ state, sheet, run }: PlayTabProps) {
  const { turn } = state
  const movement = formatMeters(getTurnMovement(state, sheet))
  const extraActions = getTurnExtraActions(state, sheet)
  const extraActionNote = describeTurnExtraAction(state, sheet)
  const noteId = useId()
  // A linha de baixo da casa: o que resta do deslocamento no movimento e a ação a mais (o Surto de
  // Ação, a de cada turno da Velocidade) na da ação. Usada, a casa se risca.
  const value = (slot: TurnSlot): string | undefined => {
    if (slot === 'movement') return movement
    return slot === 'action' && extraActions > 0 ? `+${extraActions}` : undefined
  }
  // O nome por extenso, com o estado: o que a casa riscada e o "+1" dizem a quem vê.
  const spoken = (slot: TurnSlot): string => {
    if (slot === 'movement') return turn.dashes > 0 ? `${movement}, com Disparada` : movement
    const extra = slot === 'action' ? extraActions : 0
    const more = extra > 0 ? `, mais ${extra} ${extra === 1 ? 'ação' : 'ações'} neste turno` : ''
    return `${turn[slot] ? 'usada' : 'livre'}${more}`
  }

  return (
    <Section title="Neste turno" action={<LinkButton onClick={() => run((st, sh) => newTurn(st, sh))}>Novo turno</LinkButton>}>
      {/* A casa do movimento é mais larga: "Movimento" não cabe num quarto de 360 px. */}
      <div role="group" aria-label="Neste turno" className="grid grid-cols-[1fr_1fr_1.35fr_1fr] gap-1.5">
        {SLOTS.map(({ slot, label, name }) => (
          <SlotToggle
            key={slot}
            label={label}
            value={value(slot)}
            pressed={turn[slot]}
            onPressedChange={() => run(st => markTurn(st, slot, !st.turn[slot]))}
            aria-label={`${name}: ${spoken(slot)}`}
            aria-describedby={slot === 'action' && extraActionNote ? noteId : undefined}
            data-testid={`turn-${slot}`}
          />
        ))}
      </div>
      {extraActionNote && (
        <p id={noteId} className="text-meta text-ink-muted">
          {extraActionNote}
        </p>
      )}
    </Section>
  )
}
