import type { SwipeDirection } from './tabSwipe'

/** Para onde a barra anda: em linha (embaixo ou em cima) ou em coluna (na lateral). */
export type TabOrientation = 'horizontal' | 'vertical'

/** O id da aba no DOM: o começo (`idPrefix`) e o id dela, como `play-tab-magic`. */
export function tabId(prefix: string, id: string): string {
  return `${prefix}-${id}`
}

/** O id do painel: há um só, com o conteúdo da aba aberta. */
export function tabPanelId(prefix: string): string {
  return `${prefix}-panel`
}

const NEXT_KEY: Record<TabOrientation, string> = { horizontal: 'ArrowRight', vertical: 'ArrowDown' }
const PREVIOUS_KEY: Record<TabOrientation, string> = { horizontal: 'ArrowLeft', vertical: 'ArrowUp' }

/**
 * A aba que a tecla abre a partir de `current`, no padrão de abas da WAI-ARIA: as setas do sentido
 * da barra andam em círculo (da última à primeira, ao contrário do deslizar), e Home e End vão às
 * pontas. null para as outras teclas: na barra em linha, para cima e para baixo ficam com a rolagem
 * da página.
 */
export function keyboardTab<Id>(
  ids: readonly Id[],
  current: Id,
  key: string,
  orientation: TabOrientation = 'horizontal',
): Id | null {
  const count = ids.length
  if (count === 0) return null
  const index = Math.max(0, ids.indexOf(current))
  const target =
    key === NEXT_KEY[orientation] ? (index + 1) % count
      : key === PREVIOUS_KEY[orientation] ? (index - 1 + count) % count
        : key === 'Home' ? 0
          : key === 'End' ? count - 1
            : null
  return target === null ? null : ids[target]
}

/** A aba vizinha no deslizar do dedo, na ordem da barra; null nas pontas: o deslizar não dá a volta. */
export function adjacentTab<Id>(ids: readonly Id[], current: Id, direction: SwipeDirection): Id | null {
  const index = ids.indexOf(current)
  if (index < 0) return null
  return ids[index + (direction === 'next' ? 1 : -1)] ?? null
}
