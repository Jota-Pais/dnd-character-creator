import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { rollFavoriteId } from '@rpg/rules/systems/dnd5e/utils/favorites'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { usePlayStore } from '../../../stores/playStore'
import { axeViolations } from '../../../../../test/axe'
import { openDraft, resetPlay } from '../../__tests__/openPlay'
import { describeRollReasons } from '../rollReasons'
import { RollMarks } from '../RollMarks'
import { FavoriteStar } from '../FavoriteStar'

beforeEach(resetPlay)
afterEach(() => cleanup())

/** Uma jogada de d20 do guia, sem nada que mude o modo; `over` põe o que o teste quer. */
const entry = (over: Partial<RollGuideEntry> = {}): RollGuideEntry => ({
  id: 'skill:stealth', kind: 'd20', label: 'Furtividade', ability: 'DEX', dice: '1d20', modifier: 2,
  formula: '1d20 + 2', notation: '1d20+2', mode: 'normal', advantage: [], disadvantage: [], autoFail: [],
  breakdown: [], notes: [], ...over,
})

const POISONED = { source: 'condition:poisoned', label: 'Envenenado' }
const PRONE = { source: 'condition:prone', label: 'Caído' }
const RAGE = { source: 'toggle:rage', label: 'Fúria' }
const PARALYZED = { source: 'condition:paralyzed', label: 'Paralisado' }

describe('describeRollReasons — a condição na linha da jogada', () => {
  it('nada muda o modo: a linha fica com a sublinha dela', () => {
    expect(describeRollReasons(entry())).toBeNull()
  })

  it('diz quem deu a vantagem ou a desvantagem', () => {
    expect(describeRollReasons(entry({ mode: 'disadvantage', disadvantage: [POISONED, PRONE] }))).toBe('Desvantagem: Envenenado, Caído')
    expect(describeRollReasons(entry({ mode: 'advantage', advantage: [RAGE] }))).toBe('Vantagem: Fúria')
  })

  it('uma de cada lado se anula, e a linha diz quais (pág. 175)', () => {
    expect(describeRollReasons(entry({ advantage: [RAGE], disadvantage: [PRONE] })))
      .toBe('Vantagem (Fúria) e desvantagem (Caído) se anulam')
  })

  it('a falha automática vem junto, depois do modo', () => {
    expect(describeRollReasons(entry({ autoFail: [PARALYZED] }))).toBe('Falha automática: Paralisado')
    expect(describeRollReasons(entry({ mode: 'disadvantage', disadvantage: [POISONED], autoFail: [PARALYZED] })))
      .toBe('Desvantagem: Envenenado · Falha automática: Paralisado')
  })
})

describe('RollMarks — as marcas ao lado do número', () => {
  it('o modo e a falha num selo, com o tom em data-tone', () => {
    const { rerender } = render(<RollMarks entry={entry({ mode: 'disadvantage', disadvantage: [PRONE] })} />)
    expect(screen.getByText('desvantagem')).toHaveAttribute('data-tone', 'warning')

    rerender(<RollMarks entry={entry({ mode: 'advantage', advantage: [RAGE] })} />)
    expect(screen.getByText('vantagem')).toHaveAttribute('data-tone', 'success')

    rerender(<RollMarks entry={entry({ autoFail: [PARALYZED] })} />)
    expect(screen.getByText('falha automática')).toHaveAttribute('data-tone', 'warning')
  })

  it('o dado a mais diz de quem é para o leitor de tela', () => {
    render(<RollMarks entry={entry({ extraDice: [{ sign: 1, count: 1, sides: 4, label: 'Bênção' }] })} />)
    expect(screen.getByText(/\+1d4/)).toHaveTextContent('+1d4 de Bênção')
  })

  it('as marcas juntas se separam por espaço no texto (o nome da linha, o leitor de tela)', () => {
    const blessed = { sign: 1, count: 1, sides: 4, label: 'Bênção' } as const
    const bane = { sign: -1, count: 1, sides: 4, label: 'Perdição' } as const
    const { container } = render(
      <RollMarks entry={entry({ mode: 'disadvantage', disadvantage: [PRONE], autoFail: [PARALYZED], extraDice: [blessed, bane] })} />,
    )
    expect(container).toHaveTextContent('+1d4 de Bênção −1d4 de Perdição desvantagem falha automática', { normalizeWhitespace: false })
  })

  it('a jogada normal não ganha marca', () => {
    const { container } = render(<RollMarks entry={entry()} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('FavoriteStar — a estrela ligada ao estado de jogo', () => {
  it('fixa e tira a linha nos Favoritos da ficha aberta, pelo aria-pressed', async () => {
    openDraft(COMPLETE_DRAFT)
    const id = rollFavoriteId('skill:stealth')
    const { container } = render(<FavoriteStar id={id} name="Furtividade" />)
    const star = screen.getByRole('button', { name: 'Favorito: Furtividade' })
    expect(star).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(star)
    expect(star).toHaveAttribute('aria-pressed', 'true')
    expect(usePlayStore.getState().state?.favorites).toEqual([id])

    fireEvent.click(star)
    expect(star).toHaveAttribute('aria-pressed', 'false')
    expect(usePlayStore.getState().state?.favorites).toEqual([])
    expect(await axeViolations(container)).toEqual([])
  })
})
