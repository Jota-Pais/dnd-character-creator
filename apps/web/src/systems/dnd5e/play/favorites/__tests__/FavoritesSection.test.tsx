import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within, act } from '@testing-library/react'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { axeViolations } from '../../../../../test/axe'
import { usePlayStore } from '../../../stores/playStore'
import { PlayScreen } from '../../PlayScreen'
import { openDraft, openPlayTab, resetPlay } from '../../__tests__/openPlay'

beforeEach(resetPlay)
afterEach(() => cleanup())

const playState = () => usePlayStore.getState().state!

/** Krusk (meio-orc bárbaro 1) com o Machado Grande; tiefling, com as magias da raça. */
function openActions(patch: Partial<CharacterDraft> = {}) {
  const d = structuredClone(COMPLETE_DRAFT)
  d.equipment.purchasedItems = [{ itemId: 'greataxe', quantity: 1, source: 'purchased' }]
  openDraft({ ...d, ...patch })
  render(<PlayScreen />)
  openPlayTab('Ações')
}

const title = () => screen.getByRole('heading', { level: 2, name: 'Favoritos' })
const favorites = () => within(title().closest('section')!)
const pin = (id: string) => act(() => { usePlayStore.getState().toggleFavorite(id) })

describe('FavoritesSection — as linhas fixadas com a ★, no topo da aba Ações', () => {
  it('vazio, diz como fixar', async () => {
    openActions()
    expect(title().closest('section')).toHaveTextContent('Toque na ★ de uma ação para fixá-la aqui.')
    expect(await axeViolations(title().closest('section')!)).toEqual([])
  })

  it('cada favorito é a linha de onde veio, na ordem em que foi fixado', async () => {
    openActions({ race: 'tiefling' })
    fireEvent.click(within(screen.getByTestId('action-dodge')).getByRole('button', { name: 'Favorito: Esquivar' }))
    fireEvent.click(within(screen.getByTestId('attack-greataxe')).getByRole('button', { name: 'Favorito: Machado Grande' }))
    pin('roll:skill:stealth')
    pin('spell:race:tiefling/thaumaturgy')
    expect(favorites().getAllByRole('button', { name: /^Favorito:/ }).map(b => b.getAttribute('aria-label'))).toEqual([
      'Favorito: Esquivar', 'Favorito: Machado Grande', 'Favorito: Furtividade', 'Favorito: Taumaturgia',
    ])
    // A ação com o "Usar", o ataque e a jogada com a receita, a magia com o "Conjurar".
    expect(favorites().getByRole('button', { name: 'Usar: Esquivar' })).toBeInTheDocument()
    // O tiefling não tem o +2 de Força do meio-orc: o número é outro, a linha é a mesma.
    expect(favorites().getByRole('button', { name: /^Machado Grande \+4 · 1d12 \+ 2 cortante$/ })).toBeInTheDocument()
    expect(favorites().getByTestId('favorite-spell:race:tiefling/thaumaturgy')).toHaveTextContent('Magia · 1 ação · Tiefling')
    fireEvent.click(favorites().getByRole('button', { name: /^Furtividade 1d20 / }))
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Furtividade')
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    fireEvent.click(favorites().getByRole('button', { name: 'Conjurar: Taumaturgia' }))
    expect(screen.getByRole('dialog', { name: 'Taumaturgia' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(await axeViolations(title().closest('section')!)).toEqual([])
  })

  it('a ★ fixa sem sair do lugar: o foco fica nela', () => {
    openActions()
    const star = within(screen.getByTestId('attack-greataxe')).getByRole('button', { name: 'Favorito: Machado Grande' })
    star.focus()
    fireEvent.click(star)
    expect(playState().favorites).toEqual(['roll:attack:greataxe'])
    expect(star).toHaveAttribute('aria-pressed', 'true')
    expect(star).toHaveFocus()
  })

  it('a linha que sai pela ★ dela some da lista, e o foco vai ao título "Favoritos"', () => {
    openActions()
    pin('action:dodge')
    pin('action:dash')
    const star = favorites().getByRole('button', { name: 'Favorito: Esquivar' })
    star.focus()
    fireEvent.click(star)
    expect(playState().favorites).toEqual(['action:dash'])
    expect(screen.queryByTestId('favorite-action:dodge')).toBeNull()
    expect(title()).toHaveFocus()
    // A estrela da mesma ação na lista de baixo desliga junto.
    expect(within(screen.getByTestId('action-dodge')).getByRole('button', { name: 'Favorito: Esquivar' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('o "Usar" que faz a ação deixar de valer: ela some dos Favoritos, e o foco vai ao título', () => {
    openActions({ race: 'tiefling' })
    pin('action:rage-enter')
    pin('spell:race:tiefling/thaumaturgy')
    fireEvent.click(favorites().getByRole('button', { name: 'Usar: Entrar em fúria' }))
    expect(playState().activeEffects.map(a => a.id)).toEqual(['rage'])
    expect(title()).toHaveFocus()
    // Em fúria, nem a ação nem a magia valem (pág. 48): escondidas, sem sair da lista.
    expect(title().closest('section')).toHaveTextContent('Nenhum favorito vale agora: eles voltam aqui quando valerem de novo.')
    expect(playState().favorites).toEqual(['action:rage-enter', 'spell:race:tiefling/thaumaturgy'])
  })

  it('o "Usar" que fica mantém o foco, e a casa do turno é a mesma da lista de baixo', () => {
    openActions()
    pin('action:disengage')
    const use = favorites().getByRole('button', { name: 'Usar: Desengajar' })
    use.focus()
    fireEvent.click(use)
    expect(playState().turn.action).toBe(true)
    expect(use).toHaveFocus()
    // Sem o grupo, a linha diz o momento (ao lado do custo, quando há).
    expect(within(favorites().getByTestId('favorite-action:disengage')).getByText('ação')).toBeInTheDocument()
  })
})
