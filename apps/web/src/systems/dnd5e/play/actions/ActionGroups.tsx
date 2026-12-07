import { useRef } from 'react'
import type { ActionGroup, SheetAction } from '@rpg/rules/systems/dnd5e/types/actions'
import type { TurnSlot } from '@rpg/rules/systems/dnd5e/types/playState'
import { groupActionsByTiming } from '@rpg/rules/systems/dnd5e/utils/actionUtils'
import { getTurnActions, getTurnSpells } from '@rpg/rules/systems/dnd5e/utils/playState'
import { Card } from '../../../../core/ui/content/Card'
import { Section } from '../../../../core/ui/content/Section'
import type { PlayTabProps } from '../usePlayView'
import { ActionRow } from './ActionRow'
import { AttackLines } from './AttackLines'
import { SpellRow } from './SpellRow'

const GROUP_TITLE: Record<ActionGroup, string> = {
  action: 'Ação',
  bonusAction: 'Ação bônus',
  reaction: 'Reação',
  other: 'Outras',
}

/** A casa do turno de cada grupo: o título diz se ela já foi usada neste turno. */
const GROUP_SLOT: Partial<Record<ActionGroup, TurnSlot>> = { action: 'action', bonusAction: 'bonusAction', reaction: 'reaction' }

type Titles = Partial<Record<ActionGroup, HTMLHeadingElement | null>>

/**
 * Atacar, com as linhas de ataque de sempre e, dentro dela, o agarrão e o encontrão (`partOf`), um
 * nível de título abaixo.
 */
function AttackAction({ action, parts, view, onGone }: { action: SheetAction; parts: SheetAction[]; view: PlayTabProps; onGone: () => void }) {
  return (
    <ActionRow action={action} view={view} onGone={onGone} data-testid={`action-${action.id}`}>
      <div className="border-t border-line">
        <AttackLines view={view} />
      </div>
      {parts.length > 0 && (
        <ul className="border-t border-line">
          {parts.map(part => (
            <ActionRow key={part.id} action={part} view={view} level={4} onGone={onGone} data-testid={`action-${part.id}`} />
          ))}
        </ul>
      )}
    </ActionRow>
  )
}

/**
 * Os grupos da aba Ações (Fase 2, onda `turno`): Ação, Ação bônus, Reação e Outras, com as ações que
 * valem agora (`getTurnActions`: as em combate e as das características, montadas em
 * `getSheetActions`). As magias de ação bônus e de reação do grimório vêm nos grupos delas, com o
 * "Conjurar" (onda `grimorio`); as de 1 ação saem pela aba Magia, aonde Conjurar uma Magia leva. Sem
 * ação bônus listada, o grupo diz quando se tem uma (pág. 191).
 *
 * O título de cada grupo diz se a casa do turno dele já foi usada: é ele que recebe o foco quando o
 * "Usar" some com a ação, e o leitor de tela ouve o estado do momento.
 */
export function ActionGroups({ view }: { view: PlayTabProps }) {
  const { state, sheet } = view
  const titles = useRef<Titles>({})
  const actions = getTurnActions(state, sheet)
  const spells = getTurnSpells(state, sheet)
  const parts = actions.filter(a => a.partOf === 'attack')
  const groups = groupActionsByTiming(actions.filter(a => !a.partOf))

  const section = (group: ActionGroup) => {
    const slot = GROUP_SLOT[group]
    const list = groups[group]
    const groupSpells = spells.filter(s => s.timing === group)
    const focusTitle = () => titles.current[group]?.focus()
    const title = (
      <>
        {GROUP_TITLE[group]}
        {/* O espaço fora do span: o nome acessível apara o começo de cada elemento. */}
        {slot && <>{' '}<span className="normal-case tracking-normal">· {state.turn[slot] ? 'usada neste turno' : 'livre'}</span></>}
      </>
    )
    return (
      <Section title={title} headingRef={el => { titles.current[group] = el }}>
        {list.length === 0 && groupSpells.length === 0 ? (
          // Sem afirmar que não há: as ações de várias características (Retomar o Fôlego, Ação
          // Ardilosa) ainda não estão nos dados, e o texto delas está na aba Regras.
          group === 'bonusAction' && (
            <p className="font-sans text-small text-ink-muted">
              Nenhuma ação bônus listada para a sua ficha. Você só tem ação bônus quando uma característica, magia ou
              outra habilidade diz que algo pode ser feito como ação bônus (pág. 191): se a sua ficha tiver alguma, o
              texto está na aba Regras.
            </p>
          )
        ) : (
          <Card list>
            <ul>
              {list.map(action =>
                group === 'action' && action.links?.includes('attacks') ? (
                  <AttackAction key={action.id} action={action} parts={parts} view={view} onGone={focusTitle} />
                ) : (
                  <ActionRow key={action.id} action={action} view={view} onGone={focusTitle} data-testid={`action-${action.id}`} />
                ),
              )}
              {groupSpells.map(spell => (
                <SpellRow
                  key={`${spell.casterKey}:${spell.spellId}`}
                  casterKey={spell.casterKey}
                  source={spell.source}
                  spellId={spell.spellId}
                  name={spell.name}
                  castingTime={spell.castingTime}
                  view={view}
                  data-testid={`spell-${spell.casterKey}-${spell.spellId}`}
                />
              ))}
            </ul>
          </Card>
        )}
      </Section>
    )
  }

  // Do md para cima, Ação numa coluna e os outros três na outra, lidos de cima para baixo.
  return (
    <div className="grid gap-4.5 md:grid-cols-2 md:items-start">
      {section('action')}
      <div className="grid gap-4.5">
        {section('bonusAction')}
        {section('reaction')}
        {section('other')}
      </div>
    </div>
  )
}
