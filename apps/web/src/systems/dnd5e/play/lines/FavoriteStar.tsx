import { FavoriteToggle } from '../../../../core/ui/actions/FavoriteToggle'
import { usePlayStore } from '../../stores/playStore'

/**
 * A estrela dos Favoritos de uma linha do jogo, ligada ao estado de jogo da ficha aberta: a mesma em
 * toda aba (as jogadas, as ações e as magias). `id` sai do motor (`rollFavoriteId`, `actionFavoriteId`
 * ou `spellFavoriteId`, utils/favorites.ts), e `name` é o que a linha mostra ("Furtividade", "Espada
 * longa"). Fixar fica fora do desfazer, e a recusa (a lista cheia) chega pelo aviso do pé.
 */
export function FavoriteStar({ id, name }: { id: string; name: string }) {
  const pressed = usePlayStore(s => s.state?.favorites.includes(id) ?? false)
  const toggleFavorite = usePlayStore(s => s.toggleFavorite)
  return <FavoriteToggle name={name} pressed={pressed} onPressedChange={() => toggleFavorite(id)} />
}
