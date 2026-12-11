import { BookOpen } from 'lucide-react'
import type { OrdemElement } from '@rpg/rules/systems/ordem/types/ritual'
import { IconButton } from '../../../../../core/ui/actions/IconButton'
import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import { Note } from '../../../../../core/ui/content/Note'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import { ElementChoice, RitualOptions, type ReadRitual } from './RitualChoice'
import { RitualLine } from './RitualLine'
import type { FavoriteView, GrantView, GrantsView } from './ritualExtras'

/**
 * Os rituais que a trilha ensina (DESIGN.md: o fixo é texto): o nome, a linha, de onde vem e o "Ler".
 * O Amaldiçoar Arma da Lâmina Maldita tem o elemento à escolha, que o motor cobra da lista do ritual
 * ("escolha um elemento entre Conhecimento, Energia, Morte e Sangue", p. 124): as pílulas vêm com o
 * contador, e o "Resolver agora" cai nelas.
 */
export function GrantedRituals({
  grants,
  target,
  onElement,
  onRead,
}: {
  grants: GrantsView
  /** O item que falta da etapa ("granted:<id>"), ou null. */
  target: string | null
  onElement: (grant: GrantView, element: OrdemElement) => void
  onRead: ReadRitual
}) {
  return (
    <StepSection title="Rituais da trilha">
      {grants.notes.map(note => (
        <Note key={note}>{note}</Note>
      ))}
      {grants.items.length > 0 && (
        <ul className="grid gap-3">
          {grants.items.map(grant => (
            <li key={grant.ritual.id} className="grid gap-3 border-t border-line pt-3">
              <div className="flex items-start gap-3">
                <div className="grid min-w-0 flex-1 gap-0.5">
                  <p className="text-body font-semibold text-ink">{grant.ritual.name}</p>
                  <p className="text-small text-ink-muted">
                    <RitualLine circle={grant.ritual.circle} elements={grant.elements} cost={grant.cost} />
                  </p>
                  <p className="text-meta text-ink-faint">Fonte: {grant.source}</p>
                  <p className="line-clamp-2 text-meta text-ink-faint">{grant.summary}</p>
                </div>
                <IconButton
                  label={`Ler ${grant.ritual.name}`}
                  aria-haspopup="dialog"
                  onClick={() => onRead(grant.ritual.id, grant.elements.length === 1 && grant.ritual.elements.length > 1 ? grant.elements[0] : null)}
                >
                  <BookOpen size={22} strokeWidth={1.75} />
                </IconButton>
              </div>
              {grant.element && (
                <div data-pending-target={target === grant.key ? '' : undefined}>
                  <ElementChoice
                    choice={grant.element}
                    headingLevel={4}
                    counter={{ chosen: grant.element.picks.some(pick => pick.checked) ? 1 : 0, total: 1 }}
                    needsChange={grant.element.picks.some(pick => pick.checked && pick.reason)}
                    onPick={element => onElement(grant, element)}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </StepSection>
  )
}

/**
 * O Ritual Predileto: um dos rituais que a ficha conhece, que custa −1 PE. O texto do poder vem em
 * cima; o motor não cobra a escolha vazia, mas o poder sem ela não faz nada, e o contador diz que
 * falta. O predileto que a ficha não conhece (o ritual trocado depois) o motor cobra (p. 34): o
 * "Resolver agora" cai nele.
 */
export function FavoriteRitual({
  favorite,
  pendingTarget,
  queued,
  onPick,
  onRead,
}: {
  favorite: FavoriteView
  /** O item que falta da etapa. */
  pendingTarget: boolean
  /** Um espaço de ritual que o motor cobra vem antes: o predileto espera a vez, fechado. */
  queued: boolean
  onPick: (ritualId: string) => void
  onRead: ReadRitual
}) {
  return (
    <StepSection title="Ritual Predileto">
      {favorite.description && <p className="text-small text-ink-muted">{favorite.description}</p>}
      {favorite.empty ? (
        <Note>{favorite.empty}</Note>
      ) : (
        <CollapsibleChoice
          title="Ritual escolhido"
          headingLevel={4}
          counter={{ chosen: favorite.chosen ? 1 : 0, total: 1 }}
          needsChange={favorite.options.some(option => option.checked && option.reason)}
          summary={favorite.summary ?? undefined}
          pendingTarget={pendingTarget}
          queued={queued}
        >
          <RitualOptions label="Ritual predileto" options={favorite.options} onPick={onPick} onRead={onRead} />
        </CollapsibleChoice>
      )}
    </StepSection>
  )
}
