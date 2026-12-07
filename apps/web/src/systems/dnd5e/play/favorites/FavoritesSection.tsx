import { useLayoutEffect, useRef, type FocusEvent } from 'react'
import { rollFavoriteId } from '@rpg/rules/systems/dnd5e/utils/favorites'
import type { RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { Card } from '../../../../core/ui/content/Card'
import { EmptyState } from '../../../../core/ui/content/EmptyState'
import { RollLine } from '../../../../core/ui/content/RollLine'
import { Section } from '../../../../core/ui/content/Section'
import { ActionRow } from '../actions/ActionRow'
import { AttackLine } from '../actions/AttackLines'
import { RollNumber } from '../actions/RollNumber'
import { SpellRow } from '../actions/SpellRow'
import { FavoriteStar } from '../lines/FavoriteStar'
import { describeRollReasons } from '../lines/rollReasons'
import type { PlayTabProps } from '../usePlayView'
import { resolveFavorites, type FavoriteLine } from './favoriteLines'

/**
 * A jogada fixada que não é ataque (a perícia, a resistência, a iniciativa), numa linha: o nome, o
 * d20 com o bônus e as marcas do modo, e quem mudou o modo na sublinha. Tocar abre a receita.
 */
function RollFavorite({ entry, view }: { entry: RollGuideEntry; view: PlayTabProps }) {
  return (
    <RollLine
      name={entry.label}
      formula={entry.dice === '1d20' ? <>1d20 <RollNumber entry={entry} /></> : entry.formula}
      sub={describeRollReasons(entry) ?? undefined}
      onOpen={() => view.openRecipe(entry)}
      end={<FavoriteStar id={rollFavoriteId(entry.id)} name={entry.label} />}
    />
  )
}

/** O filete entre as linhas, como nas listas de onde elas vêm. */
const ROW = 'border-b border-line last:border-b-0'

/** Uma linha dos Favoritos, a mesma de onde ela veio. */
function FavoriteItem({ line, view, onGone }: { line: FavoriteLine; view: PlayTabProps; onGone: () => void }) {
  switch (line.kind) {
    case 'attack':
      return (
        <li className={ROW}>
          <AttackLine attack={line.attack} view={view} />
        </li>
      )
    case 'roll':
      return (
        <li className={ROW}>
          <RollFavorite entry={line.entry} view={view} />
        </li>
      )
    case 'action':
      return <ActionRow action={line.action} view={view} onGone={onGone} showTiming data-testid={`favorite-${line.id}`} />
    case 'spell':
      return (
        <SpellRow
          casterKey={line.list.key}
          source={line.list.label}
          spellId={line.spell.id}
          name={line.spell.name}
          castingTime={line.spell.castingTime}
          view={view}
          showTime
          data-testid={`favorite-${line.id}`}
        />
      )
  }
}

/**
 * Os Favoritos, no topo da aba Ações: as linhas fixadas com a ★, na ordem em que foram fixadas, cada
 * uma igual à de onde veio (a linha de ataque, a da jogada, a ação com o "Usar", a magia com o
 * "Conjurar"). O que não vale agora fica escondido, sem sair da lista (`resolveFavorites`).
 *
 * O foco: a ★ não some com o toque, e ele fica nela. A linha que sai dos Favoritos — pela ★ dela,
 * pelo "Usar" que a faz deixar de valer — leva o foco ao título "Favoritos", e nunca o larga no body.
 */
export function FavoritesSection({ view }: { view: PlayTabProps }) {
  const { state, sheet, guide } = view
  const { lines } = resolveFavorites(state, sheet, guide)
  const title = useRef<HTMLHeadingElement>(null)
  // O foco estava numa linha dos Favoritos: se ela sair da lista com ele, o título o recebe.
  const focusInside = useRef(false)
  const keys = lines.map(line => line.id).join('\n')
  const shown = useRef(keys)
  useLayoutEffect(() => {
    if (shown.current === keys) return
    shown.current = keys
    const active = document.activeElement
    if (!focusInside.current || (active && active !== document.body && active.isConnected)) return
    focusInside.current = false
    title.current?.focus()
  }, [keys])
  const focusTitle = () => title.current?.focus()
  const leave = (e: FocusEvent<HTMLUListElement>) => {
    // Sem `relatedTarget`, o foco saiu com a linha removida (ou para o vazio): fica a marca.
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) focusInside.current = false
  }

  return (
    <Section title="Favoritos" headingRef={title}>
      {lines.length > 0 ? (
        <Card list>
          <ul onFocus={() => { focusInside.current = true }} onBlur={leave}>
            {lines.map(line => (
              <FavoriteItem key={line.id} line={line} view={view} onGone={focusTitle} />
            ))}
          </ul>
        </Card>
      ) : (
        <EmptyState>
          {state.favorites.length === 0
            ? 'Toque na ★ de uma ação para fixá-la aqui.'
            : 'Nenhum favorito vale agora: eles voltam aqui quando valerem de novo.'}
        </EmptyState>
      )}
    </Section>
  )
}
