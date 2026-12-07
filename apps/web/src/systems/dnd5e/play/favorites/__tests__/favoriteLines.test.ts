import { describe, it, expect, beforeEach } from 'vitest'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { performAction } from '@rpg/rules/systems/dnd5e/utils/playState'
import { getRollGuide } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { usePlayStore } from '../../../stores/playStore'
import { resolveFavorites } from '../favoriteLines'

beforeEach(() => {
  localStorage.clear()
  usePlayStore.getState().close()
})

/** Krusk (meio-orc bárbaro 1) com o Machado Grande, aberto no jogo. */
function openDraft(patch: Partial<CharacterDraft> = {}) {
  const d = structuredClone(COMPLETE_DRAFT)
  d.equipment.purchasedItems = [{ itemId: 'greataxe', quantity: 1, source: 'purchased' }]
  usePlayStore.getState().open('c1', { ...d, ...patch }, 1)
}

function pin(...ids: string[]) {
  for (const id of ids) usePlayStore.getState().toggleFavorite(id)
}

function resolve() {
  const { draft, sheet, state } = usePlayStore.getState()
  return resolveFavorites(state!, sheet!, getRollGuide(draft!, state!))
}

describe('resolveFavorites — o que cada favorito aponta agora', () => {
  it('cada id vira a linha de onde veio, na ordem em que foi fixado', () => {
    openDraft({ race: 'tiefling' })
    pin('action:dodge', 'roll:skill:stealth', 'spell:race:tiefling/thaumaturgy', 'roll:attack:greataxe')
    const { lines, hidden } = resolve()
    expect(lines.map(line => [line.kind, line.id])).toEqual([
      ['action', 'action:dodge'],
      ['roll', 'roll:skill:stealth'],
      ['spell', 'spell:race:tiefling/thaumaturgy'],
      ['attack', 'roll:attack:greataxe'],
    ])
    expect(hidden).toBe(0)
    const spell = lines.find(line => line.kind === 'spell')
    expect(spell?.kind === 'spell' && [spell.list.key, spell.spell.name]).toEqual(['race:tiefling', 'Taumaturgia'])
    const attack = lines.find(line => line.kind === 'attack')
    expect(attack?.kind === 'attack' && attack.attack.name).toBe('Machado Grande')
  })

  it('o que não vale agora fica escondido, sem sair da lista: a ação de outro momento e a magia em fúria (pág. 48)', () => {
    openDraft({ race: 'tiefling' })
    pin('action:rage-enter', 'spell:race:tiefling/thaumaturgy', 'action:dodge')
    usePlayStore.getState().run((st, sh) => performAction(st, sh, 'rage-enter', { now: 1 }))
    const { lines, hidden } = resolve()
    expect(lines.map(line => line.id)).toEqual(['action:dodge'])
    expect(hidden).toBe(2)
    // Fixados continuam: voltam quando a fúria acabar.
    expect(usePlayStore.getState().state!.favorites).toEqual(['action:rage-enter', 'spell:race:tiefling/thaumaturgy', 'action:dodge'])
  })

  it('o que a ficha não tem não aparece: a jogada, a ação e a magia de outra ficha', () => {
    openDraft()
    pin('roll:attack:longsword', 'action:cast-a-spell', 'spell:race:tiefling/thaumaturgy', 'roll:skill:stealth')
    const { lines, hidden } = resolve()
    expect(lines.map(line => line.id)).toEqual(['roll:skill:stealth'])
    expect(hidden).toBe(3)
  })
})
