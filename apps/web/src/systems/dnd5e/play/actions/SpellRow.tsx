import { spellFavoriteId } from '@rpg/rules/systems/dnd5e/utils/favorites'
import { castingTimeKind } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { Button } from '../../../../core/ui/actions/Button'
import { FavoriteStar } from '../lines/FavoriteStar'
import { castButtonLabel } from '../playFormat'
import type { PlayTabProps } from '../usePlayView'
import { spellLineName } from './actionView'

export interface SpellRowProps {
  /** A conjuração do grimório ('class:cleric', 'feat:iniciado-em-magia'). */
  casterKey: string
  /** O nome da conjuração ("Clérigo", "Iniciado em Magia (Mago)"). */
  source: string
  spellId: string
  name: string
  /** O tempo de conjuração do livro ("1 ação bônus", "1 reação, que você faz quando…"). */
  castingTime: string
  view: Pick<PlayTabProps, 'sheet' | 'openCast'>
  /** O tempo de conjuração ao lado da conjuração: nos Favoritos, que não têm o grupo do momento. */
  showTime?: boolean
  'data-testid'?: string
}

/**
 * Uma magia do grimório na lista (um `li`): o nome, a conjuração de onde vem e, na de reação, o
 * gatilho (o tempo de conjuração dela); ao lado, o "Conjurar", que abre a mesma folha da aba Magia
 * (`SpellCastSheet`), e a estrela. A folha conjura pelo `castSpell`, que marca a casa do turno; o
 * foco volta ao "Conjurar". A mesma magia em duas conjurações leva a conjuração no nome do botão
 * (`castButtonLabel`) e no da estrela.
 */
export function SpellRow({ casterKey, source, spellId, name, castingTime, view, showTime = false, 'data-testid': testId }: SpellRowProps) {
  const reaction = castingTimeKind({ castingTime }) === 'reaction'
  const meta = showTime && !reaction ? `Magia · ${castingTime} · ${source}` : `Magia · ${source}`
  return (
    <li data-testid={testId} className="grid gap-1 border-b border-line py-1.5 last:border-b-0">
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1 pt-2.5">
          <h3 className="font-sans text-body font-semibold text-ink">{name}</h3>
          <p className="text-meta text-ink-faint">{meta}</p>
        </div>
        <Button onClick={() => view.openCast({ casterKey, spellId })} aria-label={castButtonLabel(view.sheet.spellbook, spellId, name, source)}>
          Conjurar
        </Button>
        <FavoriteStar id={spellFavoriteId(casterKey, spellId)} name={spellLineName(view.sheet.spellbook, spellId, name, source)} />
      </div>
      {reaction && (
        <p className="text-small text-ink-muted">
          {castingTime[0].toUpperCase()}
          {castingTime.slice(1)}.
        </p>
      )}
    </li>
  )
}
