import type { SheetAction } from '@rpg/rules/systems/dnd5e/types/actions'
import type { PlaySheet, PlayState } from '@rpg/rules/systems/dnd5e/types/playState'
import type { Spell } from '@rpg/rules/systems/dnd5e/types/spell'
import type { SpellbookList } from '@rpg/rules/systems/dnd5e/types/spellbook'
import { parseFavoriteId } from '@rpg/rules/systems/dnd5e/utils/favorites'
import { getCastingBlockers, getTurnActions } from '@rpg/rules/systems/dnd5e/utils/playState'
import { findRollGuideEntry, type AttackGuide, type RollGuide, type RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { getSpell } from '@rpg/rules/systems/dnd5e/utils/spellUtils'

/**
 * As linhas dos Favoritos, no topo da aba Ações: o que cada id fixado (`PlayState.favorites`,
 * utils/favorites.ts) aponta agora, na ordem em que foi fixado. A linha é a mesma de onde ela veio:
 * o ataque é a linha de ataque de Atacar, a ação é a da lista de ações, a magia é a do grimório.
 */
export type FavoriteLine =
  /** A jogada de ataque de uma arma (`attack:<arma>`): a linha de ataque, com a munição e as notas. */
  | { kind: 'attack'; id: string; attack: AttackGuide }
  /** Outra jogada do guia (a perícia, a resistência, a iniciativa): a linha da jogada. */
  | { kind: 'roll'; id: string; entry: RollGuideEntry }
  /** Uma ação que vale agora (`getTurnActions`), com o custo e o "Usar". */
  | { kind: 'action'; id: string; action: SheetAction }
  /** Uma magia do grimório, numa conjuração, com o "Conjurar". */
  | { kind: 'spell'; id: string; list: SpellbookList; spell: Spell }

export type FavoriteLines = {
  lines: FavoriteLine[]
  /**
   * Quantos fixados não valem agora e ficam escondidos, sem sair da lista: a ação que pede outro
   * momento (entrar em fúria já em fúria), a magia que não se pode conjurar (em fúria, pág. 48), o
   * que a ficha deixou de ter. Voltam quando voltarem a valer.
   */
  hidden: number
}

/**
 * O que os favoritos apontam agora. Esconde o que não vale, pelas mesmas regras da aba: as ações de
 * `getTurnActions`, e as magias somem quando não se pode conjurar (`getCastingBlockers`), como
 * Conjurar uma Magia e as magias dos grupos.
 */
export function resolveFavorites(state: PlayState, sheet: PlaySheet, guide: RollGuide): FavoriteLines {
  const actions = getTurnActions(state, sheet)
  const canCast = getCastingBlockers(state, sheet).length === 0
  const lines = state.favorites.flatMap((id): FavoriteLine[] => {
    const target = parseFavoriteId(id)
    if (!target) return []
    if (target.kind === 'roll') {
      const attack = guide.attacks.find(a => a.attack.id === target.entryId)
      if (attack) return [{ kind: 'attack', id, attack }]
      const entry = findRollGuideEntry(guide, target.entryId)
      return entry ? [{ kind: 'roll', id, entry }] : []
    }
    if (target.kind === 'action') {
      const action = actions.find(a => a.id === target.actionId)
      return action ? [{ kind: 'action', id, action }] : []
    }
    const list = sheet.spellbook.find(l => l.key === target.casterKey)
    const spell = getSpell(target.spellId)
    if (!canCast || !list || !spell || !list.spells.some(s => s.spellId === target.spellId)) return []
    return [{ kind: 'spell', id, list, spell }]
  })
  return { lines, hidden: state.favorites.length - lines.length }
}
